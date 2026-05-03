import { describe, expect, it } from "vitest";
import { createActor } from "xstate";
import { dialogMachine } from "./dialog.machine";

describe("dialogMachine", () => {
  it("starts in closed state", () => {
    const actor = createActor(dialogMachine).start();
    expect(actor.getSnapshot().value).toBe("closed");
  });

  it("transitions to open on OPEN", () => {
    const actor = createActor(dialogMachine).start();
    actor.send({ type: "OPEN" });
    expect(actor.getSnapshot().value).toBe("open");
  });

  it("transitions to closed on CLOSE", () => {
    const actor = createActor(dialogMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "CLOSE" });
    expect(actor.getSnapshot().value).toBe("closed");
  });
});
