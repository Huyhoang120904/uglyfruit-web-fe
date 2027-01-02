"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createTrip,
  fetchAdminInboundTrips,
  fetchClosedTrips,
  fetchTrips,
  runTripAction,
} from "@/components/trips/trip-api";
import {
  describeApiError,
  isRequestTimeoutError,
  isStaleResourceError,
} from "@/lib/api-error";
import type {
  CreateTripPayload,
  GrowerTripTab,
  TripAction,
  TripRead,
} from "@/lib/trip-contract";

export type InboundFilter = "all" | "confirmed" | "cancelled";

export const tripKeys = {
  all: ["trips"] as const,
  growerList: (tab: GrowerTripTab, page: number) =>
    [...tripKeys.all, "grower", tab, page] as const,
  inboundList: (filter: InboundFilter, page: number, isAdmin: boolean) =>
    [...tripKeys.all, "inbound", filter, page, isAdmin] as const,
  detail: (tripId: string) => [...tripKeys.all, "detail", tripId] as const,
};

/**
 * Chuyến, dữ liệu gom chuyến, đề nghị và lô phụ thuộc lẫn nhau: đổi chuyến
 * thì tải lại cả bốn nhóm.
 */
export function invalidateTripFlow(queryClient: QueryClient) {
  return Promise.all(
    [tripKeys.all, ["consolidation"], ["offers"], ["lots"]].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  );
}

export function useGrowerTrips(tab: GrowerTripTab, page: number) {
  return useQuery({
    queryKey: tripKeys.growerList(tab, page),
    queryFn: ({ signal }) => {
      if (tab === "waiting") return fetchTrips({ status: "proposed", page }, signal);
      if (tab === "confirmed") {
        return fetchTrips({ status: "confirmed", page }, signal);
      }
      return fetchClosedTrips(page, signal);
    },
    staleTime: 0,
  });
}

export function useFactoryInboundTrips(
  filter: InboundFilter,
  page: number,
  isAdmin: boolean,
) {
  return useQuery({
    queryKey: tripKeys.inboundList(filter, page, isAdmin),
    queryFn: ({ signal }) => {
      if (isAdmin) {
        return fetchAdminInboundTrips(filter, page, signal);
      }
      return fetchTrips(
        {
          status: filter === "all" ? undefined : filter,
          page,
        },
        signal,
      );
    },
    staleTime: 0,
  });
}

export function useCreateTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTripPayload) => createTrip(payload),
    onSuccess: async (trip) => {
      if (trip.status === "confirmed") {
        toast.success(`Đã xác nhận chuyến ${trip.trip_code}`);
      } else {
        toast.success(`Đã đề xuất chuyến ${trip.trip_code}`, {
          description: "Đang chờ các nhà vườn khác trên chuyến xác nhận.",
        });
      }
      await invalidateTripFlow(queryClient);
    },
    onError: async (error) => {
      if (isRequestTimeoutError(error)) {
        toast.warning("Quá thời gian chờ phản hồi", {
          description:
            "Chuyến có thể đã được tạo trên máy chủ. Đang tải lại danh sách chuyến và lô khả dụng.",
        });
        await invalidateTripFlow(queryClient);
        return;
      }
      toast.error("Không thể đề xuất chuyến", {
        description: describeApiError(error),
      });
      if (isStaleResourceError(error)) {
        await invalidateTripFlow(queryClient);
      }
    },
  });
}

function actionSuccessTitle(trip: TripRead, action: TripAction): string {
  switch (action) {
    case "confirm":
      return trip.status === "confirmed"
        ? `Đã xác nhận chuyến ${trip.trip_code}`
        : `Đã xác nhận phần của bạn trên chuyến ${trip.trip_code}`;
    case "decline":
      return `Đã từ chối chuyến ${trip.trip_code}`;
    case "cancel":
      return `Đã huỷ chuyến ${trip.trip_code}`;
  }
}

export function useTripAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tripId,
      action,
    }: {
      tripId: string;
      action: TripAction;
    }) => runTripAction(tripId, action),
    onSuccess: async (trip, { action }) => {
      toast.success(actionSuccessTitle(trip, action));
      await invalidateTripFlow(queryClient);
    },
    onError: async (error) => {
      if (isRequestTimeoutError(error)) {
        toast.warning("Quá thời gian chờ phản hồi", {
          description:
            "Thao tác có thể đã được ghi nhận. Đang tải lại dữ liệu chuyến.",
        });
        await invalidateTripFlow(queryClient);
        return;
      }
      toast.error("Không thể thực hiện thao tác", {
        description: describeApiError(error),
      });
      if (isStaleResourceError(error)) {
        await invalidateTripFlow(queryClient);
      }
    },
  });
}
