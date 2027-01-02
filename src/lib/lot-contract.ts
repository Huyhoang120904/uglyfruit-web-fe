import { z } from "zod";
import { todayVn, vnIso } from "@/lib/vn-time";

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

export const ripenessSchema = z.enum(["soft_ripe", "firm"]);
export type Ripeness = z.infer<typeof ripenessSchema>;

export const RIPENESS_LABELS: Record<Ripeness, string> = {
  soft_ripe: "Chín mềm",
  firm: "Hườm, cứng",
};

export const lotStatusSchema = z.enum([
  "draft",
  "syncing",
  "awaiting_qa",
  "graded",
  "partially_allocated",
  "fully_allocated",
  "closed",
  "cancelled",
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
  cancelled: "Đã huỷ",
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

export const sourceTypeSchema = z.enum(["ai_vision", "instrument", "qa", "grower"]);
export type SourceType = z.infer<typeof sourceTypeSchema>;

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  ai_vision: "AI Vision",
  instrument: "Thiết bị đo",
  qa: "Kiểm định QA",
  grower: "Vựa/HTX tự khai",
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
  drafted_by_role: z.string().nullable().optional(),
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
  factory_id: z.string().nullable().optional(),
  factory_name: z.string().nullable().optional(),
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
  ripeness: ripenessSchema.nullable().optional(),
  harvested_at: z.string().nullable().optional(),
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

/** Lô chưa được chốt cho xưởng nào thì vựa còn sửa hoặc huỷ được; khớp quy tắc backend. */
export function isLotEditable(lot: LotRead): boolean {
  return (
    ["draft", "syncing", "awaiting_qa", "graded"].includes(lot.status) &&
    lot.available_weight_kg === lot.declared_weight_kg
  );
}

export const lotDetailReadSchema = lotReadSchema.extend({
  grading_cards: z.array(gradingCardReadSchema).optional(),
});

export type LotDetailRead = z.infer<typeof lotDetailReadSchema>;

export const paginatedLotsSchema = z.object({
  items: z.array(lotReadSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
});

export type PaginatedLots = z.infer<typeof paginatedLotsSchema>;

export const healthReadySchema = z.object({
  status: z.string(),
  database: z.string().optional(),
  latency_ms: z.number().optional(),
});

export type HealthReadyResponse = z.infer<typeof healthReadySchema>;

/** Lệch đồng hồ tối đa cho phép, khớp quy tắc của backend. */
const HARVESTED_AT_SKEW_MS = 5 * 60 * 1000;

function hasCutFields(
  value: unknown,
): value is { harvest_date: string; cut_time: string } {
  const fields = value as { harvest_date?: unknown; cut_time?: unknown } | null;
  return (
    typeof fields?.harvest_date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(fields.harvest_date) &&
    typeof fields.cut_time === "string"
  );
}

const lotFormFieldsSchema = z.object({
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
  ripeness: ripenessSchema.optional(),
  cut_time: z.string(),
});

/** Lô cũ thiếu độ chín hoặc giờ cắt thì khi sửa không bắt buộc bổ sung. */
export function lotFormSchema(lot?: LotRead) {
  const requireRipeness = !lot || Boolean(lot.ripeness);
  const requireCutTime = !lot || Boolean(lot.harvested_at);

  return lotFormFieldsSchema
    .refine((v) => !requireRipeness || Boolean(v.ripeness), {
      path: ["ripeness"],
      message: "Vui lòng chọn độ chín.",
    })
    // Giờ cắt chỉ bắt buộc khi ngày thu hoạch là hôm nay hoặc đã qua.
    .refine(
      (v) => !requireCutTime || v.harvest_date > todayVn() || v.cut_time !== "",
      {
        path: ["cut_time"],
        message: "Vui lòng nhập giờ cắt.",
        when: ({ value }) => hasCutFields(value),
      },
    )
    .refine(
    (v) =>
      v.harvest_date > todayVn() ||
      v.cut_time === "" ||
      Date.parse(vnIso(v.harvest_date, v.cut_time)) <=
        Date.now() + HARVESTED_AT_SKEW_MS,
    {
      path: ["cut_time"],
      message: "Giờ cắt không được ở tương lai (giờ Việt Nam).",
      when: ({ value }) => hasCutFields(value),
    },
  );
}

export type CreateLotFormValues = z.infer<typeof lotFormFieldsSchema>;
