"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  changeDemandStatus,
  createDemand,
  fetchDemandFactoryOptions,
  fetchFactoryDemands,
  fetchFactoryLots,
  updateDemand,
  type DemandFilters,
} from "@/app/(portal)/factory/_api";
import type {
  CreateDemandPayload,
  UpdateDemandPayload,
} from "@/app/(portal)/factory/_schemas";
import { invalidateOfferFlow } from "@/components/offers/offer-queries";
import { describeApiError, isStaleResourceError } from "@/lib/api-error";

export const factoryKeys = {
  all: ["lots"] as const,
  list: () => [...factoryKeys.all, "factory"] as const,
};

export function useFactoryLots() {
  return useQuery({
    queryKey: factoryKeys.list(),
    queryFn: ({ signal }) => fetchFactoryLots(signal),
  });
}

export const demandKeys = {
  all: ["demands"] as const,
  factory: (filters: DemandFilters) =>
    [...demandKeys.all, "factory", filters] as const,
  factoryOptions: () => ["demand-factory-options"] as const,
};

export function useFactoryDemands(filters: DemandFilters) {
  return useQuery({
    queryKey: demandKeys.factory(filters),
    queryFn: ({ signal }) => fetchFactoryDemands(filters, signal),
  });
}

/** Các xưởng đang hoạt động mà tài khoản được đăng nhu cầu; admin thấy tất cả. */
export function useDemandFactoryOptions(enabled: boolean) {
  return useQuery({
    queryKey: demandKeys.factoryOptions(),
    queryFn: ({ signal }) => fetchDemandFactoryOptions(signal),
    staleTime: 30 * 1000,
    enabled,
  });
}

function handleDemandError(
  queryClient: QueryClient,
  title: string,
  error: unknown,
) {
  toast.error(title, { description: describeApiError(error) });
  if (isStaleResourceError(error)) {
    void invalidateOfferFlow(queryClient);
  }
}

export function useCreateDemand() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateDemandPayload) => createDemand(payload),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: demandKeys.all });
      toast.success(`Đã đăng nhu cầu ${created.demand_code}`);
    },
    onError: (error) =>
      handleDemandError(queryClient, "Không thể đăng nhu cầu", error),
  });
}

export function useUpdateDemand() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      demandId: string;
      payload: UpdateDemandPayload;
    }) => updateDemand(variables.demandId, variables.payload),
    onSuccess: (updated) => {
      // Sửa điều kiện nhu cầu có thể huỷ đề nghị đang chờ.
      void invalidateOfferFlow(queryClient);
      toast.success(`Đã cập nhật nhu cầu ${updated.demand_code}`);
    },
    onError: (error) =>
      handleDemandError(queryClient, "Không thể cập nhật nhu cầu", error),
  });
}

export function useChangeDemandStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: { demandId: string; action: "close" | "cancel" }) =>
      changeDemandStatus(variables.demandId, variables.action),
    onSuccess: (updated) => {
      void invalidateOfferFlow(queryClient);
      toast.success(
        updated.status === "cancelled"
          ? `Đã huỷ nhu cầu ${updated.demand_code}`
          : `Đã đóng nhu cầu ${updated.demand_code}`,
      );
    },
    onError: (error) =>
      handleDemandError(queryClient, "Không thể đổi trạng thái nhu cầu", error),
  });
}
