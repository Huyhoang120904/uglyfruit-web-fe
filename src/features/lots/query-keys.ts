import type { LotFilters } from "@/store/ops-ui-store";

export interface LotListQueryParams extends Partial<LotFilters> {
  page?: number;
  pageSize?: number;
}

export const lotKeys = {
  all: ["lots"] as const,
  lists: () => [...lotKeys.all, "list"] as const,
  list: (filters: LotListQueryParams = {}) =>
    [
      ...lotKeys.lists(),
      {
        status: filters.status ?? "all",
        cultivar: filters.cultivar ?? "all",
        search: (filters.search ?? "").trim(),
        page: filters.page ?? 1,
        pageSize: filters.pageSize ?? 25,
      },
    ] as const,
  details: () => [...lotKeys.all, "detail"] as const,
  detail: (id: string) => [...lotKeys.details(), id] as const,
};
