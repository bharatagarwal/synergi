import { useMachine } from "@xstate/react";
import { useMemo } from "react";
import { useIssues, useUpdateIssue } from "../../api";
import { boardMachine, dialogMachine } from "../../machines";
import type { Status } from "../../schemas";
import { CreateIssueDialog } from "../issue";
import { Button } from "../ui/button";
import { BoardProvider } from "./board-context";
import { Column } from "./column";

const STATUSES: Status[] = ["todo", "in_progress", "done"];

function isValidTransition(from: Status, to: Status): boolean {
  if (from === to) return false;
  if (from === "todo" && to === "done") return false;
  return true;
}

export function Board() {
  const { data: issues = [], isLoading } = useIssues();
  const updateIssue = useUpdateIssue();
  const [boardState, sendBoard] = useMachine(boardMachine);
  const [dialogState, sendDialog] = useMachine(dialogMachine);

  const issuesByStatus = STATUSES.reduce(
    (acc, status) => {
      acc[status] = issues.filter((issue) => issue.status === status);
      return acc;
    },
    {} as Record<Status, typeof issues>,
  );

  const boardContextValue = useMemo(
    () => ({
      dragState: {
        draggedKey: boardState.context.draggedIssueKey,
        dropTargetStatus: boardState.context.dropTargetStatus,
      },
      onDragStart: (key: string) => sendBoard({ type: "DRAG_START", key }),
      onDragEnd: () => sendBoard({ type: "CANCEL" }),
      onDragOver: (status: Status) => sendBoard({ type: "DRAG_OVER", status }),
      onDragLeave: () => sendBoard({ type: "DRAG_LEAVE" }),
      onDrop: (targetStatus: Status) => {
        const { draggedIssueKey } = boardState.context;
        if (!draggedIssueKey) return;

        const issue = issues.find((i) => i.key === draggedIssueKey);
        if (!issue || !isValidTransition(issue.status, targetStatus)) {
          sendBoard({ type: "CANCEL" });
          return;
        }

        updateIssue.mutate({
          key: draggedIssueKey,
          data: { status: targetStatus },
          actorId: issue.created_by_id,
        });
        sendBoard({ type: "DROP" });
      },
      onKeyboardMove: (key: string, targetStatus: Status) => {
        const issue = issues.find((i) => i.key === key);
        if (!issue || !isValidTransition(issue.status, targetStatus)) return;

        updateIssue.mutate({
          key,
          data: { status: targetStatus },
          actorId: issue.created_by_id,
        });
      },
    }),
    [boardState.context, issues, sendBoard, updateIssue],
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-2xl font-bold uppercase">LOADING...</p>
      </div>
    );
  }

  return (
    <BoardProvider value={boardContextValue}>
      <div className="p-8 min-h-[calc(100vh-88px)]">
        <div className="flex justify-end mb-8">
          <Button
            onClick={() => sendDialog({ type: "OPEN" })}
            className="shadow-brutal text-lg px-8 py-3 h-auto"
          >
            + NEW ISSUE
          </Button>
        </div>

        <p className="sr-only">
          Use arrow keys to move issues between columns. Press left or right
          arrow on a focused card to change its status.
        </p>
        <section className="grid grid-cols-3 gap-8" aria-label="Issue board">
          {STATUSES.map((status) => (
            <Column
              key={status}
              status={status}
              issues={issuesByStatus[status]}
            />
          ))}
        </section>

        <CreateIssueDialog
          open={dialogState.matches("open")}
          onOpenChange={(open) => sendDialog({ type: open ? "OPEN" : "CLOSE" })}
        />
      </div>
    </BoardProvider>
  );
}
