import { z } from "zod";
import { cultivarSchema, ripenessSchema } from "@/lib/lot-contract";
import { isoToVnInput, todayVn, vnIso } from "@/lib/vn-time";

export const processTypeSchema = z.enum([
  "puree",
  "juice",
  "dried",
  "frozen",
  "fresh_cut",
]);
export type ProcessType = z.infer<typeof processTypeSchema>;

export const PROCESS_TYPE_LABELS: Record<ProcessType, string> = {
  puree: "Puree",
  juice: "Nước ép",
  dried: "Sấy dẻo",
  frozen: "Cấp đông",
  fresh_cut: "Cắt tươi",
};

export const demandStatusSchema = z.enum(["open", "closed", "cancelled"]);
export type DemandStatus = z.infer<typeof demandStatusSchema>;

export const DEMAND_STATUS_LABELS: Record<DemandStatus, string> = {
  open: "Đang mở",
  closed: "Đã đóng",
  cancelled: "Đã huỷ",
};

export const numberSchema = z
  .union([z.number(), z.string()])
  .transform((value) => Number(value))
  .refine((value) => Number.isFinite(value), {
    message: "Giá trị số không hợp lệ",
  });

export const demandReadSchema = z.object({
  id: z.string(),
  demand_code: z.string(),
  factory_id: z.string(),
  factory_name: z.string(),
  factory_code: z.string(),
  factory_province: z.string(),
  created_by_user_id: z.string().nullable(),
  cultivar: cultivarSchema,
  process_type: processTypeSchema,
  quantity_kg: numberSchema,
  quantity_tolerance_pct: numberSchema,
  receiving_date: z.string(),
  window_start: z.string().nullable(),
  window_end: z.string().nullable(),
  price_vnd_kg: numberSchema,
  respond_by: z.string().nullable(),
  accepted_ripeness: z.array(ripenessSchema),
  min_brix: numberSchema.nullable(),
  max_defect_pct: numberSchema.nullable(),
  notes: z.string().nullable(),
  status: demandStatusSchema,
  is_expired: z.boolean(),
  confirmed_kg: numberSchema,
  remaining_kg: numberSchema,
  created_at: z.string(),
  updated_at: z.string(),
});
export type DemandRead = z.infer<typeof demandReadSchema>;

/** Xưởng mà tài khoản được đăng nhu cầu, kèm giống và dây chuyền xưởng nhận. */
export const demandFactoryOptionsSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    province: z.string(),
    process_types: z.array(processTypeSchema),
    accepted_cultivars: z.array(cultivarSchema),
  }),
);
export type DemandFactoryOption = z.infer<
  typeof demandFactoryOptionsSchema
>[number];

export const paginatedDemandsSchema = z.object({
  items: z.array(demandReadSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
});
export type PaginatedDemands = z.infer<typeof paginatedDemandsSchema>;

/** Phần thân gửi lên API; `null` ở trường tuỳ chọn nghĩa là xoá giá trị. */
export interface DemandFields {
  cultivar: z.infer<typeof cultivarSchema>;
  process_type: ProcessType;
  quantity_kg: number;
  quantity_tolerance_pct: number;
  receiving_date: string;
  window_start: string | null;
  window_end: string | null;
  price_vnd_kg: number;
  respond_by: string | null;
  accepted_ripeness: z.infer<typeof ripenessSchema>[];
  min_brix: number | null;
  max_defect_pct: number | null;
  notes: string | null;
}

export type CreateDemandPayload = Partial<DemandFields> & {
  factory_id?: string;
};
export type UpdateDemandPayload = Partial<DemandFields>;

function isNumberWithin(
  raw: string,
  { min, max, decimals }: { min: number; max: number; decimals: number },
): boolean {
  const value = Number(raw);
  const fraction = raw.split(".")[1] ?? "";
  return (
    raw.trim() !== "" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max &&
    fraction.length <= decimals
  );
}

function requiredNumber(
  range: { min: number; max: number; decimals: number },
  message: string,
) {
  return z.string().refine((raw) => isNumberWithin(raw, range), { message });
}

function optionalNumber(
  range: { min: number; max: number; decimals: number },
  message: string,
) {
  return z
    .string()
    .refine((raw) => raw === "" || isNumberWithin(raw, range), { message });
}

/**
 * Schema của form đăng / sửa nhu cầu. Khi sửa (`original`), các mốc thời gian chỉ
 * bị kiểm tra "không được ở quá khứ" nếu người dùng thay đổi chúng.
 */
export function demandFormSchema({
  original,
  requireFactory,
}: {
  original: DemandRead | null;
  requireFactory: boolean;
}) {
  return z
    .object({
      factory_id: z
        .string()
        .refine((v) => !requireFactory || v !== "", "Vui lòng chọn nhà máy."),
      cultivar: z.enum(cultivarSchema.options, {
        error: "Vui lòng chọn giống xoài.",
      }),
      process_type: z.enum(processTypeSchema.options, {
        error: "Vui lòng chọn dây chuyền.",
      }),
      quantity_kg: requiredNumber(
        { min: 0.01, max: 99_999_999.99, decimals: 2 },
        "Khối lượng phải lớn hơn 0 kg (tối đa 2 số lẻ).",
      ),
      quantity_tolerance_pct: requiredNumber(
        { min: 0, max: 50, decimals: 2 },
        "Dung sai từ 0 đến 50%.",
      ),
      receiving_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Vui lòng chọn ngày nhận.")
        .refine(
          (date) => date === original?.receiving_date || date >= todayVn(),
          "Ngày nhận phải từ hôm nay trở đi (giờ Việt Nam).",
        ),
      window_start: z.string(),
      window_end: z.string(),
      price_vnd_kg: requiredNumber(
        { min: 1, max: 999_999_999_999, decimals: 0 },
        "Giá là số nguyên lớn hơn 0 đồng.",
      ),
      respond_by: z
        .string()
        .refine(
          (local) =>
            local === "" ||
            local === isoToVnInput(original?.respond_by) ||
            Date.parse(vnIso(local.slice(0, 10), local.slice(11))) > Date.now(),
          "Hạn trả lời phải ở tương lai (giờ Việt Nam).",
        ),
      accepted_ripeness: z
        .array(ripenessSchema)
        .min(1, "Chọn ít nhất một độ chín."),
      min_brix: optionalNumber(
        { min: 0, max: 40, decimals: 1 },
        "°Brix từ 0 đến 40 (tối đa 1 số lẻ).",
      ),
      max_defect_pct: optionalNumber(
        { min: 0, max: 100, decimals: 2 },
        "Tỷ lệ lỗi từ 0 đến 100%.",
      ),
      notes: z.string().trim().max(1000, "Ghi chú không vượt quá 1000 ký tự."),
    })
    .superRefine((v, ctx) => {
      if (Boolean(v.window_start) !== Boolean(v.window_end)) {
        ctx.addIssue({
          code: "custom",
          path: [v.window_start ? "window_end" : "window_start"],
          message: "Nhập cả giờ bắt đầu và kết thúc, hoặc để trống cả hai.",
        });
      } else if (v.window_start && v.window_end <= v.window_start) {
        ctx.addIssue({
          code: "custom",
          path: ["window_end"],
          message: "Giờ kết thúc phải sau giờ bắt đầu.",
        });
      }
      if (v.respond_by && v.respond_by.slice(0, 10) > v.receiving_date) {
        ctx.addIssue({
          code: "custom",
          path: ["respond_by"],
          message: "Hạn trả lời không được sau ngày nhận.",
        });
      }
    });
}

export type DemandFormValues = z.infer<ReturnType<typeof demandFormSchema>>;

/** Giá trị form; form trống chỉ điền sẵn dung sai 10%, không điền ngưỡng chất lượng. */
export function toDemandFormValues(demand: DemandRead | null) {
  return {
    factory_id: demand?.factory_id ?? "",
    cultivar: demand?.cultivar,
    process_type: demand?.process_type,
    quantity_kg: demand ? String(demand.quantity_kg) : "",
    quantity_tolerance_pct: demand
      ? String(demand.quantity_tolerance_pct)
      : "10",
    receiving_date: demand?.receiving_date ?? "",
    window_start: demand?.window_start?.slice(0, 5) ?? "",
    window_end: demand?.window_end?.slice(0, 5) ?? "",
    price_vnd_kg: demand ? String(demand.price_vnd_kg) : "",
    respond_by: isoToVnInput(demand?.respond_by),
    accepted_ripeness: demand?.accepted_ripeness ?? [],
    min_brix: demand?.min_brix != null ? String(demand.min_brix) : "",
    max_defect_pct:
      demand?.max_defect_pct != null ? String(demand.max_defect_pct) : "",
    notes: demand?.notes ?? "",
  };
}

/** Điền lại từ nhu cầu cũ để đăng mới; ngày nhận và hạn trả lời phải chọn lại. */
export function toRepostFormValues(source: DemandRead) {
  return { ...toDemandFormValues(source), receiving_date: "", respond_by: "" };
}

function toDemandFields(values: DemandFormValues): DemandFields {
  const numberOrNull = (raw: string) => (raw === "" ? null : Number(raw));
  return {
    cultivar: values.cultivar,
    process_type: values.process_type,
    quantity_kg: Number(values.quantity_kg),
    quantity_tolerance_pct: Number(values.quantity_tolerance_pct),
    receiving_date: values.receiving_date,
    window_start: values.window_start || null,
    window_end: values.window_end || null,
    price_vnd_kg: Number(values.price_vnd_kg),
    respond_by: values.respond_by
      ? vnIso(values.respond_by.slice(0, 10), values.respond_by.slice(11))
      : null,
    accepted_ripeness: ripenessSchema.options.filter((option) =>
      values.accepted_ripeness.includes(option),
    ),
    min_brix: numberOrNull(values.min_brix),
    max_defect_pct: numberOrNull(values.max_defect_pct),
    notes: values.notes.trim() || null,
  };
}

export function toCreateDemandPayload(
  values: DemandFormValues,
): CreateDemandPayload {
  const entries = Object.entries(toDemandFields(values)).filter(
    ([, value]) => value !== null,
  );
  return {
    ...(Object.fromEntries(entries) as Partial<DemandFields>),
    factory_id: values.factory_id || undefined,
  };
}

/** Chỉ các trường đã đổi so với bản đang lưu; trường bị xoá được gửi là `null`. */
export function toUpdateDemandPayload(
  original: DemandRead,
  values: DemandFormValues,
): UpdateDemandPayload {
  // Đi qua cùng phép chuyển đổi để giây của `respond_by` không bị coi là thay đổi.
  const before = toDemandFields(
    toDemandFormValues(original) as DemandFormValues,
  );
  const after = toDemandFields(values);
  const changed = (Object.keys(after) as (keyof DemandFields)[]).filter(
    (key) => JSON.stringify(after[key]) !== JSON.stringify(before[key]),
  );
  return Object.fromEntries(
    changed.map((key) => [key, after[key]]),
  ) as UpdateDemandPayload;
}
