import { createMachine } from "xstate";

export const dialogMachine = createMachine({
  id: "dialog",
  initial: "closed",
  states: {
    closed: {
      on: { OPEN: "open" },
    },
    open: {
      on: { CLOSE: "closed" },
    },
  },
});
