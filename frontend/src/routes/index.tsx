import { createRoute } from "@tanstack/react-router";
import { Board } from "../components/board";
import { rootRoute } from "./__root";

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: BoardPage,
});

function BoardPage() {
  return <Board />;
}
