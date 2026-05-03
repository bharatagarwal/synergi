import { createRoute, useParams } from "@tanstack/react-router";
import { IssueDetail } from "../../components/issue";
import { rootRoute } from "../__root";

export const issueDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/issues/$key",
  component: IssueDetailPage,
});

function IssueDetailPage() {
  const { key } = useParams({ from: "/issues/$key" });
  return <IssueDetail issueKey={key} />;
}
