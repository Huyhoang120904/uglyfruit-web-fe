export {
  createLotFormSchema,
  CULTIVAR_LABELS,
  LOT_STATUS_LABELS,
  lotDetailReadSchema,
  lotReadSchema,
  paginatedLotsSchema,
  type CreateLotFormValues,
  type Cultivar,
  type LotDetailRead,
  type LotRead,
  type PaginatedLots,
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
}
