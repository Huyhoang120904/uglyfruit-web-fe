import { fetchClient } from "@/lib/fetch-client";
import {
  demandFactoryOptionsSchema,
  demandReadSchema,
  lotReadSchema,
  paginatedDemandsSchema,
  paginatedLotsSchema,
  type CreateDemandPayload,
  type Cultivar,
  type DemandFactoryOption,
  type DemandRead,
  type DemandStatus,
  type LotRead,
  type PaginatedDemands,
  type PaginatedLots,
  type UpdateDemandPayload,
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

export const DEMAND_PAGE_SIZE = 20;

export interface DemandFilters {
  status: DemandStatus | "";
  cultivar: Cultivar | "";
  page: number;
}

export async function fetchDemandFactoryOptions(
  signal?: AbortSignal,
): Promise<DemandFactoryOption[]> {
  const raw = await fetchClient.get<unknown>("/demands/factory-options", {
    signal,
    cache: "no-store",
  });
  return demandFactoryOptionsSchema.parse(raw);
}

export async function fetchFactoryDemands(
  { status, cultivar, page }: DemandFilters,
  signal?: AbortSignal,
): Promise<PaginatedDemands> {
  const raw = await fetchClient.get<unknown>("/demands", {
    query: {
      status: status || undefined,
      cultivar: cultivar || undefined,
      page,
      page_size: DEMAND_PAGE_SIZE,
    },
    signal,
    cache: "no-store",
  });
  return paginatedDemandsSchema.parse(raw);
}

export async function createDemand(
  payload: CreateDemandPayload,
): Promise<DemandRead> {
  const raw = await fetchClient.post<unknown>("/demands", payload);
  return demandReadSchema.parse(raw);
}

export async function updateDemand(
  demandId: string,
  payload: UpdateDemandPayload,
): Promise<DemandRead> {
  const raw = await fetchClient.patch<unknown>(
    `/demands/${encodeURIComponent(demandId)}`,
    payload,
  );
  return demandReadSchema.parse(raw);
}

export async function changeDemandStatus(
  demandId: string,
  action: "close" | "cancel",
): Promise<DemandRead> {
  const raw = await fetchClient.post<unknown>(
    `/demands/${encodeURIComponent(demandId)}/${action}`,
  );
  return demandReadSchema.parse(raw);
}
