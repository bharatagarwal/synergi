import { assign, createMachine } from "xstate";
import type { Priority } from "../schemas";

interface IssueFormContext {
  title: string;
  description: string;
  priority: Priority;
  assigneeId: string | null;
  errors: Record<string, string>;
}

export interface IssueFormInput {
  title?: string;
  description?: string;
  priority?: Priority;
  assigneeId?: string | null;
}

type IssueFormEvent =
  | { type: "SET_TITLE"; value: string }
  | { type: "SET_DESCRIPTION"; value: string }
  | { type: "SET_PRIORITY"; value: Priority }
  | { type: "SET_ASSIGNEE"; value: string | null }
  | { type: "SUBMIT" }
  | { type: "SUBMIT_SUCCESS" }
  | { type: "SUBMIT_ERROR"; errors: Record<string, string> }
  | { type: "RESET" };

export const issueFormMachine = createMachine({
  id: "issueForm",
  types: {
    context: {} as IssueFormContext,
    events: {} as IssueFormEvent,
    input: {} as IssueFormInput,
  },
  context: ({ input }) => ({
    title: input?.title ?? "",
    description: input?.description ?? "",
    priority: input?.priority ?? ("p1" as Priority),
    assigneeId: input?.assigneeId ?? null,
    errors: {},
  }),
  initial: "editing",
  states: {
    editing: {
      on: {
        SET_TITLE: {
          actions: assign({ title: ({ event }) => event.value, errors: {} }),
        },
        SET_DESCRIPTION: {
          actions: assign({ description: ({ event }) => event.value }),
        },
        SET_PRIORITY: {
          actions: assign({ priority: ({ event }) => event.value }),
        },
        SET_ASSIGNEE: {
          actions: assign({ assigneeId: ({ event }) => event.value }),
        },
        SUBMIT: [
          {
            guard: ({ context }) => context.title.trim().length > 0,
            target: "submitting",
          },
          {
            actions: assign({
              errors: { title: "Title is required" },
            }),
          },
        ],
      },
    },
    submitting: {
      on: {
        SUBMIT_SUCCESS: "success",
        SUBMIT_ERROR: {
          target: "editing",
          actions: assign({ errors: ({ event }) => event.errors }),
        },
      },
    },
    success: {
      type: "final",
    },
  },
  on: {
    RESET: {
      target: ".editing",
      actions: assign({
        title: "",
        description: "",
        priority: "p1" as Priority,
        assigneeId: null,
        errors: {},
      }),
    },
  },
});
