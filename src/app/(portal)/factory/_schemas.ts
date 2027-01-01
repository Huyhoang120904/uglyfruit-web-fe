import { z } from "zod";
export {
  CULTIVAR_LABELS,
  LOT_STATUS_LABELS,
  lotReadSchema,
  paginatedLotsSchema,
  type Cultivar,
  type LotRead,
  type PaginatedLots,
} from "@/lib/lot-contract";
export {
  DEMAND_STATUS_LABELS,
  demandFactoryOptionsSchema,
  demandFormSchema,
  demandReadSchema,
  paginatedDemandsSchema,
  PROCESS_TYPE_LABELS,
  processTypeSchema,
  toCreateDemandPayload,
  toDemandFormValues,
  toRepostFormValues,
  toUpdateDemandPayload,
  type CreateDemandPayload,
  type DemandFactoryOption,
  type DemandFormValues,
  type DemandRead,
  type DemandStatus,
  type PaginatedDemands,
  type UpdateDemandPayload,
} from "@/lib/demand-contract";

export const reserveLotFormSchema = z.object({
  weight_kg: z
    .number({ error: "Vui lòng nhập số kg hợp lệ." })
    .positive("Khối lượng giữ chỗ phải lớn hơn 0 kg."),
});

export type ReserveLotFormValues = z.infer<typeof reserveLotFormSchema>;
