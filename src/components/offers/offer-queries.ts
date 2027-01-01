"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createOffer,
  fetchAllOpenOffers,
  fetchDemandMatches,
  fetchOffers,
  runOfferAction,
} from "@/components/offers/offer-api";
import { describeApiError, isStaleResourceError } from "@/lib/api-error";
import type {
  OfferAction,
  OfferGroup,
  OfferRead,
} from "@/lib/offer-contract";

export const offerKeys = {
  all: ["offers"] as const,
  list: (group: OfferGroup, page: number) =>
    [...offerKeys.all, "list", group, page] as const,
  open: () => [...offerKeys.all, "all-open"] as const,
};

export const matchKeys = {
  all: ["matches"] as const,
  demand: (demandId: string) => [...matchKeys.all, demandId] as const,
};

/**
 * Đề nghị, lô phù hợp, nhu cầu và lô phụ thuộc lẫn nhau: đổi một thứ thì tải lại
 * cả bốn.
 */
export function invalidateOfferFlow(queryClient: QueryClient) {
  return Promise.all(
    [offerKeys.all, matchKeys.all, ["demands"], ["lots"]].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  );
}

// Bên kia có thể vừa thao tác, nên mở lại màn hình là tải lại.
export function useOffers(group: OfferGroup, page: number) {
  return useQuery({
    queryKey: offerKeys.list(group, page),
    queryFn: ({ signal }) => fetchOffers(group, page, signal),
    staleTime: 0,
  });
}

export function useAllOpenOffers() {
  return useQuery({
    queryKey: offerKeys.open(),
    queryFn: ({ signal }) => fetchAllOpenOffers(signal),
    staleTime: 0,
  });
}

export function useDemandMatches(demandId: string) {
  return useQuery({
    queryKey: matchKeys.demand(demandId),
    queryFn: ({ signal }) => fetchDemandMatches(demandId, signal),
    staleTime: 0,
  });
}

function useOfferMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<OfferRead>,
  successTitle: (offer: OfferRead, variables: TVariables) => string,
  errorTitle: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    // Chờ tải lại xong để nút không bấm được lần hai trên dữ liệu cũ.
    onSuccess: async (offer, variables) => {
      toast.success(successTitle(offer, variables));
      await invalidateOfferFlow(queryClient);
    },
    onError: async (error) => {
      toast.error(errorTitle, { description: describeApiError(error) });
      if (isStaleResourceError(error)) await invalidateOfferFlow(queryClient);
    },
  });
}

export function useCreateOffer() {
  return useOfferMutation(
    createOffer,
    (offer) =>
      offer.initiated_by === "factory"
        ? `Đã mời chào lô ${offer.lot.lot_code}`
        : `Đã gửi chào lô ${offer.lot.lot_code}`,
    "Không thể gửi",
  );
}

const ACTION_SUCCESS: Record<OfferAction, string> = {
  accept: "Đã nhận lời mời cho lô",
  confirm: "Đã chốt nguyên lô",
  decline: "Đã từ chối lô",
  withdraw: "Đã rút lại đề nghị cho lô",
};

export function useOfferAction() {
  return useOfferMutation(
    ({ offerId, action }: { offerId: string; action: OfferAction }) =>
      runOfferAction(offerId, action),
    (offer, { action }) => `${ACTION_SUCCESS[action]} ${offer.lot.lot_code}`,
    "Không thể thực hiện thao tác",
  );
}
