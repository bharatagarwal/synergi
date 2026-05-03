import type { Meta, StoryObj } from "@storybook/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { User } from "../../schemas";
import { CreateIssueDialog } from "./create-issue-dialog";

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
  {
    id: "33333333-3333-3333-3333-333333333333",
    name: "Sara Kim",
    email: "sara@synergi.dev",
    role: "BE",
    created_at: new Date().toISOString(),
  },
];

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

const meta: Meta<typeof CreateIssueDialog> = {
  title: "Issue/CreateIssueDialog",
  component: CreateIssueDialog,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  render: (args) => (
    <QueryClientProvider client={makeClient()}>
      <CreateIssueDialog {...args} />
    </QueryClientProvider>
  ),
};

export default meta;
type Story = StoryObj<typeof CreateIssueDialog>;

export const Open: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
  },
};

export const Closed: Story = {
  args: {
    open: false,
    onOpenChange: () => {},
  },
};
