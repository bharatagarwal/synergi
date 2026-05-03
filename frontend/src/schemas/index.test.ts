import { describe, expect, it } from "vitest";
import {
  Issue,
  IssueCreate,
  IssueUpdate,
  Priority,
  Status,
  User,
} from "./index";

describe("Status schema", () => {
  it("accepts valid statuses", () => {
    expect(Status.parse("todo")).toBe("todo");
    expect(Status.parse("in_progress")).toBe("in_progress");
    expect(Status.parse("done")).toBe("done");
  });

  it("rejects invalid status", () => {
    expect(() => Status.parse("invalid")).toThrow();
  });
});

describe("Priority schema", () => {
  it("accepts valid priorities", () => {
    expect(Priority.parse("p0")).toBe("p0");
    expect(Priority.parse("p1")).toBe("p1");
    expect(Priority.parse("p2")).toBe("p2");
  });

  it("rejects invalid priority", () => {
    expect(() => Priority.parse("p3")).toThrow();
  });
});

describe("User schema", () => {
  it("parses valid user", () => {
    const user = User.parse({
      id: "550e8400-e29b-41d4-a716-446655440000",
      name: "Alice",
      email: "alice@test.com",
      role: "dev",
      created_at: "2024-01-01T00:00:00Z",
    });
    expect(user.name).toBe("Alice");
  });

  it("rejects invalid email", () => {
    expect(() =>
      User.parse({
        id: "550e8400-e29b-41d4-a716-446655440000",
        name: "Alice",
        email: "not-an-email",
        role: "dev",
        created_at: "2024-01-01T00:00:00Z",
      }),
    ).toThrow();
  });
});

describe("Issue schema", () => {
  const validIssue = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    key: "SYN-1",
    title: "Fix bug",
    description: null,
    status: "todo",
    priority: "p1",
    position: 1000,
    assignee_id: null,
    created_by_id: "550e8400-e29b-41d4-a716-446655440001",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  };

  it("parses valid issue", () => {
    const issue = Issue.parse(validIssue);
    expect(issue.key).toBe("SYN-1");
    expect(issue.status).toBe("todo");
  });
});

describe("IssueCreate schema", () => {
  it("requires title", () => {
    expect(() => IssueCreate.parse({})).toThrow();
  });

  it("defaults priority to p1", () => {
    const issue = IssueCreate.parse({ title: "Test" });
    expect(issue.priority).toBe("p1");
  });

  it("accepts full input", () => {
    const issue = IssueCreate.parse({
      title: "Test",
      description: "Description",
      priority: "p0",
      assignee_id: "550e8400-e29b-41d4-a716-446655440000",
    });
    expect(issue.title).toBe("Test");
    expect(issue.priority).toBe("p0");
  });
});

describe("IssueUpdate schema", () => {
  it("allows partial updates", () => {
    const update = IssueUpdate.parse({ status: "done" });
    expect(update.status).toBe("done");
    expect(update.title).toBeUndefined();
  });

  it("allows null assignee_id", () => {
    const update = IssueUpdate.parse({ assignee_id: null });
    expect(update.assignee_id).toBeNull();
  });
});
