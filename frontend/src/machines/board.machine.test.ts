import { describe, expect, it } from "vitest";
import { createActor } from "xstate";
import { boardMachine } from "./board.machine";

describe("boardMachine", () => {
  it("starts in idle state", () => {
    const actor = createActor(boardMachine).start();
    expect(actor.getSnapshot().value).toBe("idle");
    expect(actor.getSnapshot().context.draggedIssueKey).toBeNull();
  });

  it("transitions to dragging on DRAG_START", () => {
    const actor = createActor(boardMachine).start();
    actor.send({ type: "DRAG_START", key: "SYN-1" });

    expect(actor.getSnapshot().value).toBe("dragging");
    expect(actor.getSnapshot().context.draggedIssueKey).toBe("SYN-1");
  });

  it("sets drop target on DRAG_OVER", () => {
    const actor = createActor(boardMachine).start();
    actor.send({ type: "DRAG_START", key: "SYN-1" });
    actor.send({ type: "DRAG_OVER", status: "done" });

    expect(actor.getSnapshot().context.dropTargetStatus).toBe("done");
  });

  it("clears drop target on DRAG_LEAVE", () => {
    const actor = createActor(boardMachine).start();
    actor.send({ type: "DRAG_START", key: "SYN-1" });
    actor.send({ type: "DRAG_OVER", status: "done" });
    actor.send({ type: "DRAG_LEAVE" });

    expect(actor.getSnapshot().context.dropTargetStatus).toBeNull();
  });

  it("returns to idle on DROP", () => {
    const actor = createActor(boardMachine).start();
    actor.send({ type: "DRAG_START", key: "SYN-1" });
    actor.send({ type: "DROP" });

    expect(actor.getSnapshot().value).toBe("idle");
    expect(actor.getSnapshot().context.draggedIssueKey).toBeNull();
  });

  it("returns to idle on CANCEL", () => {
    const actor = createActor(boardMachine).start();
    actor.send({ type: "DRAG_START", key: "SYN-1" });
    actor.send({ type: "CANCEL" });

    expect(actor.getSnapshot().value).toBe("idle");
    expect(actor.getSnapshot().context.draggedIssueKey).toBeNull();
  });
});
