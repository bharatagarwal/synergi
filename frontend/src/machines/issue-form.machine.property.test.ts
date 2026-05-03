import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createActor } from "xstate";
import { issueFormMachine } from "./issue-form.machine";

const titleArb = fc.string({ minLength: 0, maxLength: 100 });
const descriptionArb = fc.string({ minLength: 0, maxLength: 500 });
const priorityArb = fc.constantFrom("p0", "p1", "p2");
const assigneeArb = fc.option(fc.uuid(), { nil: null });

describe("issueFormMachine property tests", () => {
  it("SET_TITLE always updates title in context", () => {
    fc.assert(
      fc.property(titleArb, (title) => {
        const actor = createActor(issueFormMachine, { input: {} }).start();
        actor.send({ type: "SET_TITLE", value: title });
        expect(actor.getSnapshot().context.title).toBe(title);
      }),
    );
  });

  it("SET_DESCRIPTION always updates description in context", () => {
    fc.assert(
      fc.property(descriptionArb, (description) => {
        const actor = createActor(issueFormMachine, { input: {} }).start();
        actor.send({ type: "SET_DESCRIPTION", value: description });
        expect(actor.getSnapshot().context.description).toBe(description);
      }),
    );
  });

  it("SET_PRIORITY always updates priority in context", () => {
    fc.assert(
      fc.property(priorityArb, (priority) => {
        const actor = createActor(issueFormMachine, { input: {} }).start();
        actor.send({ type: "SET_PRIORITY", value: priority });
        expect(actor.getSnapshot().context.priority).toBe(priority);
      }),
    );
  });

  it("SET_ASSIGNEE always updates assigneeId in context", () => {
    fc.assert(
      fc.property(assigneeArb, (assigneeId) => {
        const actor = createActor(issueFormMachine, { input: {} }).start();
        actor.send({ type: "SET_ASSIGNEE", value: assigneeId });
        expect(actor.getSnapshot().context.assigneeId).toBe(assigneeId);
      }),
    );
  });

  it("SUBMIT with empty title sets error and stays in editing", () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        const actor = createActor(issueFormMachine, { input: {} }).start();
        actor.send({ type: "SUBMIT" });

        const snapshot = actor.getSnapshot();
        expect(snapshot.value).toBe("editing");
        expect(snapshot.context.errors.title).toBe("Title is required");
      }),
    );
  });

  it("SUBMIT with non-empty title transitions to submitting", () => {
    fc.assert(
      fc.property(
        fc
          .string({ minLength: 1, maxLength: 100 })
          .filter((s) => s.trim().length > 0),
        (title) => {
          const actor = createActor(issueFormMachine, { input: {} }).start();
          actor.send({ type: "SET_TITLE", value: title });
          actor.send({ type: "SUBMIT" });
          expect(actor.getSnapshot().value).toBe("submitting");
        },
      ),
    );
  });

  it("SUBMIT_SUCCESS transitions to final success state", () => {
    fc.assert(
      fc.property(
        fc
          .string({ minLength: 1, maxLength: 100 })
          .filter((s) => s.trim().length > 0),
        (title) => {
          const actor = createActor(issueFormMachine, { input: {} }).start();
          actor.send({ type: "SET_TITLE", value: title });
          actor.send({ type: "SUBMIT" });
          actor.send({ type: "SUBMIT_SUCCESS" });
          expect(actor.getSnapshot().value).toBe("success");
        },
      ),
    );
  });

  it("RESET clears all fields and returns to editing", () => {
    fc.assert(
      fc.property(
        titleArb,
        descriptionArb,
        priorityArb,
        (title, desc, priority) => {
          const actor = createActor(issueFormMachine, { input: {} }).start();
          actor.send({ type: "SET_TITLE", value: title });
          actor.send({ type: "SET_DESCRIPTION", value: desc });
          actor.send({ type: "SET_PRIORITY", value: priority });
          actor.send({ type: "RESET" });

          const ctx = actor.getSnapshot().context;
          expect(ctx.title).toBe("");
          expect(ctx.description).toBe("");
          expect(ctx.priority).toBe("p1");
          expect(ctx.assigneeId).toBeNull();
          expect(actor.getSnapshot().value).toBe("editing");
        },
      ),
    );
  });

  it("random event sequences never crash", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            titleArb.map((value) => ({ type: "SET_TITLE" as const, value })),
            descriptionArb.map((value) => ({
              type: "SET_DESCRIPTION" as const,
              value,
            })),
            priorityArb.map((value) => ({
              type: "SET_PRIORITY" as const,
              value,
            })),
            assigneeArb.map((value) => ({
              type: "SET_ASSIGNEE" as const,
              value,
            })),
            fc.constant({ type: "SUBMIT" as const }),
            fc.constant({ type: "SUBMIT_SUCCESS" as const }),
            fc.record({
              type: fc.constant("SUBMIT_ERROR" as const),
              errors: fc.dictionary(fc.string(), fc.string()),
            }),
            fc.constant({ type: "RESET" as const }),
          ),
          { minLength: 1, maxLength: 30 },
        ),
        (events) => {
          const actor = createActor(issueFormMachine, { input: {} }).start();

          for (const event of events) {
            actor.send(event);
          }

          const snapshot = actor.getSnapshot();
          expect(["editing", "submitting", "success"]).toContain(
            snapshot.value,
          );
        },
      ),
    );
  });
});
