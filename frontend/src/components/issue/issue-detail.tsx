import { Link } from "@tanstack/react-router";
import { useMachine } from "@xstate/react";
import { useIssue } from "../../api";
import { dialogMachine } from "../../machines";
import type { Priority, Status } from "../../schemas";
import { Button } from "../ui/button";
import { EditIssueDialog } from "./edit-issue-dialog";

interface IssueDetailProps {
  issueKey: string;
}

const statusLabels: Record<Status, string> = {
  todo: "TODO",
  in_progress: "IN PROGRESS",
  done: "DONE",
};

const priorityConfig: Record<Priority, { label: string; color: string }> = {
  p0: { label: "P0 - CRITICAL", color: "bg-[#ff0000]" },
  p1: { label: "P1 - HIGH", color: "bg-[#ffcc00]" },
  p2: { label: "P2 - NORMAL", color: "bg-[#00ccff]" },
};

export function IssueDetail({ issueKey }: IssueDetailProps) {
  const { data: issue, isLoading, error } = useIssue(issueKey);
  const [dialogState, sendDialog] = useMachine(dialogMachine);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-2xl font-bold uppercase">LOADING...</p>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="p-8">
        <p className="text-xl font-bold text-[#ff0000] uppercase">
          ERROR: ISSUE NOT FOUND
        </p>
        <Link
          to="/"
          className="text-sm font-bold uppercase hover:text-[#ff6600] mt-4 block"
        >
          ← BACK
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-8">
      <div className="mb-6">
        <Link
          to="/"
          className="text-sm font-bold uppercase hover:text-[#ff6600] transition-colors"
        >
          ← BACK TO BOARD
        </Link>
      </div>

      <div className="border-8 border-black shadow-brutal-lg bg-white transition-shadow">
        <div className="border-b-8 border-black bg-black text-white p-6">
          <p className="text-sm mb-2 text-[#ff6600] font-bold">{issue.key}</p>
          <h1 className="text-3xl font-bold uppercase tracking-tight">
            {issue.title}
          </h1>
        </div>

        <div className="flex">
          <div className="flex-1 p-6 border-r-8 border-black">
            <div className="mb-6">
              <h2 className="text-sm font-bold uppercase mb-3 tracking-wider">
                Description
              </h2>
              <p className="text-base leading-relaxed">
                {issue.description || "—"}
              </p>
            </div>

            {issue.comments.length > 0 && (
              <div>
                <h2 className="text-sm font-bold uppercase mb-3 tracking-wider">
                  Comments{" "}
                  <span className="text-[#ff6600]">
                    [{issue.comments.length}]
                  </span>
                </h2>
                <div className="space-y-3">
                  {issue.comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="border-4 border-black p-4 shadow-brutal-sm transition-shadow"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-sm font-bold uppercase">
                          {comment.author.name}
                        </span>
                        <span className="text-xs opacity-50">
                          {new Date(comment.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm">{comment.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="w-64 p-6 space-y-6 bg-[#f5f5f5]">
            <div>
              <h3 className="text-xs font-bold uppercase mb-2 tracking-wider opacity-50">
                Status
              </h3>
              <p className="text-sm font-bold uppercase">
                {statusLabels[issue.status]}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase mb-2 tracking-wider opacity-50">
                Priority
              </h3>
              <div className="flex items-center gap-2">
                <div
                  className={`h-4 w-4 border-2 border-black ${priorityConfig[issue.priority].color}`}
                />
                <p className="text-sm font-bold uppercase">
                  {priorityConfig[issue.priority].label}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase mb-2 tracking-wider opacity-50">
                Assignee
              </h3>
              <p className="text-sm font-bold uppercase">
                {issue.assignee?.name || "—"}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase mb-2 tracking-wider opacity-50">
                Created By
              </h3>
              <p className="text-sm font-bold uppercase">
                {issue.created_by.name}
              </p>
            </div>

            {issue.links.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase mb-2 tracking-wider opacity-50">
                  Links
                </h3>
                <ul className="space-y-2">
                  {issue.links.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-bold uppercase hover:text-[#ff6600] underline"
                      >
                        {link.label || "LINK"}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button
              variant="secondary"
              className="w-full shadow-brutal-sm"
              onClick={() => sendDialog({ type: "OPEN" })}
            >
              EDIT
            </Button>
          </div>
        </div>
      </div>

      <EditIssueDialog
        issue={issue}
        open={dialogState.matches("open")}
        onOpenChange={(open) => sendDialog({ type: open ? "OPEN" : "CLOSE" })}
      />
    </div>
  );
}
