import { fetchClient } from "@/lib/fetch-client";
import {
  lotDetailReadSchema,
  lotReadSchema,
  paginatedLotsSchema,
  type CreateLotPayload,
  type LotDetailRead,
  type LotRead,
  type PaginatedLots,
} from "@/app/(portal)/grower/_schemas";

export async function fetchGrowerLots(
  search = "",
  signal?: AbortSignal,
): Promise<PaginatedLots> {
  const raw = await fetchClient.get<unknown>("/lots", {
    query: {
      search: search.trim() || undefined,
      page: 1,
      page_size: 50,
    },
    signal,
    cache: "no-store",
  });
  return paginatedLotsSchema.parse(raw);
}

export async function fetchGrowerLotDetail(
  lotId: string,
  signal?: AbortSignal,
): Promise<LotDetailRead> {
  const raw = await fetchClient.get<unknown>(
    `/lots/${encodeURIComponent(lotId)}`,
    { signal, cache: "no-store" },
  );
  return lotDetailReadSchema.parse(raw);
}

export async function createGrowerLot(
  payload: CreateLotPayload,
): Promise<LotRead> {
  const raw = await fetchClient.post<unknown>("/lots", payload);
  return lotReadSchema.parse(raw);
}
