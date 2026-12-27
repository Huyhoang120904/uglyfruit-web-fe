import { fetchClient } from "@/lib/fetch-client";
import {
  consolidationCandidatesSchema,
  planConsolidationResponseSchema,
  vietMapStatusSchema,
  type ConsolidationCandidates,
  type PlanConsolidationRequest,
  type PlanConsolidationResponse,
  type VietMapStatus,
} from "@/app/(consolidation)/_schemas";

export async function fetchVietMapStatus(
  signal?: AbortSignal,
): Promise<VietMapStatus> {
  const raw = await fetchClient.get<unknown>("/vietmap/status", {
    signal,
    cache: "no-store",
  });
  return vietMapStatusSchema.parse(raw);
}

export async function fetchConsolidationCandidates(
  signal?: AbortSignal,
): Promise<ConsolidationCandidates> {
  const raw = await fetchClient.get<unknown>("/consolidation/candidates", {
    signal,
    cache: "no-store",
  });
  return consolidationCandidatesSchema.parse(raw);
}

export async function planConsolidation(
  payload: PlanConsolidationRequest,
): Promise<PlanConsolidationResponse> {
  const raw = await fetchClient.post<unknown>("/consolidation/plan", payload, {
    timeoutMs: 30000,
  });
  return planConsolidationResponseSchema.parse(raw);
}
