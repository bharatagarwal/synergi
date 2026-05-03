import { createContext, useContext } from "react";
import type { Status } from "../../schemas";

interface DragState {
  draggedKey: string | null;
  dropTargetStatus: Status | null;
  dropTargetKey: string | null;
}

interface BoardContextValue {
  dragState: DragState;
  onDragStart: (key: string) => void;
  onDragEnd: () => void;
  onDragOver: (status: Status) => void;
  onDragOverCard: (status: Status, beforeKey: string) => void;
  onDragLeave: () => void;
  onDrop: (targetStatus: Status) => void;
  onKeyboardMove: (key: string, targetStatus: Status) => void;
}

const BoardContext = createContext<BoardContextValue | null>(null);

export function useBoardContext() {
  const context = useContext(BoardContext);
  if (!context) {
    throw new Error("useBoardContext must be used within BoardProvider");
  }
  return context;
}

export const BoardProvider = BoardContext.Provider;
