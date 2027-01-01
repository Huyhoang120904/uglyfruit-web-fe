"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  cancelGrowerLot,
  createGrowerDraftCard,
  createGrowerLot,
  fetchAllGrowerLots,
  fetchGrowerLotDetail,
  fetchGrowerLots,
  fetchOpenDemands,
  updateGrowerLot,
  type GrowerLotFilters,
} from "@/app/(portal)/grower/_api";
import type {
  CreateLotPayload,
  Cultivar,
  GrowerDraftCardPayload,
  UpdateLotPayload,
} from "@/app/(portal)/grower/_schemas";
import { invalidateOfferFlow } from "@/components/offers/offer-queries";
import { describeApiError, isStaleResourceError } from "@/lib/api-error";

export const growerKeys = {
  all: ["lots"] as const,
  list: (filters: GrowerLotFilters) =>
    [...growerKeys.all, "grower", filters] as const,
  everything: () => [...growerKeys.all, "grower", "everything"] as const,
  detail: (id: string) => [...growerKeys.all, "detail", id] as const,
};

export function useGrowerLots(filters: GrowerLotFilters) {
  return useQuery({
    queryKey: growerKeys.list(filters),
    queryFn: ({ signal }) => fetchGrowerLots(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useAllGrowerLots() {
  return useQuery({
    queryKey: growerKeys.everything(),
    queryFn: ({ signal }) => fetchAllGrowerLots(signal),
  });
}

export function useGrowerLotDetail(lotId: string | null) {
  return useQuery({
    queryKey: growerKeys.detail(lotId ?? ""),
    queryFn: ({ signal }) => fetchGrowerLotDetail(lotId ?? "", signal),
    enabled: Boolean(lotId),
  });
}

export function useCreateGrowerLot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateLotPayload) => createGrowerLot(payload),
    onSuccess: (created) => {
      void invalidateOfferFlow(queryClient);
      toast.success(`Đã tạo lô ${created.lot_code}`, {
        description: "Lô đã được ghi nhận và chuyển sang danh sách chờ kiểm định.",
      });
    },
    onError: (error) => {
      toast.error("Không thể tạo lô mới", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra quyền tài khoản và dữ liệu nhập.",
      });
    },
  });
}

function useLotChange<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  successTitle: string,
  errorTitle: string,
) {
  const queryClient = useQueryClient();
  // Sửa hoặc huỷ lô cũng đổi đề nghị và lô phù hợp.
  const refresh = () => invalidateOfferFlow(queryClient);

  return useMutation({
    mutationFn,
    onSuccess: () => {
      void refresh();
      toast.success(successTitle);
    },
    onError: (error) => {
      toast.error(errorTitle, { description: describeApiError(error) });
      if (isStaleResourceError(error)) void refresh();
    },
  });
}

export function useUpdateGrowerLot() {
  return useLotChange(
    (variables: { lotId: string; payload: UpdateLotPayload }) =>
      updateGrowerLot(variables.lotId, variables.payload),
    "Đã lưu thay đổi của lô",
    "Không thể sửa lô",
  );
}

export function useCancelGrowerLot() {
  return useLotChange(cancelGrowerLot, "Đã huỷ lô", "Không thể huỷ lô");
}

export function useCreateGrowerDraftCard() {
  return useLotChange(
    (variables: { lotId: string; payload: GrowerDraftCardPayload }) =>
      createGrowerDraftCard(variables.lotId, variables.payload),
    "Đã gửi phiếu nháp cho KCS",
    "Không thể gửi phiếu nháp",
  );
}

// Chung tiền tố "demands" với cổng nhà máy để thao tác bên đó làm mới cả danh sách này.
export function useOpenDemands(page: number, cultivar: Cultivar | "") {
  return useQuery({
    queryKey: ["demands", "open", { page, cultivar }] as const,
    queryFn: ({ signal }) => fetchOpenDemands(page, cultivar, signal),
  });
}
