import { z } from "zod";

export const Status = z.enum(["todo", "in_progress", "done"]);
export type Status = z.infer<typeof Status>;

export const Priority = z.enum(["p0", "p1", "p2"]);
export type Priority = z.infer<typeof Priority>;

export const User = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  role: z.string(),
  created_at: z.string().datetime(),
});
export type User = z.infer<typeof User>;

export const Comment = z.object({
  id: z.string().uuid(),
  body: z.string(),
  author: User.pick({ id: true, name: true }),
  created_at: z.string().datetime(),
});
export type Comment = z.infer<typeof Comment>;

export const Link = z.object({
  id: z.string().uuid(),
  url: z.string().url(),
  label: z.string().nullable(),
});
export type Link = z.infer<typeof Link>;

export const ActivityLog = z.object({
  id: z.string().uuid(),
  action: z.string(),
  actor: User.pick({ id: true, name: true }),
  old_value: z.string().nullable(),
  new_value: z.string().nullable(),
  created_at: z.string().datetime(),
});
export type ActivityLog = z.infer<typeof ActivityLog>;

export const Issue = z.object({
  id: z.string().uuid(),
  key: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  status: Status,
  priority: Priority,
  position: z.number(),
  assignee_id: z.string().uuid().nullable(),
  created_by_id: z.string().uuid(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type Issue = z.infer<typeof Issue>;

export const IssueDetail = Issue.extend({
  assignee: User.pick({ id: true, name: true }).nullable(),
  created_by: User.pick({ id: true, name: true }),
  comments: z.array(Comment),
  links: z.array(Link),
});
export type IssueDetail = z.infer<typeof IssueDetail>;

export const IssueCreate = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  priority: Priority.default("p1"),
  assignee_id: z.string().uuid().optional(),
});
export type IssueCreate = z.infer<typeof IssueCreate>;

// Status changes flow through useReorderIssue (POST /issues/:key/reorder)
// to keep position and status coherent — IssueUpdate is metadata-only.
export const IssueUpdate = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  priority: Priority.optional(),
  assignee_id: z.string().uuid().nullable().optional(),
});
export type IssueUpdate = z.infer<typeof IssueUpdate>;

export const CommentCreate = z.object({
  body: z.string().min(1),
});
export type CommentCreate = z.infer<typeof CommentCreate>;

export const LinkCreate = z.object({
  url: z.string().url(),
  label: z.string().optional(),
});
export type LinkCreate = z.infer<typeof LinkCreate>;

export const UserCreate = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.string().default("member"),
});
export type UserCreate = z.infer<typeof UserCreate>;
