import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { IssueDetail } from "../../schemas";
import { EditIssueDialog } from "./edit-issue-dialog";

const mockUsers = [
  { id: "user-1", name: "Test User", email: "test@example.com" },
  { id: "user-2", name: "Another User", email: "another@example.com" },
];

const mockIssue: IssueDetail = {
  id: "test-id",
  key: "SYN-1",
  title: "Test Issue",
  description: "Test description",
  status: "todo",
  priority: "p1",
  position: 1000,
  created_by_id: "user-1",
  assignee_id: null,
  created_by: { id: "user-1", name: "Test User" },
  assignee: null,
  comments: [],
  links: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const server = setupServer(
  http.get("http://localhost:8000/users", () => {
    return HttpResponse.json(mockUsers);
  }),
  http.patch("http://localhost:8000/issues/:key", () => {
    return HttpResponse.json({ ...mockIssue, title: "Updated Issue" });
  }),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderDialog(
  issue: IssueDetail = mockIssue,
  open = true,
  onOpenChange = vi.fn(),
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return {
    ...render(
      <QueryClientProvider client={queryClient}>
        <EditIssueDialog
          issue={issue}
          open={open}
          onOpenChange={onOpenChange}
        />
      </QueryClientProvider>,
    ),
    onOpenChange,
    queryClient,
  };
}

describe("EditIssueDialog", () => {
  it("renders dialog when open", () => {
    renderDialog();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("does not render dialog when closed", () => {
    renderDialog(mockIssue, false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders dialog title", () => {
    renderDialog();
    expect(screen.getByText(/edit issue/i)).toBeInTheDocument();
  });

  it("renders issue key in description", () => {
    renderDialog();
    expect(screen.getByText(/SYN-1/)).toBeInTheDocument();
  });

  it("pre-fills title from issue", () => {
    renderDialog();
    expect(screen.getByLabelText(/title/i)).toHaveValue("Test Issue");
  });

  it("renders priority select", () => {
    renderDialog();
    expect(
      screen.getByRole("button", { name: /priority/i }),
    ).toBeInTheDocument();
  });

  it("renders assignee select", () => {
    renderDialog();
    expect(
      screen.getByRole("button", { name: /assignee/i }),
    ).toBeInTheDocument();
  });

  it("renders cancel button", () => {
    renderDialog();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
  });

  it("renders save button", () => {
    renderDialog();
    expect(screen.getByRole("button", { name: /save/i })).toBeInTheDocument();
  });

  it("allows editing the title", async () => {
    const user = userEvent.setup();
    renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    await user.clear(titleInput);
    await user.type(titleInput, "Updated Title");

    expect(titleInput).toHaveValue("Updated Title");
  });

  it("shows error when submitting empty title", async () => {
    const user = userEvent.setup();
    renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    await user.clear(titleInput);

    const saveButton = screen.getByRole("button", { name: /save/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText(/title is required/i)).toBeInTheDocument();
    });
  });

  it("saves issue and closes dialog on success", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();

    const saveButton = screen.getByRole("button", { name: /save/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("shows loading state while saving", async () => {
    server.use(
      http.patch("http://localhost:8000/issues/:key", async () => {
        await new Promise((r) => setTimeout(r, 100));
        return HttpResponse.json(mockIssue);
      }),
    );

    const user = userEvent.setup();
    renderDialog();

    const saveButton = screen.getByRole("button", { name: /save/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /save/i })).toBeDisabled();
    });
  });

  it("pre-fills assignee when issue has one", () => {
    const issueWithAssignee: IssueDetail = {
      ...mockIssue,
      assignee: { id: "user-2", name: "Another User" },
    };
    renderDialog(issueWithAssignee);
    expect(
      screen.getByRole("button", { name: /assignee/i }),
    ).toBeInTheDocument();
  });
});
