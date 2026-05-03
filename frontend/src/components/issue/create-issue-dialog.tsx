import { useMachine } from "@xstate/react";
import { useCreateIssue, useUsers } from "../../api";
import { issueFormMachine } from "../../machines";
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

interface CreateIssueDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateIssueDialog({
  open,
  onOpenChange,
}: CreateIssueDialogProps) {
  const [state, send] = useMachine(issueFormMachine, { input: {} });
  const { data: users = [] } = useUsers();
  const createIssue = useCreateIssue();

  const handleSubmit = () => {
    send({ type: "SUBMIT" });

    if (state.context.title.trim().length === 0) {
      return;
    }

    const creatorId = users[0]?.id;
    if (!creatorId) {
      send({ type: "SUBMIT_ERROR", errors: { title: "No users available" } });
      return;
    }

    createIssue.mutate(
      {
        data: {
          title: state.context.title,
          description: state.context.description || undefined,
          priority: state.context.priority,
          assignee_id: state.context.assigneeId || undefined,
        },
        createdById: creatorId,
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
            errors: { title: "Failed to create issue" },
          });
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Issue</DialogTitle>
          <DialogDescription>Create a new issue.</DialogDescription>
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
              className="text-xs font-bold uppercase tracking-wide"
            >
              Description
            </label>
            <textarea
              id="description"
              value={state.context.description}
              onChange={(e) =>
                send({ type: "SET_DESCRIPTION", value: e.target.value })
              }
              placeholder="Issue description (optional)"
              rows={3}
              className="w-full border-4 border-black px-4 py-3 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#ff6600] resize-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold uppercase tracking-wide">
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

          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold uppercase tracking-wide">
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
          <Button onClick={handleSubmit} disabled={createIssue.isPending}>
            {createIssue.isPending ? "..." : "CREATE"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
