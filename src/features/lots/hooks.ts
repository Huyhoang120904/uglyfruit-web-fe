"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createLot,
  fetchLotDetail,
  fetchLots,
  signGradingCard,
} from "@/features/lots/api";
import { lotKeys, type LotListQueryParams } from "@/features/lots/query-keys";
import type {
  CreateLotPayload,
  SignGradingCardPayload,
} from "@/features/lots/types";

export function useLots(filters: LotListQueryParams = {}) {
  return useQuery({
    queryKey: lotKeys.list(filters),
    queryFn: ({ signal }) => fetchLots(filters, signal),
  });
}

export function useLotDetail(lotId: string | null) {
  return useQuery({
    queryKey: lotKeys.detail(lotId ?? ""),
    queryFn: ({ signal }) => fetchLotDetail(lotId ?? "", signal),
    enabled: Boolean(lotId),
  });
}

export function useCreateLot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateLotPayload) => createLot(payload),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: lotKeys.lists() });
      toast.success(
        result.isDemoFallback
          ? `Đã tạo lô mô phỏng ${result.data.lot_code}`
          : `Đã tạo lô ${result.data.lot_code}`,
        {
          description: result.isDemoFallback
            ? "Dữ liệu đang lưu tạm trên trình duyệt vì API chưa kết nối."
            : "Lô hàng đã được lưu vào hệ thống UglyFruit Supply.",
        },
      );
    },
    onError: (error) => {
      toast.error("Không thể tạo lô mới", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra lại thông tin và thử lại.",
      });
    },
  });
}

export function useSignGradingCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      lotId: string;
      revision: number;
      payload: SignGradingCardPayload;
    }) =>
      signGradingCard(variables.lotId, variables.revision, variables.payload),
    onSuccess: (result, variables) => {
      void queryClient.invalidateQueries({ queryKey: lotKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: lotKeys.detail(variables.lotId),
      });
      toast.success(
        result.isDemoFallback
          ? `Đã ký thử nghiệm phiếu r${variables.revision}`
          : `Đã ký xác nhận phiếu r${variables.revision}`,
        {
          description: result.data.card_sha256
            ? `Niêm phong SHA-256: ${result.data.card_sha256.slice(0, 12)}…`
            : "Trạng thái lô đã cập nhật sang Đã phân loại.",
        },
      );
    },
    onError: (error) => {
      toast.error("Ký phiếu phân loại thất bại", {
        description:
          error instanceof Error
            ? error.message
            : "Phiếu có thể đã được ký trước đó.",
      });
    },
  });
}
