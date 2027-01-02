import { z } from "zod";
import { numberSchema } from "@/lib/demand-contract";
import { ripenessSchema } from "@/lib/lot-contract";

const intSchema = numberSchema.pipe(z.number().int());

export const VIETMAP_STYLE_VALUES = ["tm", "lm"] as const;
export type VietMapStyle = (typeof VIETMAP_STYLE_VALUES)[number];

export const VIETMAP_STYLE_LABELS: Record<VietMapStyle, string> = {
  tm: "VietMap Đường phố (tm)",
  lm: "VietMap Sáng (lm)",
};

export const TRIP_PALETTE = ["#1f5c3a", "#b7791f", "#1d5b73", "#9b2c2c"] as const;

export const ripenessProfileSchema = z.enum(["soft_ripe", "firm"]);
export type RipenessProfile = z.infer<typeof ripenessProfileSchema>;

export const sourceModeSchema = z.enum(["real_db", "sandbox"]);
export type SourceMode = z.infer<typeof sourceModeSchema>;

export const vietMapStatusSchema = z.object({
  tilemap_configured: z.boolean(),
  services_key_configured: z.boolean(),
  available_styles: z.array(z.string()),
  cached_snapshots_count: intSchema.refine((n) => n >= 0),
});
export type VietMapStatus = z.infer<typeof vietMapStatusSchema>;

export const candidateCollectionPointSchema = z.object({
  id: z.string(),
  point_code: z.string(),
  name: z.string(),
  province: z.string(),
  commune: z.string().nullable().optional(),
  geo_lat: numberSchema.nullable().optional(),
  geo_lng: numberSchema.nullable().optional(),
  truck_2t_accessible: z.boolean().nullable().optional(),
  feeder_transfer_required: z.boolean().optional().default(false),
  estimated_feeder_cost_vnd: numberSchema.nullable().optional(),
});
export type CandidateCollectionPoint = z.infer<
  typeof candidateCollectionPointSchema
>;

export const candidateFactorySchema = z.object({
  id: z.string(),
  factory_code: z.string(),
  name: z.string(),
  province: z.string(),
  commune: z.string().nullable().optional(),
  geo_lat: numberSchema.nullable().optional(),
  geo_lng: numberSchema.nullable().optional(),
  process_types: z.array(z.string()).default([]),
  accepted_cultivars: z.array(z.string()).default([]),
});
export type CandidateFactory = z.infer<typeof candidateFactorySchema>;

export const candidateLotSchema = z.object({
  id: z.string(),
  offer_id: z.string(),
  factory_id: z.string(),
  receiving_date: z.string(),
  window_start: z.string().nullable(),
  window_end: z.string().nullable(),
  ripeness: ripenessSchema.nullable(),
  is_own: z.boolean(),
  lot_code: z.string(),
  farm_name: z.string(),
  province: z.string(),
  cultivar: z.string(),
  harvest_date: z.string().nullable().optional(),
  declared_weight_kg: numberSchema,
  available_weight_kg: numberSchema,
  crates_total: intSchema.nullable().optional(),
  status: z.string(),
  collection_point_id: z.string().nullable().optional(),
  geo_lat: numberSchema.nullable().optional(),
  geo_lng: numberSchema.nullable().optional(),
  truck_2t_accessible: z.boolean().nullable().optional(),
  feeder_transfer_required: z.boolean().optional().default(false),
  estimated_feeder_cost_vnd: numberSchema.nullable().optional(),
});
export type CandidateLot = z.infer<typeof candidateLotSchema>;

export const consolidationCandidatesSchema = z.object({
  own_collection_point: candidateCollectionPointSchema.nullable().optional(),
  factories: z.array(candidateFactorySchema).default([]),
  lots: z.array(candidateLotSchema).default([]),
});
export type ConsolidationCandidates = z.infer<
  typeof consolidationCandidatesSchema
>;

export const destinationSchema = z.object({
  name: z.string().min(1),
  province: z.string().min(1),
  geo_lat: z.coerce.number().min(-90).max(90),
  geo_lng: z.coerce.number().min(-180).max(180),
});
export type ConsolidationDestination = z.infer<typeof destinationSchema>;

export const sandboxLotInputSchema = z.object({
  lot_code: z.string().min(1),
  farm_name: z.string().min(1),
  province: z.string().min(1),
  geo_lat: z.coerce.number().min(-90).max(90),
  geo_lng: z.coerce.number().min(-180).max(180),
  declared_weight_kg: z.coerce.number().positive(),
  crates_total: z.coerce.number().int().positive(),
  cultivar: z.string().optional(),
  truck_2t_accessible: z.boolean().optional(),
  feeder_transfer_required: z.boolean().optional(),
  estimated_feeder_cost_vnd: z.coerce.number().min(0).optional(),
});
export type SandboxLotInput = z.infer<typeof sandboxLotInputSchema>;

export const planConsolidationRequestSchema = z.object({
  source_mode: sourceModeSchema,
  factory_id: z.string().nullable().optional(),
  receiving_date: z.string().nullable().optional(),
  lot_ids: z.array(z.string()).nullable().optional(),
  destination: destinationSchema.nullable().optional(),
  sandbox_lots: z.array(sandboxLotInputSchema).optional(),
  ripeness_profile: ripenessProfileSchema,
  target_arrival_time: z.string().regex(/^\d{2}:\d{2}$/),
  vehicle_payload_kg: z.coerce.number().positive(),
  max_stops_per_trip: z.coerce.number().int().min(1).max(5),
  include_empty_crate_return_fee: z.boolean(),
});
export type PlanConsolidationRequest = z.infer<
  typeof planConsolidationRequestSchema
>;

export const tripStopSchema = z.object({
  sequence: intSchema,
  stop_type: z.string(),
  lot_code: z.string().nullable().optional(),
  label: z.string(),
  province: z.string().nullable().optional(),
  geo_lat: numberSchema.nullable(),
  geo_lng: numberSchema.nullable(),
  is_own: z.boolean().default(true),
  eta_time: z.string().nullable().optional(),
  departure_time: z.string().nullable().optional(),
  loading_minutes: numberSchema.optional().default(0),
  leg_distance_km: numberSchema.optional().default(0),
  leg_duration_min: numberSchema.optional().default(0),
  crates: intSchema.optional().default(0),
  net_weight_kg: numberSchema.optional().default(0),
  gross_weight_kg: numberSchema.optional().default(0),
  truck_2t_accessible: z.boolean().nullable().optional(),
  feeder_transfer_required: z.boolean().optional().default(false),
  feeder_cost_vnd: numberSchema.optional().default(0),
});
export type TripStop = z.infer<typeof tripStopSchema>;

export const freightAllocationSchema = z.object({
  lot_code: z.string(),
  farm_name: z.string(),
  net_weight_kg: z.coerce.number(),
  crates_total: z.coerce.number().int(),
  gross_weight_kg: z.coerce.number(),
  solo_distance_km: z.coerce.number(),
  solo_cost_vnd: z.coerce.number(),
  share_pct: z.coerce.number(),
  exact_allocated_vnd: z.coerce.number(),
  allocated_freight_vnd: z.coerce.number(),
  rounding_adjustment_vnd: z.coerce.number(),
  savings_vnd: z.coerce.number(),
  savings_pct: z.coerce.number(),
});
export type FreightAllocation = z.infer<typeof freightAllocationSchema>;

export const constraintCheckSchema = z.object({
  code: z.string(),
  label: z.string(),
  status: z.string(),
  detail: z.string(),
});
export type ConstraintCheck = z.infer<typeof constraintCheckSchema>;

export const routeCoordSchema = z.tuple([numberSchema, numberSchema]);

export const plannedTripSchema = z.object({
  trip_code: z.string(),
  offer_ids: z.array(z.string()).default([]),
  has_hidden_stops: z.boolean().default(false),
  color_hex: z.string(),
  vehicle_class: z.string(),
  gross_vehicle_weight_kg: numberSchema,
  total_net_kg: numberSchema,
  total_gross_cargo_kg: numberSchema,
  total_crates: intSchema,
  crate_limit: intSchema,
  utilization_pct: numberSchema,
  stacking_status: z.string(),
  can_confirm: z.boolean(),
  road_distance_km: numberSchema,
  within_120km_policy: z.boolean(),
  estimated_duration_min: numberSchema,
  routing_provider: z.string(),
  estimated_toll_vnd: numberSchema.nullable().optional(),
  base_truck_cost_vnd: z.coerce.number(),
  extra_stops_fee_vnd: z.coerce.number(),
  loading_fee_vnd: z.coerce.number(),
  waiting_fee_vnd: z.coerce.number(),
  crate_return_fee_vnd: z.coerce.number(),
  feeder_transfer_fee_vnd: z.coerce.number(),
  total_trip_cost_vnd: z.coerce.number(),
  sum_solo_cost_vnd: z.coerce.number(),
  savings_vnd: z.coerce.number(),
  savings_pct: z.coerce.number(),
  peak_hour_ban_warning: z.string().nullable().optional(),
  google_maps_nav_url: z.string().nullable().optional(),
  route_geometry: z.array(routeCoordSchema).default([]),
  stops: z.array(tripStopSchema).default([]),
  allocations: z.array(freightAllocationSchema).default([]),
  constraint_checks: z.array(constraintCheckSchema).default([]),
});
export type PlannedTrip = z.infer<typeof plannedTripSchema>;

export const consolidationSummarySchema = z.object({
  total_trips: z.coerce.number().int(),
  total_lots: z.coerce.number().int(),
  total_net_kg: z.coerce.number(),
  total_gross_cargo_kg: z.coerce.number(),
  total_crates: z.coerce.number().int(),
  solo_total_distance_km: z.coerce.number(),
  consolidated_total_distance_km: z.coerce.number(),
  distance_saved_km: z.coerce.number(),
  solo_total_cost_vnd: z.coerce.number(),
  consolidated_total_cost_vnd: z.coerce.number(),
  total_savings_vnd: z.coerce.number(),
  total_savings_pct: z.coerce.number(),
  estimated_co2_solo_kg: z.coerce.number(),
  estimated_co2_consolidated_kg: z.coerce.number(),
  co2_saved_pct: z.coerce.number(),
  includes_bot_toll: z.boolean(),
  disclosure_note: z.string(),
});
export type ConsolidationSummary = z.infer<typeof consolidationSummarySchema>;

export const unassignedLotSchema = z.object({
  lot_code: z.string(),
  farm_name: z.string(),
  reason: z.string(),
});
export type UnassignedLot = z.infer<typeof unassignedLotSchema>;

export const planConsolidationResponseSchema = z.object({
  source_mode: sourceModeSchema,
  is_simulated_data: z.boolean(),
  routing_provider: z.string(),
  vietmap_tilemap_active: z.boolean(),
  vietmap_routing_warning: z.string().nullable().optional(),
  cache_hits: z.coerce.number().int().default(0),
  live_api_calls: z.coerce.number().int().default(0),
  destination: destinationSchema,
  summary: consolidationSummarySchema,
  trips: z.array(plannedTripSchema).default([]),
  unassigned_lots: z.array(unassignedLotSchema).default([]),
});
export type PlanConsolidationResponse = z.infer<
  typeof planConsolidationResponseSchema
>;

/**
 * Kịch bản mô phỏng 6 vựa Đồng Nai theo `UglyFruit hướng logistics (bản fix) §3`
 * (toạ độ QL1A/QL20 tham chiếu đã kiểm chứng OSRM `196,96 km` vs docx `197 km` — #29).
 * Dữ liệu mô phỏng thử nghiệm, KHÔNG lưu vào DB thật.
 */
export const SANDBOX_DONG_NAI_PRESET: {
  destination: ConsolidationDestination;
  lots: SandboxLotInput[];
} = {
  destination: {
    name: "Xưởng chế biến Biên Hòa (Giả định)",
    province: "Đồng Nai",
    geo_lat: 10.9447,
    geo_lng: 106.8243,
  },
  lots: [
    {
      lot_code: "LOT-DN-01",
      farm_name: "Vựa Xuân Hưng",
      province: "Đồng Nai",
      geo_lat: 10.851,
      geo_lng: 107.4948,
      declared_weight_kg: 500,
      crates_total: 25,
      cultivar: "xoai_keo",
      truck_2t_accessible: true,
      feeder_transfer_required: false,
      estimated_feeder_cost_vnd: 0,
    },
    {
      lot_code: "LOT-DN-02",
      farm_name: "Vựa Xuân Hiệp",
      province: "Đồng Nai",
      geo_lat: 10.898,
      geo_lng: 107.42,
      declared_weight_kg: 400,
      crates_total: 20,
      cultivar: "xoai_keo",
      truck_2t_accessible: false,
      feeder_transfer_required: true,
      estimated_feeder_cost_vnd: 150000,
    },
    {
      lot_code: "LOT-DN-03",
      farm_name: "Vựa Gia Ray",
      province: "Đồng Nai",
      geo_lat: 10.9294,
      geo_lng: 107.3952,
      declared_weight_kg: 620,
      crates_total: 31,
      cultivar: "xoai_keo",
      truck_2t_accessible: true,
      feeder_transfer_required: false,
      estimated_feeder_cost_vnd: 0,
    },
    {
      lot_code: "LOT-DN-04",
      farm_name: "Vựa Định Quán",
      province: "Đồng Nai",
      geo_lat: 11.1971,
      geo_lng: 107.352,
      declared_weight_kg: 540,
      crates_total: 27,
      cultivar: "xoai_keo",
      truck_2t_accessible: true,
      feeder_transfer_required: false,
      estimated_feeder_cost_vnd: 0,
    },
    {
      lot_code: "LOT-DN-05",
      farm_name: "Vựa La Ngà",
      province: "Đồng Nai",
      geo_lat: 11.1585,
      geo_lng: 107.2693,
      declared_weight_kg: 460,
      crates_total: 23,
      cultivar: "xoai_keo",
      truck_2t_accessible: false,
      feeder_transfer_required: true,
      estimated_feeder_cost_vnd: 150000,
    },
    {
      lot_code: "LOT-DN-06",
      farm_name: "Vựa Long Khánh",
      province: "Đồng Nai",
      geo_lat: 10.9377,
      geo_lng: 107.2412,
      declared_weight_kg: 700,
      crates_total: 35,
      cultivar: "xoai_keo",
      truck_2t_accessible: true,
      feeder_transfer_required: false,
      estimated_feeder_cost_vnd: 0,
    },
  ],
};
