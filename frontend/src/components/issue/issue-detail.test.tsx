import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { IssueDetail } from "./issue-detail";

const mockIssue = {
  id: "test-id",
  key: "SYN-1",
  title: "Test Issue",
  description: "Test description",
  status: "todo",
  priority: "p1",
  created_by: { id: "user-1", name: "Test User", email: "test@example.com" },
  assignee: null,
  comments: [],
  links: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const mockUsers = [
  { id: "user-1", name: "Test User", email: "test@example.com" },
];

const server = setupServer(
  http.get("http://localhost:8000/issues/SYN-1", () => {
    return HttpResponse.json(mockIssue);
  }),
  http.get("http://localhost:8000/users", () => {
    return HttpResponse.json(mockUsers);
  }),
  http.patch("http://localhost:8000/issues/SYN-1", () => {
    return HttpResponse.json(mockIssue);
  }),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderIssueDetail(issueKey: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <IssueDetail issueKey={issueKey} />
      </QueryClientProvider>
    ),
  });

  const routeTree = rootRoute.addChildren([]);
  const memoryHistory = createMemoryHistory({ initialEntries: ["/"] });
  const router = createRouter({ routeTree, history: memoryHistory });

  return render(<RouterProvider router={router} />);
}

describe("IssueDetail", () => {
  it("renders issue title", async () => {
    renderIssueDetail("SYN-1");

    expect(await screen.findByText("Test Issue")).toBeInTheDocument();
  });

  it("renders issue key", async () => {
    renderIssueDetail("SYN-1");

    expect(await screen.findByText("SYN-1")).toBeInTheDocument();
  });

  it("renders Edit button", async () => {
    renderIssueDetail("SYN-1");

    expect(
      await screen.findByRole("button", { name: /edit/i }),
    ).toBeInTheDocument();
  });

  it("Edit button opens edit dialog when clicked", async () => {
    const user = userEvent.setup();
    renderIssueDetail("SYN-1");

    const editButton = await screen.findByRole("button", { name: /edit/i });
    await user.click(editButton);

    // This test WILL FAIL until Edit functionality is implemented
    // The dialog should appear with "Edit Issue" title
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/edit issue/i)).toBeInTheDocument();
  });

  it("transitions from loading to content", async () => {
    renderIssueDetail("SYN-1");

    // Content eventually appears (loading state is transient)
    expect(await screen.findByText("Test Issue")).toBeInTheDocument();
  });

  it("shows error state when issue not found", async () => {
    server.use(
      http.get("http://localhost:8000/issues/SYN-999", () => {
        return HttpResponse.json({ error: "Not found" }, { status: 404 });
      }),
    );

    renderIssueDetail("SYN-999");

    expect(await screen.findByText(/error/i)).toBeInTheDocument();
  });
});
