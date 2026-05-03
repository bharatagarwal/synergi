import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createActor } from "xstate";
import { dialogMachine } from "./dialog.machine";

describe("dialogMachine property tests", () => {
  it("OPEN always transitions to open state", () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        const actor = createActor(dialogMachine).start();
        actor.send({ type: "OPEN" });
        expect(actor.getSnapshot().value).toBe("open");
      }),
    );
  });

  it("CLOSE always transitions to closed state", () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        const actor = createActor(dialogMachine).start();
        actor.send({ type: "OPEN" });
        actor.send({ type: "CLOSE" });
        expect(actor.getSnapshot().value).toBe("closed");
      }),
    );
  });

  it("starts in closed state", () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        const actor = createActor(dialogMachine).start();
        expect(actor.getSnapshot().value).toBe("closed");
      }),
    );
  });

  it("random event sequences never crash and always in valid state", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            fc.constant({ type: "OPEN" as const }),
            fc.constant({ type: "CLOSE" as const }),
          ),
          { minLength: 1, maxLength: 50 },
        ),
        (events) => {
          const actor = createActor(dialogMachine).start();

          for (const event of events) {
            actor.send(event);
          }

          const snapshot = actor.getSnapshot();
          expect(["open", "closed"]).toContain(snapshot.value);
        },
      ),
    );
  });

  it("repeated OPEN in open state stays open", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10 }), (n) => {
        const actor = createActor(dialogMachine).start();
        actor.send({ type: "OPEN" });

        for (let i = 0; i < n; i++) {
          actor.send({ type: "OPEN" });
        }

        expect(actor.getSnapshot().value).toBe("open");
      }),
    );
  });
});
