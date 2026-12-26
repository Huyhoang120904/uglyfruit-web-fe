"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  fetchFactoryLots,
  reserveLotWeight,
} from "@/app/(portal)/factory/_api";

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

export function useReserveLotWeight() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: { lotId: string; weightKg: number }) =>
      reserveLotWeight(variables.lotId, variables.weightKg),
    onSuccess: (updated, variables) => {
      void queryClient.invalidateQueries({ queryKey: factoryKeys.all });
      toast.success(
        `Đã giữ chỗ ${variables.weightKg.toLocaleString("vi-VN")} kg từ ${updated.lot_code}`,
        {
          description: `Còn khả dụng: ${updated.available_weight_kg.toLocaleString("vi-VN")} kg (khoá FOR UPDATE an toàn).`,
        },
      );
    },
    onError: (error) => {
      toast.error("Không thể giữ chỗ khối lượng", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra số kg còn khả dụng hoặc quyền tài khoản.",
      });
    },
  });
}
