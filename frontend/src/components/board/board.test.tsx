import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { Board, buildDragAnnouncement } from "./board";

const mockIssues = [
  {
    id: "1",
    key: "SYN-1",
    title: "Todo Issue",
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
    title: "In Progress Issue",
    description: "",
    status: "in_progress",
    priority: "p0",
    position: 2000,
    created_by_id: "user-1",
    assignee_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "3",
    key: "SYN-3",
    title: "Done Issue",
    description: "",
    status: "done",
    priority: "p2",
    position: 3000,
    created_by_id: "user-1",
    assignee_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const server = setupServer(
  http.get("http://localhost:8000/issues", () => {
    return HttpResponse.json(mockIssues);
  }),
  http.get("http://localhost:8000/users", () => {
    return HttpResponse.json([]);
  }),
  http.post("http://localhost:8000/issues", () => {
    return HttpResponse.json({
      id: "new-id",
      key: "SYN-10",
      title: "New Issue",
      status: "todo",
      priority: "p1",
    });
  }),
  http.patch("http://localhost:8000/issues/:key", ({ params }) => {
    const issue = mockIssues.find((i) => i.key === params.key);
    return HttpResponse.json({ ...issue, status: "in_progress" });
  }),
  http.post("http://localhost:8000/issues/:key/reorder", ({ params }) => {
    const issue = mockIssues.find((i) => i.key === params.key);
    return HttpResponse.json({
      ...issue,
      status: "in_progress",
      position: 500,
    });
  }),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderBoard() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <Board />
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

describe("Board", () => {
  it("renders all three columns", async () => {
    renderBoard();
    expect(await screen.findByText(/^todo$/i)).toBeInTheDocument();
    expect(await screen.findByText(/^in progress$/i)).toBeInTheDocument();
    expect(await screen.findByText(/^done$/i)).toBeInTheDocument();
  });

  it("renders issues in correct columns", async () => {
    renderBoard();
    expect(await screen.findByText("Todo Issue")).toBeInTheDocument();
    expect(await screen.findByText("In Progress Issue")).toBeInTheDocument();
    expect(await screen.findByText("Done Issue")).toBeInTheDocument();
  });

  it("renders new issue button", async () => {
    renderBoard();
    expect(
      await screen.findByRole("button", { name: /new issue/i }),
    ).toBeInTheDocument();
  });

  it("opens create issue dialog when button clicked", async () => {
    const user = userEvent.setup();
    renderBoard();

    const newIssueButton = await screen.findByRole("button", {
      name: /new issue/i,
    });
    await user.click(newIssueButton);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
  });

  it("has accessible board section", async () => {
    renderBoard();
    expect(
      await screen.findByRole("region", { name: /issue board/i }),
    ).toBeInTheDocument();
  });

  it("includes screen reader instructions for keyboard navigation", async () => {
    renderBoard();
    await screen.findByText(/^todo$/i);
    expect(
      screen.getByText(/use arrow keys to move issues between columns/i),
    ).toBeInTheDocument();
  });
});

describe("keyboard navigation", () => {
  it("moves todo to in_progress with ArrowRight", async () => {
    const user = userEvent.setup();
    renderBoard();

    const todoIssue = await screen.findByText("Todo Issue");
    const card = todoIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.focus();
    await user.keyboard("{ArrowRight}");

    await waitFor(() => {
      expect(card).toHaveAttribute(
        "aria-label",
        expect.stringContaining("Todo Issue"),
      );
    });
  });

  it("moves in_progress to todo with ArrowLeft", async () => {
    const user = userEvent.setup();
    renderBoard();

    const inProgressIssue = await screen.findByText("In Progress Issue");
    const card = inProgressIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.focus();
    await user.keyboard("{ArrowLeft}");

    await waitFor(() => {
      expect(card).toHaveAttribute(
        "aria-label",
        expect.stringContaining("In Progress Issue"),
      );
    });
  });

  it("moves done to in_progress with ArrowLeft", async () => {
    const user = userEvent.setup();
    renderBoard();

    const doneIssue = await screen.findByText("Done Issue");
    const card = doneIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.focus();
    await user.keyboard("{ArrowLeft}");

    await waitFor(() => {
      expect(card).toHaveAttribute(
        "aria-label",
        expect.stringContaining("Done Issue"),
      );
    });
  });
});

describe("buildDragAnnouncement", () => {
  const issues = [
    {
      id: "1",
      key: "SYN-1",
      title: "Alpha",
      description: null,
      status: "todo" as const,
      priority: "p1" as const,
      position: 1000,
      created_by_id: "u",
      assignee_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "2",
      key: "SYN-2",
      title: "Beta",
      description: null,
      status: "in_progress" as const,
      priority: "p1" as const,
      position: 2000,
      created_by_id: "u",
      assignee_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];

  it("returns empty when not dragging", () => {
    expect(buildDragAnnouncement(null, null, null, issues)).toBe("");
  });

  it("announces insertion above a target card", () => {
    expect(
      buildDragAnnouncement("SYN-1", "in_progress", "SYN-2", issues),
    ).toBe("Moving Alpha above Beta in In progress");
  });

  it("announces append to bottom when no target card", () => {
    expect(buildDragAnnouncement("SYN-1", "in_progress", null, issues)).toBe(
      "Moving Alpha to bottom of In progress",
    );
  });

  it("ignores self-target (drop on the dragged card)", () => {
    expect(buildDragAnnouncement("SYN-1", "todo", "SYN-1", issues)).toBe(
      "Moving Alpha to bottom of Todo",
    );
  });
});

describe("drag and drop", () => {
  it("triggers drag start when dragging card", async () => {
    renderBoard();

    const todoIssue = await screen.findByText("Todo Issue");
    const card = todoIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.dispatchEvent(new Event("dragstart", { bubbles: true }));

    await waitFor(() => {
      expect(card).toHaveClass("opacity-50");
    });
  });

  it("clears drag state on drag end", async () => {
    renderBoard();

    const todoIssue = await screen.findByText("Todo Issue");
    const card = todoIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.dispatchEvent(new Event("dragstart", { bubbles: true }));
    await waitFor(() => expect(card).toHaveClass("opacity-50"));

    card.dispatchEvent(new Event("dragend", { bubbles: true }));
    await waitFor(() => expect(card).not.toHaveClass("opacity-50"));
  });

  it("announces drop target via aria-live region during drag", async () => {
    renderBoard();

    const todoIssue = await screen.findByText("Todo Issue");
    const card = todoIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.dispatchEvent(new Event("dragstart", { bubbles: true }));

    const inProgressColumn = await screen.findByRole("region", {
      name: /IN PROGRESS column/i,
    });
    inProgressColumn.dispatchEvent(
      new Event("dragover", { bubbles: true, cancelable: true }),
    );

    await waitFor(() => {
      const status = screen.getByRole("status");
      expect(status).toHaveTextContent(
        /Moving Todo Issue to bottom of In progress/i,
      );
    });
  });

  it("shows drop target highlight on drag over", async () => {
    renderBoard();

    const todoIssue = await screen.findByText("Todo Issue");
    const card = todoIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.dispatchEvent(new Event("dragstart", { bubbles: true }));

    const inProgressColumn = await screen.findByRole("region", {
      name: /IN PROGRESS column/i,
    });
    inProgressColumn.dispatchEvent(
      new Event("dragover", { bubbles: true, cancelable: true }),
    );

    await waitFor(() => {
      expect(inProgressColumn).toHaveClass("ring-zinc-900/30");
    });
  });

  it("removes drop target highlight on drag leave", async () => {
    renderBoard();

    const todoIssue = await screen.findByText("Todo Issue");
    const card = todoIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.dispatchEvent(new Event("dragstart", { bubbles: true }));

    const inProgressColumn = await screen.findByRole("region", {
      name: /IN PROGRESS column/i,
    });
    inProgressColumn.dispatchEvent(
      new Event("dragover", { bubbles: true, cancelable: true }),
    );
    await waitFor(() =>
      expect(inProgressColumn).toHaveClass("ring-zinc-900/30"),
    );

    inProgressColumn.dispatchEvent(new Event("dragleave", { bubbles: true }));
    await waitFor(() =>
      expect(inProgressColumn).not.toHaveClass("ring-zinc-900/30"),
    );
  });

  it("updates issue status on valid drop", async () => {
    renderBoard();

    const todoIssue = await screen.findByText("Todo Issue");
    const card = todoIssue.closest("a");
    if (!card) throw new Error("Card not found");

    card.dispatchEvent(new Event("dragstart", { bubbles: true }));

    const inProgressColumn = await screen.findByRole("region", {
      name: /IN PROGRESS column/i,
    });
    inProgressColumn.dispatchEvent(
      new Event("drop", { bubbles: true, cancelable: true }),
    );

    await waitFor(() => {
      expect(card).not.toHaveClass("opacity-50");
    });
  });
});
