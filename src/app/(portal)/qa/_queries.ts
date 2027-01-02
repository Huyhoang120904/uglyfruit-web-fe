"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createQAGradingCardDraft,
  fetchQAFactoryOptions,
  fetchQALotDetail,
  fetchQALots,
  signQAGradingCard,
  type QALotQueryParams,
} from "@/app/(portal)/qa/_api";
import type { CreateGradingCardDraftPayload } from "@/app/(portal)/qa/_schemas";
import { invalidateOfferFlow } from "@/components/offers/offer-queries";
import { describeApiError, isStaleResourceError } from "@/lib/api-error";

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

export function useQAFactoryOptions() {
  return useQuery({
    queryKey: ["demands", "qa-factory-options"] as const,
    queryFn: ({ signal }) => fetchQAFactoryOptions(signal),
  });
}

export function useCreateQADraftCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: {
      lotId: string;
      payload: CreateGradingCardDraftPayload;
    }) => createQAGradingCardDraft(variables.lotId, variables.payload),
    onSuccess: (created) => {
      void invalidateOfferFlow(queryClient);
      toast.success(`Đã lập phiếu nháp r${created.revision}`, {
        description: created.low_sample_power
          ? "Lưu ý: Cỡ mẫu thấp hơn khuyến nghị Wilson n ≥ 48."
          : "Phiếu đã sẵn sàng để kiểm định viên ký xác nhận.",
      });
    },
    onError: (error) => {
      toast.error("Không thể lập phiếu nháp", {
        description: describeApiError(error),
      });
      if (isStaleResourceError(error)) void invalidateOfferFlow(queryClient);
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
      // Phiếu ký đổi kết luận chất lượng của các đề nghị đang mở.
      void invalidateOfferFlow(queryClient);
      toast.success(`Đã ký xác nhận phiếu r${variables.revision}`, {
        description: signed.card_sha256
          ? `SHA-256: ${signed.card_sha256.slice(0, 12)}…`
          : "Đã chuyển trạng thái lô sang Đã phân loại.",
      });
    },
    onError: (error) => {
      toast.error("Ký phiếu phân loại thất bại", {
        description: describeApiError(error),
      });
      if (isStaleResourceError(error)) void invalidateOfferFlow(queryClient);
    },
  });
}
