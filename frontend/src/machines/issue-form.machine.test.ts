import { describe, expect, it } from "vitest";
import { createActor } from "xstate";
import { issueFormMachine } from "./issue-form.machine";

describe("issueFormMachine", () => {
  it("starts in editing state with default context", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    const snapshot = actor.getSnapshot();

    expect(snapshot.value).toBe("editing");
    expect(snapshot.context.title).toBe("");
    expect(snapshot.context.priority).toBe("p1");
  });

  it("updates title on SET_TITLE", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    actor.send({ type: "SET_TITLE", value: "New issue" });

    expect(actor.getSnapshot().context.title).toBe("New issue");
  });

  it("updates priority on SET_PRIORITY", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    actor.send({ type: "SET_PRIORITY", value: "p0" });

    expect(actor.getSnapshot().context.priority).toBe("p0");
  });

  it("updates assignee on SET_ASSIGNEE", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    actor.send({ type: "SET_ASSIGNEE", value: "user-123" });

    expect(actor.getSnapshot().context.assigneeId).toBe("user-123");
  });

  it("sets error when submitting empty title", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    actor.send({ type: "SUBMIT" });

    expect(actor.getSnapshot().value).toBe("editing");
    expect(actor.getSnapshot().context.errors.title).toBe("Title is required");
  });

  it("transitions to submitting with valid title", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    actor.send({ type: "SET_TITLE", value: "Valid title" });
    actor.send({ type: "SUBMIT" });

    expect(actor.getSnapshot().value).toBe("submitting");
  });

  it("transitions to success on SUBMIT_SUCCESS", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    actor.send({ type: "SET_TITLE", value: "Valid title" });
    actor.send({ type: "SUBMIT" });
    actor.send({ type: "SUBMIT_SUCCESS" });

    expect(actor.getSnapshot().value).toBe("success");
  });

  it("returns to editing on SUBMIT_ERROR", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    actor.send({ type: "SET_TITLE", value: "Valid title" });
    actor.send({ type: "SUBMIT" });
    actor.send({ type: "SUBMIT_ERROR", errors: { title: "Server error" } });

    expect(actor.getSnapshot().value).toBe("editing");
    expect(actor.getSnapshot().context.errors.title).toBe("Server error");
  });

  it("resets form on RESET", () => {
    const actor = createActor(issueFormMachine, { input: {} }).start();
    actor.send({ type: "SET_TITLE", value: "Some title" });
    actor.send({ type: "SET_PRIORITY", value: "p0" });
    actor.send({ type: "RESET" });

    const snapshot = actor.getSnapshot();
    expect(snapshot.value).toBe("editing");
    expect(snapshot.context.title).toBe("");
    expect(snapshot.context.priority).toBe("p1");
  });
});
