import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Issue } from "../../schemas";
import { BoardProvider } from "./board-context";
import { Card } from "./card";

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

const mockIssue: Issue = {
  id: "test-id",
  key: "SYN-1",
  title: "Test Issue Title",
  description: "Test description",
  status: "todo",
  priority: "p1",
  position: 1000,
  created_by_id: "user-1",
  assignee_id: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

function renderCard(
  issue: Issue = mockIssue,
  draggedKey: string | null = null,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const context = {
    ...mockBoardContext,
    dragState: { draggedKey, dropTargetStatus: null, dropTargetKey: null },
  };

  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <BoardProvider value={context}>
          <Card issue={issue} />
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

describe("Card", () => {
  it("renders issue title", async () => {
    renderCard();
    expect(await screen.findByText("Test Issue Title")).toBeInTheDocument();
  });

  it("renders issue key", async () => {
    renderCard();
    expect(await screen.findByText("SYN-1")).toBeInTheDocument();
  });

  it("renders priority indicator for P0", async () => {
    renderCard({ ...mockIssue, priority: "p0" });
    const indicator = await screen.findByTitle("P0");
    expect(indicator).toHaveClass("bg-[#ef4444]");
  });

  it("renders priority indicator for P1", async () => {
    renderCard({ ...mockIssue, priority: "p1" });
    const indicator = await screen.findByTitle("P1");
    expect(indicator).toHaveClass("bg-[#f59e0b]");
  });

  it("renders priority indicator for P2", async () => {
    renderCard({ ...mockIssue, priority: "p2" });
    const indicator = await screen.findByTitle("P2");
    expect(indicator).toHaveClass("bg-[#71717a]");
  });

  it("has accessible label", async () => {
    renderCard();
    expect(
      await screen.findByRole("link", {
        name: /Test Issue Title, SYN-1, priority P1/i,
      }),
    ).toBeInTheDocument();
  });

  it("applies dragging styles when being dragged", async () => {
    renderCard(mockIssue, "SYN-1");
    const link = await screen.findByRole("link");
    expect(link).toHaveClass("opacity-50");
    expect(link).toHaveClass("rotate-2");
  });

  it("calls onDragStart when drag begins", async () => {
    renderCard();
    const link = await screen.findByRole("link");
    link.dispatchEvent(new Event("dragstart", { bubbles: true }));
    expect(mockBoardContext.onDragStart).toHaveBeenCalledWith("SYN-1");
  });

  it("calls onDragEnd when drag ends", async () => {
    renderCard();
    const link = await screen.findByRole("link");
    link.dispatchEvent(new Event("dragend", { bubbles: true }));
    expect(mockBoardContext.onDragEnd).toHaveBeenCalled();
  });

  it("calls onKeyboardMove with next status on ArrowRight", async () => {
    const user = userEvent.setup();
    renderCard({ ...mockIssue, status: "todo" });
    const link = await screen.findByRole("link");
    link.focus();
    await user.keyboard("{ArrowRight}");
    expect(mockBoardContext.onKeyboardMove).toHaveBeenCalledWith(
      "SYN-1",
      "in_progress",
    );
  });

  it("calls onKeyboardMove with previous status on ArrowLeft", async () => {
    const user = userEvent.setup();
    renderCard({ ...mockIssue, status: "in_progress" });
    const link = await screen.findByRole("link");
    link.focus();
    await user.keyboard("{ArrowLeft}");
    expect(mockBoardContext.onKeyboardMove).toHaveBeenCalledWith(
      "SYN-1",
      "todo",
    );
  });

  it("does not move left from todo", async () => {
    mockBoardContext.onKeyboardMove.mockClear();
    const user = userEvent.setup();
    renderCard({ ...mockIssue, status: "todo" });
    const link = await screen.findByRole("link");
    link.focus();
    await user.keyboard("{ArrowLeft}");
    expect(mockBoardContext.onKeyboardMove).not.toHaveBeenCalled();
  });

  it("does not move right from done", async () => {
    mockBoardContext.onKeyboardMove.mockClear();
    const user = userEvent.setup();
    renderCard({ ...mockIssue, status: "done" });
    const link = await screen.findByRole("link");
    link.focus();
    await user.keyboard("{ArrowRight}");
    expect(mockBoardContext.onKeyboardMove).not.toHaveBeenCalled();
  });
});
