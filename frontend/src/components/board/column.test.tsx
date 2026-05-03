import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Issue, Status } from "../../schemas";
import { BoardProvider } from "./board-context";
import { Column } from "./column";

const mockBoardContext = {
  dragState: {
    draggedKey: null,
    dropTargetStatus: null,
    dropTargetKey: null,
  },
  onDragStart: vi.fn(),
  onDragEnd: vi.fn(),
  onDragOver: vi.fn(),
  onDragOverCard: vi.fn(),
  onDragLeave: vi.fn(),
  onDrop: vi.fn(),
  onKeyboardMove: vi.fn(),
};

const mockIssues: Issue[] = [
  {
    id: "1",
    key: "SYN-1",
    title: "First Issue",
    description: "",
    status: "todo",
    priority: "p1",
    position: 1000,
    created_by_id: "user-1",
    assignee_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "2",
    key: "SYN-2",
    title: "Second Issue",
    description: "",
    status: "todo",
    priority: "p0",
    position: 2000,
    created_by_id: "user-1",
    assignee_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

function renderColumn(
  status: Status = "todo",
  issues: Issue[] = mockIssues,
  dropTargetStatus: Status | null = null,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const context = {
    ...mockBoardContext,
    dragState: { draggedKey: null, dropTargetStatus, dropTargetKey: null },
  };

  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <BoardProvider value={context}>
          <Column status={status} issues={issues} />
        </BoardProvider>
      </QueryClientProvider>
    ),
  });

  const issueRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/issues/$key",
    component: () => <div>Issue Detail</div>,
  });

  const routeTree = rootRoute.addChildren([issueRoute]);
  const memoryHistory = createMemoryHistory({ initialEntries: ["/"] });
  const router = createRouter({ routeTree, history: memoryHistory });

  return render(<RouterProvider router={router} />);
}

describe("Column", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders TODO column header", async () => {
    renderColumn("todo");
    expect(await screen.findByText(/^todo$/i)).toBeInTheDocument();
  });

  it("renders IN PROGRESS column header", async () => {
    renderColumn("in_progress", []);
    expect(await screen.findByText(/^in progress$/i)).toBeInTheDocument();
  });

  it("renders DONE column header", async () => {
    renderColumn("done", []);
    expect(await screen.findByText(/^done$/i)).toBeInTheDocument();
  });

  it("renders issue count", async () => {
    renderColumn("todo", mockIssues);
    expect(await screen.findByText("2")).toBeInTheDocument();
  });

  it("renders zero count for empty column", async () => {
    renderColumn("todo", []);
    expect(await screen.findByText("0")).toBeInTheDocument();
  });

  it("renders all issues", async () => {
    renderColumn("todo", mockIssues);
    expect(await screen.findByText("First Issue")).toBeInTheDocument();
    expect(await screen.findByText("Second Issue")).toBeInTheDocument();
  });

  it("has accessible label", async () => {
    renderColumn("todo", mockIssues);
    expect(
      await screen.findByRole("region", { name: /TODO column/i }),
    ).toBeInTheDocument();
  });

  it("applies drop target styles when being hovered during drag", async () => {
    renderColumn("todo", [], "todo");
    const section = await screen.findByRole("region");
    expect(section).toHaveClass("ring-zinc-900/30");
  });

  it("calls onDragOver when dragging over", async () => {
    renderColumn("todo");
    const section = await screen.findByRole("region");
    section.dispatchEvent(
      new Event("dragover", { bubbles: true, cancelable: true }),
    );
    expect(mockBoardContext.onDragOver).toHaveBeenCalledWith("todo");
  });

  it("calls onDragLeave when leaving", async () => {
    renderColumn("todo");
    const section = await screen.findByRole("region");
    section.dispatchEvent(new Event("dragleave", { bubbles: true }));
    expect(mockBoardContext.onDragLeave).toHaveBeenCalled();
  });

  it("calls onDrop when dropping", async () => {
    renderColumn("in_progress");
    const section = await screen.findByRole("region");
    section.dispatchEvent(
      new Event("drop", { bubbles: true, cancelable: true }),
    );
    expect(mockBoardContext.onDrop).toHaveBeenCalledWith("in_progress");
  });

  it("renders issues list with accessible label", async () => {
    renderColumn("todo", mockIssues);
    expect(
      await screen.findByRole("list", { name: /TODO issues/i }),
    ).toBeInTheDocument();
  });
});
