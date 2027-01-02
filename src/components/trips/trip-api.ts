import { fetchClient } from "@/lib/fetch-client";
import {
  paginatedTripsSchema,
  tripReadSchema,
  type CreateTripPayload,
  type PaginatedTrips,
  type TripAction,
  type TripRead,
  type TripStatus,
} from "@/lib/trip-contract";

export const TRIP_PAGE_SIZE = 20;
export const TRIP_CREATE_TIMEOUT_MS = 30000;

export async function fetchTrips(
  params: { status?: TripStatus; page: number; pageSize?: number },
  signal?: AbortSignal,
): Promise<PaginatedTrips> {
  const pageSize = params.pageSize ?? TRIP_PAGE_SIZE;
  const raw = await fetchClient.get<unknown>("/trips", {
    query: {
      status: params.status,
      page: params.page,
      page_size: pageSize,
    },
    signal,
    cache: "no-store",
  });
  return paginatedTripsSchema.parse(raw);
}

export async function fetchAllTripsByStatus(
  status: TripStatus,
  signal?: AbortSignal,
): Promise<TripRead[]> {
  const trips: TripRead[] = [];
  for (let page = 1; ; page += 1) {
    const batch = await fetchTrips({ status, page, pageSize: 100 }, signal);
    trips.push(...batch.items);
    if (batch.items.length === 0 || trips.length >= batch.total) return trips;
  }
}

function sortByLatestArrival(items: TripRead[]): TripRead[] {
  return [...items].sort(
    (a, b) => Date.parse(b.planned_arrival_at) - Date.parse(a.planned_arrival_at),
  );
}

function slicePage(
  items: TripRead[],
  page: number,
  pageSize: number,
): PaginatedTrips {
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page,
    page_size: pageSize,
  };
}

export async function fetchClosedTrips(
  page: number,
  signal?: AbortSignal,
  pageSize = TRIP_PAGE_SIZE,
): Promise<PaginatedTrips> {
  const [cancelled, expired] = await Promise.all([
    fetchAllTripsByStatus("cancelled", signal),
    fetchAllTripsByStatus("expired", signal),
  ]);
  const merged = sortByLatestArrival([...cancelled, ...expired]);
  return slicePage(merged, page, pageSize);
}

export async function fetchAdminInboundTrips(
  filter: "all" | "confirmed" | "cancelled",
  page: number,
  signal?: AbortSignal,
  pageSize = TRIP_PAGE_SIZE,
): Promise<PaginatedTrips> {
  if (filter === "confirmed") {
    return fetchTrips({ status: "confirmed", page, pageSize }, signal);
  }
  if (filter === "cancelled") {
    const cancelled = await fetchAllTripsByStatus("cancelled", signal);
    const confirmedThenCancelled = sortByLatestArrival(
      cancelled.filter((trip) => trip.confirmed_at !== null),
    );
    return slicePage(confirmedThenCancelled, page, pageSize);
  }
  const [confirmed, cancelled] = await Promise.all([
    fetchAllTripsByStatus("confirmed", signal),
    fetchAllTripsByStatus("cancelled", signal),
  ]);
  const confirmedThenCancelled = cancelled.filter(
    (trip) => trip.confirmed_at !== null,
  );
  const merged = sortByLatestArrival([...confirmed, ...confirmedThenCancelled]);
  return slicePage(merged, page, pageSize);
}

export async function fetchTrip(
  tripId: string,
  signal?: AbortSignal,
): Promise<TripRead> {
  const raw = await fetchClient.get<unknown>(
    `/trips/${encodeURIComponent(tripId)}`,
    { signal, cache: "no-store" },
  );
  return tripReadSchema.parse(raw);
}

export async function createTrip(payload: CreateTripPayload): Promise<TripRead> {
  const raw = await fetchClient.post<unknown>("/trips", payload, {
    timeoutMs: TRIP_CREATE_TIMEOUT_MS,
  });
  return tripReadSchema.parse(raw);
}

export async function runTripAction(
  tripId: string,
  action: TripAction,
): Promise<TripRead> {
  const raw = await fetchClient.post<unknown>(
    `/trips/${encodeURIComponent(tripId)}/${action}`,
  );
  return tripReadSchema.parse(raw);
}
