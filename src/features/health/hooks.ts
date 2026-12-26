"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchBackendHealth } from "@/features/health/api";

export const healthKeys = {
  all: ["health"] as const,
  ready: () => [...healthKeys.all, "ready"] as const,
};

export function useBackendHealth() {
  return useQuery({
    queryKey: healthKeys.ready(),
    queryFn: ({ signal }) => fetchBackendHealth(signal),
    staleTime: 30 * 1000,
    refetchInterval: 45 * 1000,
    retry: false,
  });
}
