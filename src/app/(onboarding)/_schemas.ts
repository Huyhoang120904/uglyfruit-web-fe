import { z } from "zod";
import {
  membershipSummarySchema,
  organizationSummarySchema,
  userReadSchema,
} from "@/app/(auth)/_schemas";

export const onboardingFlowSchema = z.enum([
  "grower_collection_point",
  "factory_profile",
  "profile_only",
]);

export const receivingWindowSchema = z.object({
  day_range: z.string().trim().min(1, "Nhập khung ngày nhận.").max(40),
  start: z.string().regex(/^\d{2}:\d{2}$/, "Định dạng HH:MM"),
  end: z.string().regex(/^\d{2}:\d{2}$/, "Định dạng HH:MM"),
  note: z.string().max(160).nullable().optional(),
});

export type ReceivingWindow = z.infer<typeof receivingWindowSchema>;

export const collectionPointSummarySchema = z.object({
  id: z.string(),
  organization_id: z.string(),
  point_code: z.string(),
  name: z.string(),
  point_type: z.enum(["vua", "htx", "farm", "aggregation_hub"]),
  province: z.string(),
  district: z.string().nullable().optional(),
  commune: z.string(),
  address_detail: z.string().nullable().optional(),
  geo_lat: z.number(),
  geo_lng: z.number(),
  contact_name: z.string().nullable().optional(),
  contact_phone: z.string().nullable().optional(),
  truck_2t_accessible: z.boolean().nullable().optional(),
  max_truck_tonnage: z.number().nullable().optional(),
  narrow_alley_flag: z.boolean(),
  feeder_transfer_required: z.boolean(),
  estimated_feeder_cost_vnd: z.number().nullable().optional(),
  loading_notes: z.string().nullable().optional(),
  establishment_code: z.string().nullable().optional(),
  holdback_required: z.boolean(),
  is_active: z.boolean(),
});

export const factorySummarySchema = z.object({
  id: z.string(),
  organization_id: z.string(),
  factory_code: z.string(),
  name: z.string(),
  province: z.string(),
  district: z.string().nullable().optional(),
  commune: z.string().nullable().optional(),
  address_detail: z.string().nullable().optional(),
  geo_lat: z.number(),
  geo_lng: z.number(),
  process_types: z.array(
    z.enum(["puree", "juice", "dried", "frozen", "fresh_cut"]),
  ),
  accepted_cultivars: z.array(z.enum(["xoai_keo", "xoai_dai_loan"])),
  receiving_windows: z.array(receivingWindowSchema),
  crate_exchange_supported: z.boolean().nullable().optional(),
  crate_exchange_terms: z.string().nullable().optional(),
  accepts_per_lot_receiving: z.boolean().nullable().optional(),
  max_harvest_to_receiving_hours: z.number().nullable().optional(),
  establishment_code: z.string().nullable().optional(),
  contact_name: z.string().nullable().optional(),
  contact_phone: z.string().nullable().optional(),
  is_active: z.boolean(),
});

export const onboardingStatusSchema = z.object({
  user: userReadSchema,
  onboarding_completed: z.boolean(),
  required_flow: onboardingFlowSchema,
  organization: organizationSummarySchema.nullable().optional(),
  membership: membershipSummarySchema.nullable().optional(),
  collection_point: collectionPointSummarySchema.nullable().optional(),
  factory: factorySummarySchema.nullable().optional(),
});

export type OnboardingStatus = z.infer<typeof onboardingStatusSchema>;

export type TriStateBool = "unknown" | "yes" | "no";

export function boolToTriState(value: boolean | null | undefined): TriStateBool {
  if (value === true) return "yes";
  if (value === false) return "no";
  return "unknown";
}

export function triStateToBool(value: TriStateBool): boolean | null {
  if (value === "yes") return true;
  if (value === "no") return false;
  return null;
}

export function parseOptionalPositiveNumber(raw: string | undefined): number | null {
  if (!raw || raw.trim() === "") return null;
  const num = Number(raw.trim());
  return Number.isFinite(num) ? num : NaN;
}

export const growerOnboardingFormSchema = z.object({
  user_phone: z.string().trim().max(24).optional(),
  org_name: z
    .string()
    .trim()
    .min(2, "Nhập tên đơn vị / HTX / vựa (tối thiểu 2 ký tự).")
    .max(160),
  org_type: z.enum(["collection_point", "cooperative"]),
  tax_code: z.string().trim().max(32).optional(),
  establishment_code: z.string().trim().max(64).optional(),
  org_contact_phone: z.string().trim().max(24).optional(),
  org_address_detail: z.string().trim().max(500).optional(),
  province: z.string().trim().min(2, "Nhập tỉnh / thành phố.").max(80),
  commune: z.string().trim().min(2, "Nhập xã / phường (hiển thị công khai QR).").max(80),

  point_name: z
    .string()
    .trim()
    .min(2, "Nhập tên điểm gom / vựa (tối thiểu 2 ký tự).")
    .max(160),
  point_type: z.enum(["vua", "htx", "farm", "aggregation_hub"]),
  district: z.string().trim().max(80).optional(),
  point_address_detail: z.string().trim().max(500).optional(),
  geo_lat: z
    .string()
    .trim()
    .refine(
      (v) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= -90 && Number(v) <= 90,
      "Vĩ độ hợp lệ từ -90 đến 90.",
    ),
  geo_lng: z
    .string()
    .trim()
    .refine(
      (v) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= -180 && Number(v) <= 180,
      "Kinh độ hợp lệ từ -180 đến 180.",
    ),
  contact_name: z.string().trim().max(120).optional(),
  contact_phone: z.string().trim().max(24).optional(),
  truck_2t_accessible: z.enum(["unknown", "yes", "no"]),
  max_truck_tonnage: z
    .string()
    .trim()
    .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) > 0), {
      message: "Tải trọng tối đa phải > 0 tấn.",
    })
    .optional(),
  narrow_alley_flag: z.boolean(),
  feeder_transfer_required: z.boolean(),
  estimated_feeder_cost_vnd: z
    .string()
    .trim()
    .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0), {
      message: "Chi phí trung chuyển không được âm.",
    })
    .optional(),
  loading_notes: z.string().trim().max(1000).optional(),
});

export type GrowerOnboardingFormValues = z.infer<
  typeof growerOnboardingFormSchema
>;

export const factoryOnboardingFormSchema = z.object({
  user_phone: z.string().trim().max(24).optional(),
  org_name: z
    .string()
    .trim()
    .min(2, "Nhập tên pháp nhân nhà máy (tối thiểu 2 ký tự).")
    .max(160),
  tax_code: z.string().trim().max(32).optional(),
  establishment_code: z.string().trim().max(64).optional(),
  org_contact_phone: z.string().trim().max(24).optional(),
  org_address_detail: z.string().trim().max(500).optional(),
  province: z.string().trim().min(2, "Nhập tỉnh / thành phố.").max(80),
  commune: z.string().trim().max(80).optional(),

  factory_name: z
    .string()
    .trim()
    .min(2, "Nhập tên xưởng tiếp nhận (tối thiểu 2 ký tự).")
    .max(160),
  district: z.string().trim().max(80).optional(),
  factory_address_detail: z.string().trim().max(500).optional(),
  geo_lat: z
    .string()
    .trim()
    .refine(
      (v) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= -90 && Number(v) <= 90,
      "Vĩ độ hợp lệ từ -90 đến 90.",
    ),
  geo_lng: z
    .string()
    .trim()
    .refine(
      (v) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= -180 && Number(v) <= 180,
      "Kinh độ hợp lệ từ -180 đến 180.",
    ),
  process_types: z
    .array(z.enum(["puree", "juice", "dried", "frozen", "fresh_cut"]))
    .min(1, "Chọn ít nhất 1 dây chuyền chế biến."),
  accepted_cultivars: z
    .array(z.enum(["xoai_keo", "xoai_dai_loan"]))
    .min(1, "Chọn ít nhất 1 giống xoài tiếp nhận."),
  receiving_windows: z.array(receivingWindowSchema),
  crate_exchange_supported: z.enum(["unknown", "yes", "no"]),
  crate_exchange_terms: z.string().trim().max(500).optional(),
  accepts_per_lot_receiving: z.enum(["unknown", "yes", "no"]),
  max_harvest_to_receiving_hours: z
    .string()
    .trim()
    .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) > 0), {
      message: "Nếu nhập, số giờ tối đa phải > 0.",
    })
    .optional(),
  contact_name: z.string().trim().max(120).optional(),
  contact_phone: z.string().trim().max(24).optional(),
});

export type FactoryOnboardingFormValues = z.infer<
  typeof factoryOnboardingFormSchema
>;

export const profileOnboardingFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập họ tên (tối thiểu 2 ký tự).")
    .max(120),
  phone: z.string().trim().max(24).optional(),
});

export type ProfileOnboardingFormValues = z.infer<
  typeof profileOnboardingFormSchema
>;
