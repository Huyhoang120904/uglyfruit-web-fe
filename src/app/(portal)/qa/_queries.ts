"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createQAGradingCardDraft,
  fetchQALotDetail,
  fetchQALots,
  signQAGradingCard,
  type QALotQueryParams,
} from "@/app/(portal)/qa/_api";
import type { CreateGradingCardDraftPayload } from "@/app/(portal)/qa/_schemas";

export const qaKeys = {
  all: ["lots"] as const,
  list: (params: QALotQueryParams = {}) =>
    [...qaKeys.all, "qa", params] as const,
  detail: (id: string) => [...qaKeys.all, "detail", id] as const,
};

export function useQALots(params: QALotQueryParams = {}) {
  return useQuery({
    queryKey: qaKeys.list(params),
    queryFn: ({ signal }) => fetchQALots(params, signal),
  });
}

export function useQALotDetail(lotId: string | null) {
  return useQuery({
    queryKey: qaKeys.detail(lotId ?? ""),
    queryFn: ({ signal }) => fetchQALotDetail(lotId ?? "", signal),
    enabled: Boolean(lotId),
  });
}

export function useCreateQADraftCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      lotId: string;
      payload: CreateGradingCardDraftPayload;
    }) => createQAGradingCardDraft(variables.lotId, variables.payload),
    onSuccess: (created, variables) => {
      void queryClient.invalidateQueries({ queryKey: qaKeys.all });
      void queryClient.invalidateQueries({
        queryKey: qaKeys.detail(variables.lotId),
      });
      toast.success(`Đã lập phiếu nháp r${created.revision}`, {
        description: created.low_sample_power
          ? "Lưu ý: Cỡ mẫu thấp hơn khuyến nghị Wilson n ≥ 48."
          : "Phiếu sẵn sàng để QA ký niêm phong SHA-256.",
      });
    },
    onError: (error) => {
      toast.error("Không thể lập phiếu nháp", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra quyền QA/Admin và dữ liệu nhập.",
      });
    },
  });
}

export function useSignQAGradingCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      lotId: string;
      revision: number;
      reviewerName: string;
    }) =>
      signQAGradingCard(
        variables.lotId,
        variables.revision,
        variables.reviewerName,
      ),
    onSuccess: (signed, variables) => {
      void queryClient.invalidateQueries({ queryKey: qaKeys.all });
      void queryClient.invalidateQueries({
        queryKey: qaKeys.detail(variables.lotId),
      });
      toast.success(`Đã ký xác nhận phiếu r${variables.revision}`, {
        description: signed.card_sha256
          ? `SHA-256: ${signed.card_sha256.slice(0, 12)}…`
          : "Đã chuyển trạng thái lô sang Đã phân loại.",
      });
    },
    onError: (error) => {
      toast.error("Ký phiếu phân loại thất bại", {
        description:
          error instanceof Error
            ? error.message
            : "Phiếu có thể đã được ký trước đó (HTTP 409).",
      });
    },
  });
}
