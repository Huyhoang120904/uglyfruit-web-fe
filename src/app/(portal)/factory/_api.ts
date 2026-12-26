import { fetchClient } from "@/lib/fetch-client";
import {
  lotReadSchema,
  paginatedLotsSchema,
  type LotRead,
  type PaginatedLots,
} from "@/app/(portal)/factory/_schemas";

export async function fetchFactoryLots(
  signal?: AbortSignal,
): Promise<PaginatedLots> {
  const raw = await fetchClient.get<unknown>("/lots", {
    query: { page: 1, page_size: 50 },
    signal,
    cache: "no-store",
  });
  return paginatedLotsSchema.parse(raw);
}

export async function reserveLotWeight(
  lotId: string,
  weightKg: number,
): Promise<LotRead> {
  const raw = await fetchClient.post<unknown>(
    `/lots/${encodeURIComponent(lotId)}/reserve`,
    { weight_kg: weightKg },
  );
  return lotReadSchema.parse(raw);
}
