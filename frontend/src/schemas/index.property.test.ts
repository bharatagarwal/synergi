import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  Issue,
  IssueCreate,
  IssueUpdate,
  Priority,
  Status,
  User,
} from "./index";

const isoDateArb = fc
  .integer({ min: Date.parse("2020-01-01"), max: Date.parse("2030-12-31") })
  .map((ts) => new Date(ts).toISOString());

const validEmailArb = fc
  .tuple(
    fc.stringMatching(/^[a-z][a-z0-9]{2,10}$/),
    fc.stringMatching(/^[a-z]{2,6}$/),
    fc.constantFrom("com", "org", "net", "io"),
  )
  .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

describe("Schema property tests", () => {
  it("Status accepts all valid values", () => {
    fc.assert(
      fc.property(fc.constantFrom("todo", "in_progress", "done"), (status) => {
        expect(Status.parse(status)).toBe(status);
      }),
    );
  });

  it("Priority accepts all valid values", () => {
    fc.assert(
      fc.property(fc.constantFrom("p0", "p1", "p2"), (priority) => {
        expect(Priority.parse(priority)).toBe(priority);
      }),
    );
  });

  it("IssueCreate accepts valid inputs and defaults priority", () => {
    fc.assert(
      fc.property(
        fc.record({
          title: fc.string({ minLength: 1, maxLength: 200 }),
          description: fc.option(fc.string({ maxLength: 1000 }), {
            nil: undefined,
          }),
          priority: fc.option(fc.constantFrom("p0", "p1", "p2"), {
            nil: undefined,
          }),
          assignee_id: fc.option(fc.uuid(), { nil: undefined }),
        }),
        (input) => {
          const result = IssueCreate.parse(input);
          expect(result.title).toBe(input.title);
          expect(result.priority).toBe(input.priority ?? "p1");
        },
      ),
    );
  });

  it("IssueUpdate accepts partial updates", () => {
    fc.assert(
      fc.property(
        fc.record({
          title: fc.option(fc.string({ minLength: 1, maxLength: 200 }), {
            nil: undefined,
          }),
          description: fc.option(fc.string({ maxLength: 1000 }), {
            nil: undefined,
          }),
          status: fc.option(fc.constantFrom("todo", "in_progress", "done"), {
            nil: undefined,
          }),
          priority: fc.option(fc.constantFrom("p0", "p1", "p2"), {
            nil: undefined,
          }),
          assignee_id: fc.option(fc.oneof(fc.uuid(), fc.constant(null)), {
            nil: undefined,
          }),
        }),
        (input) => {
          const result = IssueUpdate.parse(input);
          for (const [key, value] of Object.entries(input)) {
            if (value !== undefined) {
              expect(result[key as keyof typeof result]).toEqual(value);
            }
          }
        },
      ),
    );
  });

  it("User accepts valid user objects", () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.uuid(),
          name: fc.string({ minLength: 1, maxLength: 100 }),
          email: validEmailArb,
          role: fc.constantFrom("admin", "dev"),
          created_at: isoDateArb,
        }),
        (user) => {
          const result = User.parse(user);
          expect(result.id).toBe(user.id);
          expect(result.email).toBe(user.email);
        },
      ),
    );
  });

  it("Issue accepts valid issue objects", () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.uuid(),
          key: fc.stringMatching(/^SYN-[1-9][0-9]{0,5}$/),
          title: fc.string({ minLength: 1, maxLength: 200 }),
          description: fc.option(fc.string({ maxLength: 1000 }), { nil: null }),
          status: fc.constantFrom("todo", "in_progress", "done"),
          priority: fc.constantFrom("p0", "p1", "p2"),
          position: fc.double({
            min: 0.001,
            max: 1e9,
            noNaN: true,
          }),
          assignee_id: fc.option(fc.uuid(), { nil: null }),
          created_by_id: fc.uuid(),
          created_at: isoDateArb,
          updated_at: isoDateArb,
        }),
        (issue) => {
          const result = Issue.parse(issue);
          expect(result.key).toBe(issue.key);
          expect(result.status).toBe(issue.status);
        },
      ),
    );
  });
});
