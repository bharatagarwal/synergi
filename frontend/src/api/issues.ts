import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  Issue,
  IssueCreate,
  IssueDetail,
  IssueUpdate,
  Status,
} from "../schemas";
import { api } from "./client";

const ISSUES_KEY = ["issues"] as const;
const issueKey = (key: string) => ["issues", key] as const;

interface ListIssuesParams {
  status?: Status;
  assignee_id?: string;
}

export function useIssues(
  params?: ListIssuesParams,
  options?: Omit<UseQueryOptions<Issue[]>, "queryKey" | "queryFn">,
) {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set("status", params.status);
  if (params?.assignee_id) searchParams.set("assignee_id", params.assignee_id);
  const query = searchParams.toString();

  return useQuery({
    queryKey: [...ISSUES_KEY, params],
    queryFn: () => api.get<Issue[]>(`/issues/${query ? `?${query}` : ""}`),
    ...options,
  });
}

export function useIssue(
  key: string,
  options?: Omit<UseQueryOptions<IssueDetail>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: issueKey(key),
    queryFn: () => api.get<IssueDetail>(`/issues/${key}`),
    ...options,
  });
}

export function useCreateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      data,
      createdById,
    }: { data: IssueCreate; createdById: string }) =>
      api.post<Issue>(`/issues/?created_by_id=${createdById}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ISSUES_KEY });
    },
  });
}

export function useUpdateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      key,
      data,
      actorId,
    }: { key: string; data: IssueUpdate; actorId: string }) =>
      api.patch<Issue>(`/issues/${key}?actor_id=${actorId}`, data),
    onSuccess: (_, { key }) => {
      queryClient.invalidateQueries({ queryKey: ISSUES_KEY });
      queryClient.invalidateQueries({ queryKey: issueKey(key) });
    },
  });
}

interface ReorderArgs {
  key: string;
  beforeKey: string | null;
  targetStatus?: Status;
  actorId: string;
}

export function useReorderIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ key, beforeKey, targetStatus, actorId }: ReorderArgs) =>
      api.post<Issue>(`/issues/${key}/reorder?actor_id=${actorId}`, {
        before_key: beforeKey,
        target_status: targetStatus,
      }),
    onSuccess: (_, { key }) => {
      queryClient.invalidateQueries({ queryKey: ISSUES_KEY });
      queryClient.invalidateQueries({ queryKey: issueKey(key) });
    },
  });
}
