import { useMachine } from "@xstate/react";
import { useMemo } from "react";
import { useUpdateIssue, useUsers } from "../../api";
import { issueFormMachine } from "../../machines";
import type { IssueDetail } from "../../schemas";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

interface EditIssueDialogProps {
  issue: IssueDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditIssueDialog({
  issue,
  open,
  onOpenChange,
}: EditIssueDialogProps) {
  const machineInput = useMemo(
    () => ({
      title: issue.title,
      description: issue.description || "",
      priority: issue.priority,
      assigneeId: issue.assignee?.id || null,
    }),
    [issue],
  );
  const [state, send] = useMachine(issueFormMachine, { input: machineInput });
  const { data: users = [] } = useUsers();
  const updateIssue = useUpdateIssue();

  const handleSubmit = () => {
    send({ type: "SUBMIT" });

    if (state.context.title.trim().length === 0) {
      return;
    }

    updateIssue.mutate(
      {
        key: issue.key,
        data: {
          title: state.context.title,
          description: state.context.description || undefined,
          priority: state.context.priority,
          assignee_id: state.context.assigneeId || undefined,
        },
        actorId: issue.created_by.id,
      },
      {
        onSuccess: () => {
          send({ type: "SUBMIT_SUCCESS" });
          onOpenChange(false);
          send({ type: "RESET" });
        },
        onError: () => {
          send({
            type: "SUBMIT_ERROR",
            errors: { title: "Failed to update issue" },
          });
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Issue</DialogTitle>
          <DialogDescription>Update issue {issue.key}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Input
            label="Title"
            value={state.context.title}
            onChange={(e) => send({ type: "SET_TITLE", value: e.target.value })}
            error={state.context.errors.title}
            placeholder="Issue title"
          />

          <div className="flex flex-col gap-2">
            <label
              htmlFor="description"
              className="text-sm font-bold uppercase tracking-wider"
            >
              Description
            </label>
            <textarea
              id="description"
              value={state.context.description}
              onChange={(e) =>
                send({ type: "SET_DESCRIPTION", value: e.target.value })
              }
              placeholder="Issue description"
              rows={4}
              className="w-full border-4 border-black px-4 py-3 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#ff6600] resize-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold uppercase tracking-wider">
              Priority
            </span>
            <Select
              value={state.context.priority}
              onValueChange={(value) =>
                send({
                  type: "SET_PRIORITY",
                  value: value as "p0" | "p1" | "p2",
                })
              }
            >
              <SelectTrigger aria-label="Priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="p0">P0 - CRITICAL</SelectItem>
                <SelectItem value="p1">P1 - HIGH</SelectItem>
                <SelectItem value="p2">P2 - NORMAL</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold uppercase tracking-wider">
              Assignee
            </span>
            <Select
              value={state.context.assigneeId || "unassigned"}
              onValueChange={(value) =>
                send({
                  type: "SET_ASSIGNEE",
                  value: value === "unassigned" ? null : value,
                })
              }
            >
              <SelectTrigger aria-label="Assignee">
                <SelectValue placeholder="Select assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">UNASSIGNED</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">CANCEL</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={updateIssue.isPending}>
            {updateIssue.isPending ? "..." : "SAVE"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
