import type { Meta, StoryObj } from "@storybook/react";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";
import type { Status } from "../../schemas";
import { BoardProvider } from "./board-context";
import { Column } from "./column";

const mockBoardContext = {
  dragState: {
    draggedKey: null,
    dropTargetStatus: null,
    dropTargetKey: null,
  },
  onDragStart: () => {},
  onDragEnd: () => {},
  onDragOver: () => {},
  onDragOverCard: () => {},
  onDragLeave: () => {},
  onDrop: () => {},
  onKeyboardMove: () => {},
};

function createStoryRouter(
  ColumnComponent: () => ReactNode,
  dropTargetStatus: Status | null = null,
) {
  const contextValue = {
    ...mockBoardContext,
    dragState: { draggedKey: null, dropTargetStatus, dropTargetKey: null },
  };
  const rootRoute = createRootRoute({
    component: () => (
      <BoardProvider value={contextValue}>
        <ColumnComponent />
      </BoardProvider>
    ),
  });
  const issueRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/issues/$key",
    component: () => null,
  });
  const routeTree = rootRoute.addChildren([issueRoute]);
  const memoryHistory = createMemoryHistory({ initialEntries: ["/"] });
  return createRouter({ routeTree, history: memoryHistory });
}

const meta: Meta<typeof Column> = {
  title: "Board/Column",
  component: Column,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
  render: (args: ComponentProps<typeof Column>) => {
    const router = createStoryRouter(() => <Column {...args} />);
    return <RouterProvider router={router} />;
  },
};

export default meta;
type Story = StoryObj<typeof Column>;

const mockIssues = [
  {
    id: "uuid-1",
    key: "SYN-1",
    title: "Fix authentication flow",
    description: "",
    status: "todo" as const,
    priority: "p1" as const,
    position: 1000,
    created_by_id: "user-1",
    assignee_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "uuid-2",
    key: "SYN-2",
    title: "Database connection issues",
    description: "",
    status: "todo" as const,
    priority: "p0" as const,
    position: 2000,
    created_by_id: "user-1",
    assignee_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "uuid-3",
    key: "SYN-3",
    title: "Update API documentation",
    description: "",
    status: "todo" as const,
    priority: "p2" as const,
    position: 3000,
    created_by_id: "user-1",
    assignee_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const Todo: Story = {
  args: {
    status: "todo",
    issues: mockIssues,
  },
};

export const InProgress: Story = {
  args: {
    status: "in_progress",
    issues: mockIssues
      .slice(0, 2)
      .map((i) => ({ ...i, status: "in_progress" as const })),
  },
};

export const Done: Story = {
  args: {
    status: "done",
    issues: mockIssues
      .slice(0, 1)
      .map((i) => ({ ...i, status: "done" as const })),
  },
};

export const Empty: Story = {
  args: {
    status: "todo",
    issues: [],
  },
};

export const DropTarget: Story = {
  args: {
    status: "in_progress",
    issues: [],
  },
  render: (args) => {
    const router = createStoryRouter(() => <Column {...args} />, "in_progress");
    return <RouterProvider router={router} />;
  },
};
