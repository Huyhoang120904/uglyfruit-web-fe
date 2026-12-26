"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchLandingSnapshot } from "@/app/_api";
import { landingKeys } from "@/app/_schemas";

export { landingKeys };

export function useLandingSnapshot() {
  return useQuery({
    queryKey: landingKeys.snapshot(),
    queryFn: fetchLandingSnapshot,
    staleTime: 60 * 1000,
  });
}
