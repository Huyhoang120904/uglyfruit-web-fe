import { fetchClient } from "@/lib/fetch-client";
import {
  lotDetailReadSchema,
  lotReadSchema,
  paginatedDemandsSchema,
  paginatedLotsSchema,
  type CreateLotPayload,
  type Cultivar,
  type LotDetailRead,
  type LotRead,
  type PaginatedDemands,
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

export const OPEN_DEMAND_PAGE_SIZE = 20;

export async function fetchOpenDemands(
  page: number,
  cultivar: Cultivar | "",
  signal?: AbortSignal,
): Promise<PaginatedDemands> {
  const raw = await fetchClient.get<unknown>("/demands", {
    query: {
      status: "open",
      cultivar: cultivar || undefined,
      page,
      page_size: OPEN_DEMAND_PAGE_SIZE,
    },
    signal,
    cache: "no-store",
  });
  return paginatedDemandsSchema.parse(raw);
}
