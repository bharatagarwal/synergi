import { cn } from "@/lib/utils";
import type { Issue, Status } from "../../schemas";
import { useBoardContext } from "./board-context";
import { Card } from "./card";

interface ColumnProps {
  status: Status;
  issues: Issue[];
}

const statusLabels: Record<Status, string> = {
  todo: "Todo",
  in_progress: "In progress",
  done: "Done",
};

const statusAccent: Record<Status, string> = {
  todo: "bg-zinc-300",
  in_progress: "bg-zinc-700",
  done: "bg-zinc-900",
};

export function Column({ status, issues }: ColumnProps) {
  const { dragState, onDragOver, onDragLeave, onDrop } = useBoardContext();
  const isDropTarget = dragState.dropTargetStatus === status;

  return (
    <section
      aria-label={`${statusLabels[status]} column`}
      aria-describedby={`${status}-count`}
      className={cn(
        "flex flex-col surface-glass p-4 transition-all duration-200 ease-out",
        isDropTarget &&
          "ring-2 ring-zinc-900/30 ring-offset-2 ring-offset-zinc-50 -translate-y-0.5 shadow-glass-lg",
      )}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver(status);
      }}
      onDragLeave={onDragLeave}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(status);
      }}
    >
      <div className="flex items-center justify-between px-1.5 pb-3 mb-3 border-b border-zinc-200/70">
        <div className="flex items-center gap-2.5">
          <span
            className={cn("h-2 w-2 rounded-full", statusAccent[status])}
            aria-hidden="true"
          />
          <h2 className="text-[13px] font-semibold tracking-tight text-zinc-900">
            {statusLabels[status]}
          </h2>
        </div>
        <span
          id={`${status}-count`}
          className="key-mono text-zinc-500"
          aria-label={`${issues.length} issues`}
        >
          {issues.length}
        </span>
      </div>
      <ul
        className="flex flex-col gap-2.5 flex-1 overflow-y-auto max-h-[calc(100vh-260px)] pr-0.5"
        aria-label={`${statusLabels[status]} issues`}
      >
        {issues.map((issue) => (
          <li key={issue.id}>
            <Card issue={issue} />
          </li>
        ))}
        {issues.length === 0 && (
          <li className="text-center py-8 text-[12.5px] text-zinc-400 italic">
            No issues
          </li>
        )}
      </ul>
    </section>
  );
}
