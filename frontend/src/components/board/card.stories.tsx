import type { Meta, StoryObj } from "@storybook/react";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";
import { BoardProvider } from "./board-context";
import { Card } from "./card";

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

function createStoryRouter(CardComponent: () => ReactNode) {
  const rootRoute = createRootRoute({
    component: () => (
      <BoardProvider value={mockBoardContext}>
        <div className="w-72">
          <CardComponent />
        </div>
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

const meta: Meta<typeof Card> = {
  title: "Board/Card",
  component: Card,
  tags: ["autodocs"],
  render: (args: ComponentProps<typeof Card>) => {
    const router = createStoryRouter(() => <Card {...args} />);
    return <RouterProvider router={router} />;
  },
};

export default meta;
type Story = StoryObj<typeof Card>;

const baseIssue = {
  id: "uuid-1",
  key: "SYN-1",
  title: "Fix authentication flow",
  description: "Users are getting logged out unexpectedly",
  status: "todo" as const,
  priority: "p1" as const,
  position: 1000,
  created_by_id: "user-1",
  assignee_id: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const Default: Story = {
  args: {
    issue: baseIssue,
  },
};

export const Critical: Story = {
  args: {
    issue: {
      ...baseIssue,
      key: "SYN-2",
      title: "Production database connection failing",
      priority: "p0",
    },
  },
};

export const Normal: Story = {
  args: {
    issue: {
      ...baseIssue,
      key: "SYN-3",
      title: "Update documentation for API endpoints",
      priority: "p2",
    },
  },
};

export const LongTitle: Story = {
  args: {
    issue: {
      ...baseIssue,
      key: "SYN-4",
      title:
        "Implement comprehensive error handling across all API endpoints with proper logging and user feedback",
    },
  },
};

export const Dragging: Story = {
  args: {
    issue: baseIssue,
  },
  render: (args) => {
    const draggingContext = {
      ...mockBoardContext,
      dragState: {
        draggedKey: args.issue.key,
        dropTargetStatus: null,
        dropTargetKey: null,
      },
    };
    const rootRoute = createRootRoute({
      component: () => (
        <BoardProvider value={draggingContext}>
          <div className="w-72">
            <Card {...args} />
          </div>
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
    const router = createRouter({ routeTree, history: memoryHistory });
    return <RouterProvider router={router} />;
  },
};
