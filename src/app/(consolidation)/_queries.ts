"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  fetchConsolidationCandidates,
  fetchVietMapStatus,
  planConsolidation,
} from "@/app/(consolidation)/_api";
import type { PlanConsolidationRequest } from "@/app/(consolidation)/_schemas";

export const consolidationKeys = {
  all: ["consolidation"] as const,
  status: () => [...consolidationKeys.all, "vietmap-status"] as const,
  candidates: () => [...consolidationKeys.all, "candidates"] as const,
};

export function useVietMapStatus() {
  return useQuery({
    queryKey: consolidationKeys.status(),
    queryFn: ({ signal }) => fetchVietMapStatus(signal),
    staleTime: 30 * 1000,
  });
}

export function useConsolidationCandidates() {
  return useQuery({
    queryKey: consolidationKeys.candidates(),
    queryFn: ({ signal }) => fetchConsolidationCandidates(signal),
    staleTime: 30 * 1000,
  });
}

export function usePlanConsolidation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: PlanConsolidationRequest) => planConsolidation(payload),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: consolidationKeys.status() });
      const blocked = result.trips.filter((t) => !t.can_confirm).length;
      if (blocked > 0) {
        toast.warning(
          `Đã lập ${result.summary.total_trips} chuyến (${blocked} chuyến cần xử lý cảnh báo)`,
          {
            description:
              "Có chuyến vượt trần xếp tầng hoặc ràng buộc an toàn — kiểm tra cảnh báo đỏ trước khi chốt.",
          },
        );
      } else {
        toast.success(`Đã tự động gom ${result.summary.total_trips} chuyến xe 2T`, {
          description: `Tổng ${result.summary.total_lots} lô · ${result.summary.consolidated_total_distance_km.toLocaleString("vi-VN")} km đường bộ.`,
        });
      }
    },
    onError: (error) => {
      toast.error("Không thể tự động gom chuyến", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra dữ liệu điểm lấy/xưởng đích hoặc kết nối backend.",
      });
    },
  });
}
