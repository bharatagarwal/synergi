import { Button } from "@heroui/react";
import { useMachine } from "@xstate/react";
import { useMemo } from "react";
import { useIssues, useReorderIssue } from "../../api";
import { boardMachine, dialogMachine } from "../../machines";
import type { Issue, Status } from "../../schemas";
import { CreateIssueDialog } from "../issue";
import { BoardProvider } from "./board-context";
import { Column } from "./column";

const STATUSES: Status[] = ["todo", "in_progress", "done"];

const STATUS_LABELS: Record<Status, string> = {
  todo: "Todo",
  in_progress: "In progress",
  done: "Done",
};

function isValidTransition(from: Status, to: Status): boolean {
  if (from === to) return true; // same-column reorder allowed
  if (from === "todo" && to === "done") return false;
  return true;
}

function bucketByStatus(issues: Issue[]): Record<Status, Issue[]> {
  const acc: Record<Status, Issue[]> = { todo: [], in_progress: [], done: [] };
  for (const issue of issues) {
    acc[issue.status].push(issue);
  }
  // Sort each column by position DESC (highest = top of column).
  for (const status of STATUSES) {
    acc[status].sort((a, b) => b.position - a.position);
  }
  return acc;
}

export function buildDragAnnouncement(
  draggedKey: string | null,
  dropTargetStatus: Status | null,
  dropTargetKey: string | null,
  issues: Issue[],
): string {
  if (!draggedKey || !dropTargetStatus) return "";
  const dragged = issues.find((i) => i.key === draggedKey);
  if (!dragged) return "";
  const columnLabel = STATUS_LABELS[dropTargetStatus];
  if (dropTargetKey && dropTargetKey !== draggedKey) {
    const target = issues.find((i) => i.key === dropTargetKey);
    if (target) {
      return `Moving ${dragged.title} above ${target.title} in ${columnLabel}`;
    }
  }
  return `Moving ${dragged.title} to bottom of ${columnLabel}`;
}

export function Board() {
  const { data: issues = [], isLoading } = useIssues();
  const reorderIssue = useReorderIssue();
  const [boardState, sendBoard] = useMachine(boardMachine);
  const [dialogState, sendDialog] = useMachine(dialogMachine);

  const issuesByStatus = useMemo(() => bucketByStatus(issues), [issues]);

  const dragAnnouncement = useMemo(
    () =>
      buildDragAnnouncement(
        boardState.context.draggedIssueKey,
        boardState.context.dropTargetStatus,
        boardState.context.dropTargetKey,
        issues,
      ),
    [boardState.context, issues],
  );

  const boardContextValue = useMemo(
    () => ({
      dragState: {
        draggedKey: boardState.context.draggedIssueKey,
        dropTargetStatus: boardState.context.dropTargetStatus,
        dropTargetKey: boardState.context.dropTargetKey,
      },
      onDragStart: (key: string) => sendBoard({ type: "DRAG_START", key }),
      onDragEnd: () => sendBoard({ type: "CANCEL" }),
      onDragOver: (status: Status) => sendBoard({ type: "DRAG_OVER", status }),
      onDragOverCard: (status: Status, beforeKey: string) =>
        sendBoard({ type: "DRAG_OVER_CARD", status, beforeKey }),
      onDragLeave: () => sendBoard({ type: "DRAG_LEAVE" }),
      onDrop: (targetStatus: Status) => {
        const { draggedIssueKey, dropTargetKey } = boardState.context;
        if (!draggedIssueKey) return;

        const issue = issues.find((i) => i.key === draggedIssueKey);
        if (!issue || !isValidTransition(issue.status, targetStatus)) {
          sendBoard({ type: "CANCEL" });
          return;
        }

        // Skip the API call when dropping onto self in the same column.
        if (
          issue.status === targetStatus &&
          dropTargetKey === draggedIssueKey
        ) {
          sendBoard({ type: "DROP" });
          return;
        }

        reorderIssue.mutate({
          key: draggedIssueKey,
          beforeKey: dropTargetKey,
          targetStatus:
            issue.status === targetStatus ? undefined : targetStatus,
          actorId: issue.created_by_id,
        });
        sendBoard({ type: "DROP" });
      },
      onKeyboardMove: (key: string, targetStatus: Status) => {
        const issue = issues.find((i) => i.key === key);
        if (!issue || issue.status === targetStatus) return;
        if (!isValidTransition(issue.status, targetStatus)) return;

        reorderIssue.mutate({
          key,
          beforeKey: null,
          targetStatus,
          actorId: issue.created_by_id,
        });
      },
    }),
    [boardState.context, issues, sendBoard, reorderIssue],
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-sm text-zinc-500 animate-pulse">Loading...</p>
      </div>
    );
  }

  return (
    <BoardProvider value={boardContextValue}>
      <div className="mx-auto max-w-7xl px-8 py-10">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="key-mono uppercase text-zinc-500 mb-1.5 tracking-[0.08em]">
              Board
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Active issues
            </h1>
          </div>
          <Button
            onPress={() => sendDialog({ type: "OPEN" })}
            className="bg-accent-vivid text-white shadow-vivid-button rounded-xl px-5 h-11 font-semibold"
            radius="lg"
          >
            <span className="text-base leading-none -mt-0.5">+</span>
            New issue
          </Button>
        </div>

        <p className="sr-only">
          Use arrow keys to move issues between columns. Press left or right
          arrow on a focused card to change its status.
        </p>
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {dragAnnouncement}
        </div>
        <section className="grid grid-cols-3 gap-5" aria-label="Issue board">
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
