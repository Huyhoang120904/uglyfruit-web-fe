import { z } from "zod";
import { numberSchema } from "@/lib/demand-contract";
import {
  CULTIVAR_LABELS,
  ripenessSchema,
  type Cultivar,
} from "@/lib/lot-contract";

const intSchema = numberSchema.pipe(z.number().int());

export const tripStatusSchema = z.enum([
  "proposed",
  "confirmed",
  "cancelled",
  "expired",
]);
export type TripStatus = z.infer<typeof tripStatusSchema>;

export const tripClosedReasonSchema = z.enum(["declined", "cancelled"]);
export type TripClosedReason = z.infer<typeof tripClosedReasonSchema>;

export const tripVehicleClassSchema = z.enum(["truck_1t", "truck_2t"]);
export type TripVehicleClass = z.infer<typeof tripVehicleClassSchema>;

export const tripRoutingProviderSchema = z.enum([
  "vietmap_v4",
  "osrm_fallback",
  "haversine_fallback",
]);
export type TripRoutingProvider = z.infer<typeof tripRoutingProviderSchema>;

export const tripActionSchema = z.enum(["confirm", "decline", "cancel"]);
export type TripAction = z.infer<typeof tripActionSchema>;

export const tripCostBreakdownSchema = z.object({
  base_truck: numberSchema,
  extra_stops: numberSchema,
  loading: numberSchema,
  waiting: numberSchema,
  crate_return: numberSchema,
  feeder: numberSchema,
  toll: numberSchema.nullable(),
});
export type TripCostBreakdown = z.infer<typeof tripCostBreakdownSchema>;

export const tripLotSchema = z.object({
  offer_id: z.string(),
  lot_id: z.string(),
  lot_code: z.string(),
  farm_name: z.string(),
  province: z.string(),
  cultivar: z.string(),
  ripeness: ripenessSchema.nullable(),
  net_weight_kg: numberSchema,
  crates_total: intSchema.refine((n) => n >= 0),
  pickup_order: intSchema.refine((n) => n >= 1),
  planned_pickup_at: z.string(),
  planned_departure_at: z.string(),
  is_own: z.boolean(),
  confirmed_at: z.string().nullable(),
  solo_cost_vnd: numberSchema.nullable(),
  allocated_freight_vnd: numberSchema.nullable(),
});
export type TripLot = z.infer<typeof tripLotSchema>;

export const tripReadSchema = z.object({
  id: z.string(),
  trip_code: z.string(),
  status: tripStatusSchema,
  closed_reason: tripClosedReasonSchema.nullable(),
  factory: z.object({
    id: z.string(),
    name: z.string(),
    province: z.string(),
  }),
  receiving_date: z.string(),
  planned_arrival_at: z.string(),
  first_pickup_at: z.string(),
  vehicle_class: tripVehicleClassSchema,
  road_distance_km: numberSchema,
  estimated_duration_min: numberSchema,
  routing_provider: tripRoutingProviderSchema,
  total_net_kg: numberSchema,
  total_gross_cargo_kg: numberSchema,
  total_crates: intSchema.refine((n) => n >= 0),
  crate_limit: intSchema.refine((n) => n >= 1),
  peak_hour_ban_warning: z.string().nullable(),
  total_cost_vnd: numberSchema.nullable(),
  cost_breakdown: tripCostBreakdownSchema.nullable(),
  lots: z.array(tripLotSchema),
  allowed_actions: z.array(tripActionSchema),
  confirmed_at: z.string().nullable(),
  closed_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type TripRead = z.infer<typeof tripReadSchema>;

export const paginatedTripsSchema = z.object({
  items: z.array(tripReadSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
});
export type PaginatedTrips = z.infer<typeof paginatedTripsSchema>;

export interface CreateTripPayload {
  factory_id: string;
  receiving_date: string;
  target_arrival_time: string;
  offer_ids: string[];
  expected_total_cost_vnd: number;
}

export const GROWER_TRIP_TABS = ["waiting", "confirmed", "closed"] as const;
export type GrowerTripTab = (typeof GROWER_TRIP_TABS)[number];

export const GROWER_TRIP_TAB_LABELS: Record<GrowerTripTab, string> = {
  waiting: "Đang chờ",
  confirmed: "Đã xác nhận",
  closed: "Đã đóng",
};

export const VEHICLE_CLASS_LABELS: Record<TripVehicleClass, string> = {
  truck_1t: "Xe tải 1 tấn",
  truck_2t: "Xe tải 2 tấn",
};

export function formatCultivarLabel(cultivar: string): string {
  if (cultivar in CULTIVAR_LABELS) {
    return CULTIVAR_LABELS[cultivar as Cultivar];
  }
  return cultivar;
}

export type TripAudience = "grower" | "factory" | "observer";
type TripTone = "ok" | "warn" | "err" | "info" | "neutral";

/** Trạng thái chuyến bằng lời tiếng Việt, theo người đang đọc. */
export function describeTripState(
  trip: TripRead,
  audience: TripAudience,
): { text: string; tone: TripTone } {
  switch (trip.status) {
    case "proposed": {
      if (audience === "grower") {
        const hasPendingOwn = trip.lots.some(
          (lot) => lot.is_own && lot.confirmed_at === null,
        );
        return hasPendingOwn
          ? { text: "Chờ bạn xác nhận", tone: "warn" }
          : { text: "Chờ nhà vườn khác xác nhận", tone: "info" };
      }
      return { text: "Đang chờ xác nhận", tone: "info" };
    }
    case "confirmed":
      return { text: "Đã xác nhận", tone: "ok" };
    case "cancelled":
      if (audience === "factory") {
        return { text: "Đã huỷ", tone: "err" };
      }
      return trip.closed_reason === "declined"
        ? { text: "Đã từ chối", tone: "err" }
        : { text: "Đã huỷ", tone: "neutral" };
    case "expired":
      return { text: "Đã hết hạn", tone: "neutral" };
  }
}
