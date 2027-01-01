import { fetchClient } from "@/lib/fetch-client";
import {
  lotDetailReadSchema,
  lotReadSchema,
  paginatedDemandsSchema,
  paginatedLotsSchema,
  type CreateLotPayload,
  type Cultivar,
  type GrowerDraftCardPayload,
  type LotDetailRead,
  type LotRead,
  type LotStatus,
  type PaginatedDemands,
  type PaginatedLots,
  type UpdateLotPayload,
} from "@/app/(portal)/grower/_schemas";

export interface GrowerLotFilters {
  search: string;
  status: LotStatus | "";
  page: number;
}

export const GROWER_LOT_PAGE_SIZE = 20;

export async function fetchGrowerLots(
  { search, status, page }: GrowerLotFilters,
  signal?: AbortSignal,
  pageSize = GROWER_LOT_PAGE_SIZE,
): Promise<PaginatedLots> {
  const raw = await fetchClient.get<unknown>("/lots", {
    query: {
      search: search.trim() || undefined,
      status: status || undefined,
      page,
      page_size: pageSize,
    },
    signal,
    cache: "no-store",
  });
  return paginatedLotsSchema.parse(raw);
}

/** Toàn bộ lô của đơn vị, để các chỉ số tổng không bị cắt ở trang đầu. */
export async function fetchAllGrowerLots(
  signal?: AbortSignal,
): Promise<LotRead[]> {
  const lots: LotRead[] = [];
  for (let page = 1; ; page += 1) {
    const batch = await fetchGrowerLots(
      { search: "", status: "", page },
      signal,
      100,
    );
    lots.push(...batch.items);
    if (batch.items.length === 0 || lots.length >= batch.total) return lots;
  }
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

export async function updateGrowerLot(
  lotId: string,
  payload: UpdateLotPayload,
): Promise<LotDetailRead> {
  const raw = await fetchClient.patch<unknown>(
    `/lots/${encodeURIComponent(lotId)}`,
    payload,
  );
  return lotDetailReadSchema.parse(raw);
}

export async function cancelGrowerLot(lotId: string): Promise<LotDetailRead> {
  const raw = await fetchClient.post<unknown>(
    `/lots/${encodeURIComponent(lotId)}/cancel`,
  );
  return lotDetailReadSchema.parse(raw);
}

export async function createGrowerDraftCard(
  lotId: string,
  payload: GrowerDraftCardPayload,
): Promise<void> {
  await fetchClient.post<unknown>(
    `/lots/${encodeURIComponent(lotId)}/grading-cards`,
    payload,
  );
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
