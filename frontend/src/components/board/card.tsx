import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import type { Issue, Priority, Status } from "../../schemas";
import { useBoardContext } from "./board-context";

interface CardProps {
  issue: Issue;
}

const priorityConfig: Record<
  Priority,
  { dot: string; chip: string; label: string }
> = {
  p0: {
    dot: "bg-[#ef4444]",
    chip: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    label: "P0",
  },
  p1: {
    dot: "bg-[#f59e0b]",
    chip: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
    label: "P1",
  },
  p2: {
    dot: "bg-[#71717a]",
    chip: "bg-zinc-100 text-zinc-600 ring-1 ring-inset ring-zinc-200",
    label: "P2",
  },
};

const STATUSES: Status[] = ["todo", "in_progress", "done"];

export function Card({ issue }: CardProps) {
  const {
    dragState,
    onDragStart,
    onDragEnd,
    onDragOverCard,
    onDrop,
    onKeyboardMove,
  } = useBoardContext();
  const isDragging = dragState.draggedKey === issue.key;
  const isDropBefore =
    dragState.draggedKey !== null &&
    dragState.draggedKey !== issue.key &&
    dragState.dropTargetStatus === issue.status &&
    dragState.dropTargetKey === issue.key;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const currentIndex = STATUSES.indexOf(issue.status);
    if (e.key === "ArrowRight" && currentIndex < STATUSES.length - 1) {
      e.preventDefault();
      onKeyboardMove(issue.key, STATUSES[currentIndex + 1]);
    } else if (e.key === "ArrowLeft" && currentIndex > 0) {
      e.preventDefault();
      onKeyboardMove(issue.key, STATUSES[currentIndex - 1]);
    }
  };

  const priority = priorityConfig[issue.priority];

  return (
    <Link
      to="/issues/$key"
      params={{ key: issue.key }}
      draggable
      onDragStart={() => onDragStart(issue.key)}
      onDragEnd={onDragEnd}
      onDragOver={
        isDragging
          ? undefined
          : (e) => {
              e.preventDefault();
              e.stopPropagation();
              onDragOverCard(issue.status, issue.key);
            }
      }
      onDrop={
        isDragging
          ? undefined
          : (e) => {
              e.preventDefault();
              e.stopPropagation();
              onDrop(issue.status);
            }
      }
      onKeyDown={handleKeyDown}
      aria-label={`${issue.title}, ${issue.key}, priority ${priority.label}. Use arrow keys to move.`}
      aria-describedby={`card-${issue.key}-status`}
      className={cn(
        "group relative block surface-card p-4",
        "transition-all duration-150 ease-out",
        "hover:border-zinc-300 hover:shadow-md hover:-translate-y-px",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-50",
        "cursor-grab active:cursor-grabbing",
        isDragging && "opacity-50 rotate-2",
        isDropBefore &&
          "before:absolute before:inset-x-0 before:-top-1.5 before:h-0.5 before:bg-zinc-900 before:rounded-full",
      )}
    >
      <span id={`card-${issue.key}-status`} className="sr-only">
        Status: {issue.status.replace("_", " ")}
      </span>
      <div className="flex items-center justify-between mb-2.5">
        <span className="key-mono">{issue.key}</span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide",
            priority.chip,
          )}
        >
          <span
            className={cn("h-1.5 w-1.5 rounded-full", priority.dot)}
            aria-hidden="true"
            title={priority.label}
          />
          {priority.label}
        </span>
      </div>
      <p className="text-[14px] font-medium leading-snug text-zinc-900 tracking-[-0.005em]">
        {issue.title}
      </p>
    </Link>
  );
}
