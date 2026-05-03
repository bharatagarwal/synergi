import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createActor } from "xstate";
import { boardMachine } from "./board.machine";

const issueKeyArb = fc.stringMatching(/^SYN-[1-9][0-9]{0,3}$/);
const statusArb = fc.constantFrom("todo", "in_progress", "done");

describe("boardMachine property tests", () => {
  it("DRAG_START always transitions to dragging with correct key", () => {
    fc.assert(
      fc.property(issueKeyArb, (key) => {
        const actor = createActor(boardMachine).start();
        actor.send({ type: "DRAG_START", key });

        const snapshot = actor.getSnapshot();
        expect(snapshot.value).toBe("dragging");
        expect(snapshot.context.draggedIssueKey).toBe(key);
      }),
    );
  });

  it("DRAG_OVER sets dropTargetStatus correctly", () => {
    fc.assert(
      fc.property(issueKeyArb, statusArb, (key, status) => {
        const actor = createActor(boardMachine).start();
        actor.send({ type: "DRAG_START", key });
        actor.send({ type: "DRAG_OVER", status });

        expect(actor.getSnapshot().context.dropTargetStatus).toBe(status);
      }),
    );
  });

  it("DROP always returns to idle with cleared context", () => {
    fc.assert(
      fc.property(issueKeyArb, (key) => {
        const actor = createActor(boardMachine).start();
        actor.send({ type: "DRAG_START", key });
        actor.send({ type: "DROP" });

        const snapshot = actor.getSnapshot();
        expect(snapshot.value).toBe("idle");
        expect(snapshot.context.draggedIssueKey).toBeNull();
        expect(snapshot.context.dropTargetStatus).toBeNull();
      }),
    );
  });

  it("CANCEL always returns to idle with cleared context", () => {
    fc.assert(
      fc.property(issueKeyArb, (key) => {
        const actor = createActor(boardMachine).start();
        actor.send({ type: "DRAG_START", key });
        actor.send({ type: "CANCEL" });

        const snapshot = actor.getSnapshot();
        expect(snapshot.value).toBe("idle");
        expect(snapshot.context.draggedIssueKey).toBeNull();
      }),
    );
  });

  it("random event sequences never crash", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            issueKeyArb.map((key) => ({ type: "DRAG_START" as const, key })),
            statusArb.map((status) => ({ type: "DRAG_OVER" as const, status })),
            fc.constant({ type: "DRAG_LEAVE" as const }),
            fc.constant({ type: "DROP" as const }),
            fc.constant({ type: "CANCEL" as const }),
          ),
          { minLength: 1, maxLength: 20 },
        ),
        (events) => {
          const actor = createActor(boardMachine).start();

          for (const event of events) {
            actor.send(event);
          }

          const snapshot = actor.getSnapshot();
          expect(["idle", "dragging"]).toContain(snapshot.value);
        },
      ),
    );
  });
});
