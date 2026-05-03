import type { Meta, StoryObj } from "@storybook/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import type { ComponentProps } from "react";
import type { IssueDetail as IssueDetailType, User } from "../../schemas";
import { IssueDetail } from "./issue-detail";

const mockUsers: User[] = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Aria Chen",
    email: "aria@synergi.dev",
    role: "FE",
    created_at: new Date().toISOString(),
  },
];

const baseIssue: IssueDetailType = {
  id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  key: "SYN-247",
  title: "Drag-and-drop reorder doesn't persist across page refreshes",
  description:
    "Optimistic update path skips localStorage. Need to patch the boardMachine persist action so reordered cards remain in their new positions after a hard refresh.",
  status: "in_progress",
  priority: "p0",
  position: 1000,
  assignee_id: mockUsers[0].id,
  created_by_id: mockUsers[0].id,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  assignee: { id: mockUsers[0].id, name: mockUsers[0].name },
  created_by: { id: mockUsers[0].id, name: mockUsers[0].name },
  comments: [
    {
      id: "ccc11111-1111-1111-1111-111111111111",
      body: "Reproduced — looks like the optimistic update path doesn't sync to localStorage.",
      author: { id: mockUsers[0].id, name: mockUsers[0].name },
      created_at: new Date().toISOString(),
    },
  ],
  links: [
    {
      id: "lll11111-1111-1111-1111-111111111111",
      url: "https://github.com/synergi/synergi/pull/41",
      label: "PR #41",
    },
  ],
};

function renderWithIssue(issue: IssueDetailType) {
  return (props: ComponentProps<typeof IssueDetail>) => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
        mutations: { retry: false },
      },
    });
    client.setQueryData(["users"], mockUsers);
    client.setQueryData(["issues", props.issueKey], issue);

    const rootRoute = createRootRoute({
      component: () => (
        <QueryClientProvider client={client}>
          <IssueDetail {...props} />
        </QueryClientProvider>
      ),
    });
    const routeTree = rootRoute.addChildren([]);
    const memoryHistory = createMemoryHistory({ initialEntries: ["/"] });
    const router = createRouter({ routeTree, history: memoryHistory });
    return <RouterProvider router={router} />;
  };
}

const meta: Meta<typeof IssueDetail> = {
  title: "Issue/IssueDetail",
  component: IssueDetail,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof IssueDetail>;

export const Critical: Story = {
  args: { issueKey: "SYN-247" },
  render: renderWithIssue(baseIssue),
};

export const Unassigned: Story = {
  args: { issueKey: "SYN-248" },
  render: renderWithIssue({
    ...baseIssue,
    key: "SYN-248",
    title: "Update API documentation for /issues endpoint",
    priority: "p2",
    status: "todo",
    assignee: null,
    assignee_id: null,
    description: null,
    comments: [],
    links: [],
  }),
};

export const Done: Story = {
  args: { issueKey: "SYN-200" },
  render: renderWithIssue({
    ...baseIssue,
    key: "SYN-200",
    title: "Wire up XState devtools inspector",
    priority: "p1",
    status: "done",
    comments: [],
    links: [],
  }),
};
