import {
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Select,
  SelectItem,
  Textarea,
} from "@heroui/react";
import { useMachine } from "@xstate/react";
import { useCreateIssue, useUsers } from "../../api";
import { issueFormMachine } from "../../machines";
import type { Priority } from "../../schemas";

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
    <Modal isOpen={open} onOpenChange={onOpenChange} size="lg">
      <ModalContent className="surface-glass-strong">
        <ModalHeader className="flex flex-col gap-1 border-b border-zinc-200/70">
          <p className="key-mono uppercase tracking-[0.08em] text-zinc-500">
            Create
          </p>
          <h2 className="text-xl font-bold tracking-tight text-zinc-900">
            New issue
          </h2>
        </ModalHeader>

        <ModalBody className="gap-4 py-5">
          <Input
            label="Title"
            labelPlacement="outside"
            placeholder="What needs doing?"
            value={state.context.title}
            onValueChange={(value) => send({ type: "SET_TITLE", value })}
            errorMessage={state.context.errors.title}
            isInvalid={!!state.context.errors.title}
            variant="bordered"
            radius="md"
          />

          <Textarea
            label="Description"
            labelPlacement="outside"
            placeholder="Add context, repro steps, links (optional)"
            value={state.context.description}
            onValueChange={(value) => send({ type: "SET_DESCRIPTION", value })}
            minRows={3}
            variant="bordered"
            radius="md"
          />

          <Select
            label="Priority"
            labelPlacement="outside"
            selectedKeys={new Set([state.context.priority])}
            onSelectionChange={(keys) => {
              const value = Array.from(keys)[0];
              if (typeof value === "string") {
                send({ type: "SET_PRIORITY", value: value as Priority });
              }
            }}
            variant="bordered"
            radius="md"
            disallowEmptySelection
          >
            <SelectItem key="p0">P0 — Critical</SelectItem>
            <SelectItem key="p1">P1 — High</SelectItem>
            <SelectItem key="p2">P2 — Normal</SelectItem>
          </Select>

          <Select
            label="Assignee"
            labelPlacement="outside"
            placeholder="Unassigned"
            selectedKeys={
              state.context.assigneeId
                ? new Set([state.context.assigneeId])
                : new Set<string>()
            }
            onSelectionChange={(keys) => {
              const value = Array.from(keys)[0];
              send({
                type: "SET_ASSIGNEE",
                value: typeof value === "string" ? value : null,
              });
            }}
            variant="bordered"
            radius="md"
          >
            {users.map((user) => (
              <SelectItem key={user.id}>{user.name}</SelectItem>
            ))}
          </Select>
        </ModalBody>

        <ModalFooter className="border-t border-zinc-200/70">
          <Button
            variant="light"
            onPress={() => onOpenChange(false)}
            radius="md"
          >
            Cancel
          </Button>
          <Button
            onPress={handleSubmit}
            isDisabled={createIssue.isPending}
            isLoading={createIssue.isPending}
            className="bg-accent-vivid text-white shadow-vivid-button"
            radius="md"
          >
            Create issue
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
