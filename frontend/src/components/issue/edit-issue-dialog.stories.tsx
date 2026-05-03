import type { Meta, StoryObj } from "@storybook/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { IssueDetail, User } from "../../schemas";
import { EditIssueDialog } from "./edit-issue-dialog";

const mockUsers: User[] = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Aria Chen",
    email: "aria@synergi.dev",
    role: "FE",
    created_at: new Date().toISOString(),
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    name: "Marcus Lee",
    email: "marcus@synergi.dev",
    role: "TL",
    created_at: new Date().toISOString(),
  },
];

const baseIssue: IssueDetail = {
  id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  key: "SYN-247",
  title: "Drag-and-drop reorder doesn't persist across page refreshes",
  description:
    "Optimistic update path skips localStorage. Need to patch the boardMachine persist action.",
  status: "in_progress",
  priority: "p0",
  position: 1000,
  assignee_id: mockUsers[0].id,
  created_by_id: mockUsers[1].id,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  assignee: { id: mockUsers[0].id, name: mockUsers[0].name },
  created_by: { id: mockUsers[1].id, name: mockUsers[1].name },
  comments: [],
  links: [],
};

function makeClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
      mutations: { retry: false },
    },
  });
  client.setQueryData(["users"], mockUsers);
  return client;
}

const meta: Meta<typeof EditIssueDialog> = {
  title: "Issue/EditIssueDialog",
  component: EditIssueDialog,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  render: (args) => (
    <QueryClientProvider client={makeClient()}>
      <EditIssueDialog {...args} />
    </QueryClientProvider>
  ),
};

export default meta;
type Story = StoryObj<typeof EditIssueDialog>;

export const Open: Story = {
  args: {
    issue: baseIssue,
    open: true,
    onOpenChange: () => {},
  },
};

export const Unassigned: Story = {
  args: {
    issue: { ...baseIssue, assignee: null, assignee_id: null },
    open: true,
    onOpenChange: () => {},
  },
};

export const NormalPriority: Story = {
  args: {
    issue: {
      ...baseIssue,
      priority: "p2",
      title: "Update API documentation for new endpoints",
    },
    open: true,
    onOpenChange: () => {},
  },
};

export const Closed: Story = {
  args: {
    issue: baseIssue,
    open: false,
    onOpenChange: () => {},
  },
};
