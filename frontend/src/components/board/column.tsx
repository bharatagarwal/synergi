import { cn } from "@/lib/utils";
import type { Issue, Status } from "../../schemas";
import { useBoardContext } from "./board-context";
import { Card } from "./card";

interface ColumnProps {
  status: Status;
  issues: Issue[];
}

const statusLabels: Record<Status, string> = {
  todo: "TODO",
  in_progress: "IN PROGRESS",
  done: "DONE",
};

export function Column({ status, issues }: ColumnProps) {
  const { dragState, onDragOver, onDragLeave, onDrop } = useBoardContext();
  const isDropTarget = dragState.dropTargetStatus === status;

  return (
    <section
      aria-label={`${statusLabels[status]} column`}
      aria-describedby={`${status}-count`}
      className={cn(
        "flex flex-col border-4 border-black bg-white shadow-brutal transition-shadow",
        isDropTarget && "bg-[#ff6600] shadow-none translate-x-1 translate-y-1",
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
      <div className="flex items-center justify-between border-b-4 border-black bg-black px-4 py-3">
        <h2 className="text-sm font-bold text-white tracking-wider uppercase">
          {statusLabels[status]}
        </h2>
        <span
          id={`${status}-count`}
          className="text-lg font-bold text-white"
          aria-label={`${issues.length} issues`}
        >
          {issues.length}
        </span>
      </div>
      <ul
        className="flex flex-col gap-0 flex-1 overflow-y-auto max-h-[600px]"
        aria-label={`${statusLabels[status]} issues`}
      >
        {issues.map((issue) => (
          <li key={issue.id}>
            <Card issue={issue} />
          </li>
        ))}
      </ul>
    </section>
  );
}
