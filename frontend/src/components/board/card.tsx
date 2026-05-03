import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import type { Issue, Priority, Status } from "../../schemas";
import { useBoardContext } from "./board-context";

interface CardProps {
  issue: Issue;
}

const priorityConfig: Record<Priority, { bg: string; label: string }> = {
  p0: { bg: "bg-[#ff0000]", label: "P0" },
  p1: { bg: "bg-[#ffcc00]", label: "P1" },
  p2: { bg: "bg-[#00ccff]", label: "P2" },
};

const STATUSES: Status[] = ["todo", "in_progress", "done"];

export function Card({ issue }: CardProps) {
  const { dragState, onDragStart, onDragEnd, onKeyboardMove } =
    useBoardContext();
  const isDragging = dragState.draggedKey === issue.key;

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
      onKeyDown={handleKeyDown}
      aria-label={`${issue.title}, ${issue.key}, priority ${priority.label}. Use arrow keys to move.`}
      aria-describedby={`card-${issue.key}-status`}
      className={cn(
        "group block border-t-4 border-black bg-white p-4",
        "hover:bg-black hover:text-white",
        "focus:outline-none focus:ring-4 focus:ring-[#ff6600] focus:ring-inset",
        "cursor-grab active:cursor-grabbing",
        "transition-all duration-100",
        isDragging && "opacity-50 rotate-2",
      )}
    >
      <span id={`card-${issue.key}-status`} className="sr-only">
        Status: {issue.status.replace("_", " ")}
      </span>
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "mt-0.5 h-4 w-4 border-2 border-black flex-shrink-0",
            priority.bg,
          )}
          aria-hidden="true"
          title={priority.label}
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold leading-tight uppercase">
            {issue.title}
          </p>
          <p className="text-xs mt-2 opacity-50 group-hover:opacity-100">
            {issue.key}
          </p>
        </div>
      </div>
    </Link>
  );
}
