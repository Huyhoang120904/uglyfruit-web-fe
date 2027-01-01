"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createGrowerLot,
  fetchGrowerLotDetail,
  fetchGrowerLots,
  fetchOpenDemands,
} from "@/app/(portal)/grower/_api";
import type {
  CreateLotPayload,
  Cultivar,
} from "@/app/(portal)/grower/_schemas";

export const growerKeys = {
  all: ["lots"] as const,
  list: (search: string) => [...growerKeys.all, "grower", { search }] as const,
  detail: (id: string) => [...growerKeys.all, "detail", id] as const,
};

export function useGrowerLots(search = "") {
  return useQuery({
    queryKey: growerKeys.list(search),
    queryFn: ({ signal }) => fetchGrowerLots(search, signal),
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
      void queryClient.invalidateQueries({ queryKey: growerKeys.all });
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

// Chung tiền tố "demands" với cổng nhà máy để thao tác bên đó làm mới cả danh sách này.
export function useOpenDemands(page: number, cultivar: Cultivar | "") {
  return useQuery({
    queryKey: ["demands", "open", { page, cultivar }] as const,
    queryFn: ({ signal }) => fetchOpenDemands(page, cultivar, signal),
  });
}
