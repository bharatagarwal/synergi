import { Button } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { useMachine } from "@xstate/react";
import { useIssue } from "../../api";
import { dialogMachine } from "../../machines";
import type { Priority, Status } from "../../schemas";
import { EditIssueDialog } from "./edit-issue-dialog";

interface IssueDetailProps {
  issueKey: string;
}

const statusLabels: Record<Status, string> = {
  todo: "Todo",
  in_progress: "In progress",
  done: "Done",
};

const statusDot: Record<Status, string> = {
  todo: "bg-zinc-300",
  in_progress: "bg-zinc-700",
  done: "bg-zinc-900",
};

const priorityConfig: Record<
  Priority,
  { label: string; chip: string; dot: string }
> = {
  p0: {
    label: "P0 — Critical",
    chip: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    dot: "bg-[#ef4444]",
  },
  p1: {
    label: "P1 — High",
    chip: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
    dot: "bg-[#f59e0b]",
  },
  p2: {
    label: "P2 — Normal",
    chip: "bg-zinc-100 text-zinc-600 ring-1 ring-inset ring-zinc-200",
    dot: "bg-[#71717a]",
  },
};

export function IssueDetail({ issueKey }: IssueDetailProps) {
  const { data: issue, isLoading, error } = useIssue(issueKey);
  const [dialogState, sendDialog] = useMachine(dialogMachine);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-sm text-zinc-500 animate-pulse">Loading...</p>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="mx-auto max-w-3xl px-8 py-12">
        <div className="surface-glass p-8">
          <p className="text-base font-semibold text-rose-700">
            Error: Issue not found
          </p>
          <p className="text-sm text-zinc-500 mt-1">
            This issue may have been removed or the key is incorrect.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium text-zinc-900 hover:text-zinc-700 transition-colors"
          >
            <span aria-hidden="true">←</span> Back to board
          </Link>
        </div>
      </div>
    );
  }

  const priority = priorityConfig[issue.priority];

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <span aria-hidden="true">←</span> Back to board
        </Link>
      </div>

      <article className="surface-glass-strong overflow-hidden">
        <header className="px-8 pt-7 pb-6 border-b border-zinc-200/70">
          <p className="key-mono mb-2">{issue.key}</p>
          <h1 className="text-[28px] font-bold tracking-tight text-zinc-900 leading-tight">
            {issue.title}
          </h1>
        </header>

        <div className="grid grid-cols-[1fr_240px]">
          <div className="px-8 py-7 border-r border-zinc-200/70">
            <section className="mb-8">
              <h2 className="key-mono uppercase tracking-[0.08em] mb-3">
                Description
              </h2>
              <p className="text-[14.5px] leading-relaxed text-zinc-700 whitespace-pre-wrap">
                {issue.description || (
                  <span className="text-zinc-400 italic">
                    No description provided.
                  </span>
                )}
              </p>
            </section>

            {issue.comments.length > 0 && (
              <section>
                <h2 className="key-mono uppercase tracking-[0.08em] mb-4 flex items-center gap-2">
                  Comments
                  <span className="text-zinc-400">·</span>
                  <span className="text-zinc-700">{issue.comments.length}</span>
                </h2>
                <ul className="flex flex-col gap-3">
                  {issue.comments.map((comment) => (
                    <li key={comment.id} className="surface-card p-5">
                      <div className="flex items-baseline gap-2 mb-2">
                        <span className="text-[13px] font-semibold text-zinc-900">
                          {comment.author.name}
                        </span>
                        <span className="key-mono text-zinc-400">
                          {new Date(comment.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-[13.5px] leading-relaxed text-zinc-700 whitespace-pre-wrap">
                        {comment.body}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="px-7 py-7 space-y-6 bg-zinc-50/40">
            <Field label="Status">
              <span className="inline-flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${statusDot[issue.status]}`}
                  aria-hidden="true"
                />
                <span className="text-[13px] font-medium text-zinc-900">
                  {statusLabels[issue.status]}
                </span>
              </span>
            </Field>

            <Field label="Priority">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${priority.chip}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${priority.dot}`}
                  aria-hidden="true"
                />
                {priority.label}
              </span>
            </Field>

            <Field label="Assignee">
              <span className="text-[13px] font-medium text-zinc-900">
                {issue.assignee?.name || (
                  <span className="text-zinc-400 italic font-normal">
                    Unassigned
                  </span>
                )}
              </span>
            </Field>

            <Field label="Created by">
              <span className="text-[13px] font-medium text-zinc-900">
                {issue.created_by.name}
              </span>
            </Field>

            {issue.links.length > 0 && (
              <Field label="Links">
                <ul className="space-y-1.5">
                  {issue.links.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13px] font-medium text-zinc-900 hover:text-zinc-600 underline underline-offset-2 decoration-zinc-300 hover:decoration-zinc-500 transition-colors"
                      >
                        {link.label || link.url}
                      </a>
                    </li>
                  ))}
                </ul>
              </Field>
            )}

            <Button
              onPress={() => sendDialog({ type: "OPEN" })}
              className="w-full bg-accent-vivid text-white shadow-vivid-button"
              radius="md"
            >
              Edit issue
            </Button>
          </aside>
        </div>
      </article>

      <EditIssueDialog
        issue={issue}
        open={dialogState.matches("open")}
        onOpenChange={(open) => sendDialog({ type: open ? "OPEN" : "CLOSE" })}
      />
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="key-mono uppercase tracking-[0.08em] text-zinc-500 mb-1.5">
        {label}
      </h3>
      {children}
    </div>
  );
}
