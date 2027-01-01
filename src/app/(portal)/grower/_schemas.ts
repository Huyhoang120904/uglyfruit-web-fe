import type { Cultivar, Ripeness } from "@/lib/lot-contract";
export {
  lotFormSchema,
  isLotEditable,
  CULTIVAR_LABELS,
  LOT_STATUS_LABELS,
  lotDetailReadSchema,
  lotReadSchema,
  paginatedLotsSchema,
  RIPENESS_LABELS,
  type CreateLotFormValues,
  type Cultivar,
  type LotDetailRead,
  type LotRead,
  type LotStatus,
  type PaginatedLots,
  type Ripeness,
} from "@/lib/lot-contract";
export {
  paginatedDemandsSchema,
  type DemandRead,
  type PaginatedDemands,
} from "@/lib/demand-contract";

export interface CreateLotPayload {
  draft_id: string;
  cultivar: "xoai_keo" | "xoai_dai_loan";
  farm_name: string;
  province: string;
  province_code?: string;
  harvest_date: string;
  declared_weight_kg: number;
  crates_total: number;
  notes?: string;
  ripeness?: "soft_ripe" | "firm";
  /** ISO 8601 có offset +07:00; bỏ trống khi ngày thu hoạch còn ở tương lai. */
  harvested_at?: string;
}

/** Chỉ gửi trường đã đổi; `null` nghĩa là xoá giá trị. */
export interface UpdateLotPayload {
  cultivar?: Cultivar;
  farm_name?: string;
  province?: string;
  province_code?: string;
  harvest_date?: string;
  ripeness?: Ripeness;
  harvested_at?: string | null;
  declared_weight_kg?: number;
  crates_total?: number;
  notes?: string | null;
}

export interface GrowerDraftCardPayload {
  crates_sampled: number;
  fruits_inspected: number;
  visual_assessment: Record<string, unknown>;
  physical_measurements: {
    metric: string;
    value: number;
    unit: string;
    source_type: "instrument";
    sample_count: number;
  }[];
}
