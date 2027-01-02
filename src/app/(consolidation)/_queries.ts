"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  fetchConsolidationCandidates,
  fetchVietMapStatus,
  planConsolidation,
} from "@/app/(consolidation)/_api";
import type { PlanConsolidationRequest } from "@/app/(consolidation)/_schemas";
import { describeApiError } from "@/lib/api-error";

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

export function useConsolidationCandidates(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: consolidationKeys.candidates(),
    queryFn: ({ signal }) => fetchConsolidationCandidates(signal),
    staleTime: 0,
    refetchOnWindowFocus: true,
    enabled: options?.enabled ?? true,
  });
}

export function usePlanConsolidation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: PlanConsolidationRequest) => planConsolidation(payload),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: consolidationKeys.status() });
      if (result.trips.length === 0) {
        if (result.source_mode === "real_db") {
          void queryClient.invalidateQueries({
            queryKey: consolidationKeys.candidates(),
          });
        }
        toast.info("Chưa ghép được chuyến nào", {
          description:
            result.unassigned_lots.length > 0
              ? `${result.unassigned_lots.length} lô chưa đáp ứng điều kiện ghép chuyến.`
              : "Không có chuyến phù hợp với tham số đã chọn.",
        });
        return;
      }
      const blocked = result.trips.filter((t) => !t.can_confirm).length;
      if (blocked > 0) {
        toast.warning(
          `Đã lập ${result.summary.total_trips} chuyến (${blocked} chuyến cần xử lý cảnh báo)`,
          {
            description:
              "Có chuyến vượt trần xếp tầng hoặc ràng buộc an toàn — kiểm tra cảnh báo đỏ trước khi đề xuất.",
          },
        );
      } else {
        toast.success(`Đã lập ${result.summary.total_trips} chuyến dự kiến`, {
          description: `Tổng ${result.summary.total_lots} lô · ${result.summary.consolidated_total_distance_km.toLocaleString("vi-VN")} km đường bộ.`,
        });
      }
    },
    onError: (error) => {
      toast.error("Không thể tự động gom chuyến", {
        description: describeApiError(error),
      });
    },
  });
}
