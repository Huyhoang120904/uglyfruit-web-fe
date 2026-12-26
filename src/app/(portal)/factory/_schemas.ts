import { z } from "zod";
export {
  CULTIVAR_LABELS,
  LOT_STATUS_LABELS,
  lotReadSchema,
  paginatedLotsSchema,
  type LotRead,
  type PaginatedLots,
} from "@/lib/lot-contract";

export const reserveLotFormSchema = z.object({
  weight_kg: z
    .number({ error: "Vui lòng nhập số kg hợp lệ." })
    .positive("Khối lượng giữ chỗ phải lớn hơn 0 kg."),
});

export type ReserveLotFormValues = z.infer<typeof reserveLotFormSchema>;
