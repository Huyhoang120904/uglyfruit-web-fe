import { z } from "zod";
export {
  CULTIVAR_LABELS,
  LOT_STATUS_LABELS,
  gradingCardReadSchema,
  lotDetailReadSchema,
  lotReadSchema,
  paginatedLotsSchema,
  type GradingCardRead,
  type LotDetailRead,
  type LotRead,
  type LotStatus,
  type PaginatedLots,
} from "@/lib/lot-contract";
export { demandFactoryOptionsSchema } from "@/lib/demand-contract";

export const draftCardFormSchema = z.object({
  crates_sampled: z
    .number({ error: "Vui lòng nhập số sọt lấy mẫu." })
    .int()
    .min(1, "Lấy mẫu ít nhất 1 sọt."),
  fruits_inspected: z
    .number({ error: "Vui lòng nhập số quả kiểm tra." })
    .int()
    .min(1, "Kiểm ít nhất 1 quả."),
  brix: z
    .number({ error: "Vui lòng nhập °Brix hợp lệ." })
    .min(5, "°Brix quá thấp (< 5).")
    .max(25, "°Brix không vượt quá 25."),
  firmness: z
    .number({ error: "Vui lòng nhập độ cứng hợp lệ." })
    .min(0.5, "Độ cứng tối thiểu 0.5 kg/cm².")
    .max(15, "Độ cứng không vượt quá 15 kg/cm²."),
  defect_rate_pct: z
    .number({ error: "Vui lòng nhập tỷ lệ lỗi vỏ." })
    .min(0)
    .max(100),
  color_stage: z.string().trim().min(2, "Vui lòng mô tả màu sắc vỏ quả."),
  brix_device_id: z.string().trim().max(80).optional(),
  firmness_device_id: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(280).optional(),
});

export type DraftCardFormValues = z.infer<typeof draftCardFormSchema>;

export interface CreateGradingCardDraftPayload {
  /** Xưởng mà phiếu thuộc về; bỏ trống thì máy chủ tự gán khi chỉ có một xưởng. */
  factory_id?: string;
  crates_sampled: number;
  fruits_inspected: number;
  visual_assessment: Record<string, unknown>;
  physical_measurements: Array<{
    metric: string;
    value: number;
    unit: string;
    source_type: "ai_vision" | "instrument" | "qa" | "grower";
    device_id?: string | null;
    sample_count?: number | null;
  }>;
  factory_spec_evaluation: Array<{
    line: string;
    status: "eligible" | "awaiting_measurement" | "ineligible";
    reason?: string | null;
  }>;
}
