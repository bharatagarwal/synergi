import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import type { User } from "../schemas";
import { api } from "./client";

const USERS_KEY = ["users"] as const;

export function useUsers(
  options?: Omit<UseQueryOptions<User[]>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey: USERS_KEY,
    queryFn: () => api.get<User[]>("/users/"),
    ...options,
  });
}
