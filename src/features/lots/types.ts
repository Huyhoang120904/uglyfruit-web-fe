import { z } from "zod";

const numericSchema = z
  .union([z.number(), z.string()])
  .transform((val) => Number(val))
  .refine((val) => Number.isFinite(val), {
    message: "Giá trị số không hợp lệ",
  });

const nullableNumericSchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined || val === "") return null;
    const num = Number(val);
    return Number.isFinite(num) ? num : null;
  });

export const cultivarSchema = z.enum(["xoai_keo", "xoai_dai_loan"]);
export type Cultivar = z.infer<typeof cultivarSchema>;

export const CULTIVAR_LABELS: Record<Cultivar, string> = {
  xoai_keo: "Xoài Keo",
  xoai_dai_loan: "Xoài Đài Loan",
};

export const lotStatusSchema = z.enum([
  "draft",
  "syncing",
  "awaiting_qa",
  "graded",
  "partially_allocated",
  "fully_allocated",
  "closed",
]);
export type LotStatus = z.infer<typeof lotStatusSchema>;

export const LOT_STATUS_LABELS: Record<LotStatus, string> = {
  draft: "Bản nháp",
  syncing: "Đang đồng bộ",
  awaiting_qa: "Chờ kiểm định QA",
  graded: "Đã phân loại",
  partially_allocated: "Phân bổ một phần",
  fully_allocated: "Đã phân bổ đủ",
  closed: "Đã đóng lô",
};

export const gradingCardStatusSchema = z.enum([
  "draft",
  "signed",
  "superseded",
]);
export type GradingCardStatus = z.infer<typeof gradingCardStatusSchema>;

export const GRADING_CARD_STATUS_LABELS: Record<GradingCardStatus, string> = {
  draft: "Nháp chưa ký",
  signed: "Đã ký QA",
  superseded: "Đã thay thế",
};

export const specEvaluationStatusSchema = z.enum([
  "eligible",
  "awaiting_measurement",
  "ineligible",
]);
export type SpecEvaluationStatus = z.infer<typeof specEvaluationStatusSchema>;

export const SPEC_STATUS_LABELS: Record<SpecEvaluationStatus, string> = {
  eligible: "Đạt chuẩn",
  awaiting_measurement: "Chờ đo thiết bị",
  ineligible: "Không đạt",
};

export const sourceTypeSchema = z.enum(["ai_vision", "instrument", "qa"]);
export type SourceType = z.infer<typeof sourceTypeSchema>;

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  ai_vision: "AI Vision",
  instrument: "Thiết bị đo",
  qa: "Kiểm định QA",
};

export const visualAssessmentSchema = z
  .object({
    source_type: sourceTypeSchema.optional().default("ai_vision"),
    model_version: z.string().optional(),
    surface_defect_pct: nullableNumericSchema.optional(),
    defect_rate_pct: nullableNumericSchema.optional(),
    color_index: z.string().nullable().optional(),
    color_stage: z.string().nullable().optional(),
    uniformity_grade: z.string().nullable().optional(),
    summary: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
  })
  .catchall(z.unknown());

export type VisualAssessment = z.infer<typeof visualAssessmentSchema>;

export const physicalMeasurementSchema = z
  .object({
    metric: z.string(),
    value: numericSchema,
    unit: z.string().default(""),
    source_type: sourceTypeSchema.optional().default("instrument"),
    device_id: z.string().nullable().optional(),
    sample_count: z.number().int().positive().nullable().optional(),
    measured_at: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
  })
  .catchall(z.unknown());

export type PhysicalMeasurement = z.infer<typeof physicalMeasurementSchema>;

export const factorySpecEvaluationSchema = z
  .object({
    line: z.string(),
    status: specEvaluationStatusSchema,
    reason: z.string().nullable().optional(),
    factory_code: z.string().optional(),
    factory_name: z.string().optional(),
    missing_metrics: z.array(z.string()).optional().default([]),
    min_brix: nullableNumericSchema.optional(),
  })
  .catchall(z.unknown());

export type FactorySpecEvaluation = z.infer<typeof factorySpecEvaluationSchema>;

export const gradingCardReadSchema = z.object({
  id: z.string(),
  lot_id: z.string().optional(),
  revision: z.number().int().positive(),
  status: gradingCardStatusSchema,
  crates_sampled: z.number().int().nonnegative(),
  fruits_inspected: z.number().int().nonnegative(),
  low_sample_power: z.boolean(),
  visual_assessment: z.union([visualAssessmentSchema, z.null()]).optional(),
  physical_measurements: z
    .array(physicalMeasurementSchema)
    .optional()
    .default([]),
  factory_spec_evaluation: z
    .array(factorySpecEvaluationSchema)
    .optional()
    .default([]),
  reviewer_name: z.string().nullable().optional(),
  signed_at: z.string().nullable().optional(),
  card_sha256: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string().optional(),
});

export type GradingCardRead = z.infer<typeof gradingCardReadSchema>;

export const lotReadSchema = z.object({
  id: z.string(),
  lot_code: z.string(),
  public_ulid: z.string(),
  draft_id: z.string(),
  cultivar: cultivarSchema,
  farm_name: z.string(),
  province: z.string(),
  harvest_date: z.string(),
  declared_weight_kg: numericSchema,
  available_weight_kg: numericSchema,
  crates_total: z.number().int().nonnegative(),
  status: lotStatusSchema,
  latest_grading_card: gradingCardReadSchema.nullable().optional(),
  notes: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type LotRead = z.infer<typeof lotReadSchema>;

export const lotDetailReadSchema = lotReadSchema.extend({
  grading_cards: z.array(gradingCardReadSchema).optional(),
});

export type LotDetailRead = z.infer<typeof lotDetailReadSchema>;

export function createPaginatedSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    page_size: z.number().int().positive(),
  });
}

export const paginatedLotsSchema = createPaginatedSchema(lotReadSchema);
export type PaginatedLots = z.infer<typeof paginatedLotsSchema>;

export const createLotFormSchema = z.object({
  cultivar: cultivarSchema,
  farm_name: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập tên nhà vườn hoặc hợp tác xã (tối thiểu 2 ký tự).")
    .max(160, "Tên nhà vườn không vượt quá 160 ký tự."),
  province: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập tỉnh/thành vùng trồng.")
    .max(80, "Tên tỉnh không vượt quá 80 ký tự."),
  harvest_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày thu hoạch không hợp lệ (YYYY-MM-DD)."),
  declared_weight_kg: z
    .number({ error: "Vui lòng nhập khối lượng hợp lệ." })
    .positive("Khối lượng khai báo phải lớn hơn 0 kg.")
    .max(50000, "Khối lượng mỗi lô không vượt quá 50.000 kg."),
  crates_total: z
    .number({ error: "Vui lòng nhập số sọt hợp lệ." })
    .int("Số sọt phải là số nguyên.")
    .positive("Số sọt phải lớn hơn 0.")
    .max(5000, "Số sọt không vượt quá 5.000 sọt."),
  notes: z.string().trim().max(500, "Ghi chú không vượt quá 500 ký tự.").optional(),
});

export type CreateLotFormValues = z.infer<typeof createLotFormSchema>;

export interface CreateLotPayload extends CreateLotFormValues {
  draft_id: string;
  lot_code?: string;
}

export interface CreateGradingCardDraftPayload {
  crates_sampled: number;
  fruits_inspected: number;
  visual_assessment: VisualAssessment;
  physical_measurements: PhysicalMeasurement[];
  factory_spec_evaluation: FactorySpecEvaluation[];
}

export interface SignGradingCardPayload {
  reviewer_name: string;
}

export interface LotsListMeta<T> {
  data: T;
  isDemoFallback: boolean;
}
