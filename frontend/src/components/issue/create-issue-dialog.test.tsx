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
import { CreateIssueDialog } from "./create-issue-dialog";

const mockUsers = [
  { id: "user-1", name: "Test User", email: "test@example.com" },
  { id: "user-2", name: "Another User", email: "another@example.com" },
];

const server = setupServer(
  http.get("http://localhost:8000/users", () => {
    return HttpResponse.json(mockUsers);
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
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderDialog(open = true, onOpenChange = vi.fn()) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return {
    ...render(
      <QueryClientProvider client={queryClient}>
        <CreateIssueDialog open={open} onOpenChange={onOpenChange} />
      </QueryClientProvider>,
    ),
    onOpenChange,
    queryClient,
  };
}

describe("CreateIssueDialog", () => {
  it("renders dialog when open", () => {
    renderDialog(true);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("does not render dialog when closed", () => {
    renderDialog(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders dialog title", () => {
    renderDialog();
    expect(screen.getByText(/new issue/i)).toBeInTheDocument();
  });

  it("renders title input", () => {
    renderDialog();
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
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

  it("renders create button", () => {
    renderDialog();
    expect(screen.getByRole("button", { name: /create/i })).toBeInTheDocument();
  });

  it("shows error when submitting empty title", async () => {
    const user = userEvent.setup();
    renderDialog();

    const createButton = screen.getByRole("button", { name: /create/i });
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText(/title is required/i)).toBeInTheDocument();
    });
  });

  it("allows entering a title", async () => {
    const user = userEvent.setup();
    renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    await user.type(titleInput, "My New Issue");

    expect(titleInput).toHaveValue("My New Issue");
  });

  it("calls onOpenChange when cancel is clicked", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();

    const cancelButton = screen.getByRole("button", { name: /cancel/i });
    await user.click(cancelButton);

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("creates issue and closes dialog on success", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    await user.type(titleInput, "My New Issue");

    const createButton = screen.getByRole("button", { name: /create/i });
    await user.click(createButton);

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("shows loading state while creating", async () => {
    server.use(
      http.post("http://localhost:8000/issues", async () => {
        await new Promise((r) => setTimeout(r, 100));
        return HttpResponse.json({ id: "new-id", key: "SYN-10" });
      }),
    );

    const user = userEvent.setup();
    renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    await user.type(titleInput, "My New Issue");

    const createButton = screen.getByRole("button", { name: /create/i });
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /create/i })).toBeDisabled();
    });
  });
});
