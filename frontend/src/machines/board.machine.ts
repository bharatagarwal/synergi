import { assign, createMachine } from "xstate";
import type { Status } from "../schemas";

interface BoardContext {
  draggedIssueKey: string | null;
  dropTargetStatus: Status | null;
  // Key of the card the drop will land *before* (above). null = bottom of column.
  dropTargetKey: string | null;
}

type BoardEvent =
  | { type: "DRAG_START"; key: string }
  | { type: "DRAG_OVER"; status: Status }
  | { type: "DRAG_OVER_CARD"; status: Status; beforeKey: string }
  | { type: "DRAG_LEAVE" }
  | { type: "DROP" }
  | { type: "CANCEL" };

export const boardMachine = createMachine({
  id: "board",
  types: {
    context: {} as BoardContext,
    events: {} as BoardEvent,
  },
  context: {
    draggedIssueKey: null,
    dropTargetStatus: null,
    dropTargetKey: null,
  },
  initial: "idle",
  states: {
    idle: {
      on: {
        DRAG_START: {
          target: "dragging",
          actions: assign({ draggedIssueKey: ({ event }) => event.key }),
        },
      },
    },
    dragging: {
      on: {
        DRAG_OVER: {
          actions: assign({
            dropTargetStatus: ({ event }) => event.status,
            dropTargetKey: null,
          }),
        },
        DRAG_OVER_CARD: {
          actions: assign({
            dropTargetStatus: ({ event }) => event.status,
            dropTargetKey: ({ event }) => event.beforeKey,
          }),
        },
        DRAG_LEAVE: {
          actions: assign({
            dropTargetStatus: null,
            dropTargetKey: null,
          }),
        },
        DROP: {
          target: "idle",
          actions: assign({
            draggedIssueKey: null,
            dropTargetStatus: null,
            dropTargetKey: null,
          }),
        },
        CANCEL: {
          target: "idle",
          actions: assign({
            draggedIssueKey: null,
            dropTargetStatus: null,
            dropTargetKey: null,
          }),
        },
      },
    },
  },
});
