import { z } from "zod";
import {
  demandStatusSchema,
  numberSchema,
  processTypeSchema,
} from "@/lib/demand-contract";
import { cultivarSchema, ripenessSchema } from "@/lib/lot-contract";

export const qualityStatusSchema = z.enum(["pass", "awaiting", "fail"]);
export type QualityStatus = z.infer<typeof qualityStatusSchema>;

export const QUALITY_LABELS: Record<QualityStatus, string> = {
  pass: "Đạt",
  awaiting: "Chờ KCS kiểm",
  fail: "Không đạt",
};

export const qualitySchema = z.object({
  status: qualityStatusSchema,
  reasons: z.array(z.string()),
  warnings: z.array(z.string()),
});
export type Quality = z.infer<typeof qualitySchema>;

export const lotBriefSchema = z.object({
  id: z.string(),
  lot_code: z.string(),
  cultivar: cultivarSchema,
  ripeness: ripenessSchema.nullable(),
  farm_name: z.string(),
  province: z.string(),
  harvest_date: z.string(),
  harvested_at: z.string().nullable(),
  crates_total: z.number().int().nonnegative(),
});
export type LotBrief = z.infer<typeof lotBriefSchema>;

export const offerStatusSchema = z.enum([
  "invited",
  "offered",
  "confirmed",
  "declined",
  "withdrawn",
  "voided",
  "expired",
]);
export type OfferStatus = z.infer<typeof offerStatusSchema>;

export const offerActionSchema = z.enum([
  "accept",
  "confirm",
  "decline",
  "withdraw",
]);
export type OfferAction = z.infer<typeof offerActionSchema>;

export const lotMatchSchema = z.object({
  lot: lotBriefSchema,
  weight_kg: numberSchema,
  distance_km: numberSchema.nullable(),
  quality: qualitySchema,
  offer: z.object({ id: z.string(), status: offerStatusSchema }).nullable(),
});
export type LotMatch = z.infer<typeof lotMatchSchema>;
export const lotMatchesSchema = z.array(lotMatchSchema);

/** Số lô tối đa API trả về cho một nhu cầu. */
export const MATCH_LIMIT = 100;

export const offerReadSchema = z.object({
  id: z.string(),
  status: offerStatusSchema,
  initiated_by: z.enum(["grower", "factory"]),
  closed_reason: z.string().nullable(),
  demand: z.object({
    id: z.string(),
    demand_code: z.string(),
    factory_id: z.string(),
    factory_name: z.string(),
    factory_province: z.string(),
    process_type: processTypeSchema,
    receiving_date: z.string(),
    window_start: z.string().nullable(),
    window_end: z.string().nullable(),
    respond_by: z.string().nullable(),
    status: demandStatusSchema,
  }),
  lot: lotBriefSchema,
  weight_kg: numberSchema,
  unit_price_vnd_kg: numberSchema,
  total_value_vnd: numberSchema,
  distance_km: numberSchema.nullable(),
  quality: qualitySchema,
  allowed_actions: z.array(offerActionSchema),
  confirmed_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type OfferRead = z.infer<typeof offerReadSchema>;

export const paginatedOffersSchema = z.object({
  items: z.array(offerReadSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
});
export type PaginatedOffers = z.infer<typeof paginatedOffersSchema>;

export const OFFER_GROUPS = ["open", "confirmed", "closed"] as const;
export type OfferGroup = (typeof OFFER_GROUPS)[number];

export const OFFER_GROUP_LABELS: Record<OfferGroup, string> = {
  open: "Đang chờ",
  confirmed: "Đã chốt",
  closed: "Đã đóng",
};

const CLOSED_REASON_LABELS: Record<string, string> = {
  lot_changed: "Thông tin lô đã được sửa.",
  lot_cancelled: "Lô đã bị huỷ.",
  lot_taken: "Lô đã được chốt cho nhu cầu khác.",
  demand_changed: "Xưởng đã đổi điều kiện của nhu cầu.",
  demand_closed: "Xưởng đã đóng hoặc huỷ nhu cầu.",
};

export function describeClosedReason(reason: string | null): string | null {
  return reason ? (CLOSED_REASON_LABELS[reason] ?? null) : null;
}

/** Người đang đọc: vựa, xưởng, hoặc người chỉ xem (admin). */
export type OfferAudience = "grower" | "factory" | "observer";

type OfferTone = "ok" | "warn" | "err" | "info" | "neutral";

/** Trạng thái bằng lời, theo người đang đọc. */
export function describeOfferState(
  status: OfferStatus,
  quality: QualityStatus,
  audience: OfferAudience,
): { text: string; tone: OfferTone } {
  switch (status) {
    case "invited":
      return audience === "grower"
        ? { text: "Xưởng mời, chờ bạn trả lời", tone: "warn" }
        : { text: "Đã mời, chờ nhà vườn trả lời", tone: "info" };
    case "offered":
      if (quality === "awaiting") return { text: "Chờ KCS kiểm", tone: "warn" };
      if (quality === "fail") return { text: "Chất lượng không đạt", tone: "err" };
      return audience === "factory"
        ? { text: "Chờ bạn chốt", tone: "warn" }
        : { text: "Chờ xưởng chốt", tone: "info" };
    case "confirmed":
      return { text: "Đã chốt nguyên lô", tone: "ok" };
    case "declined":
      return { text: "Đã từ chối", tone: "err" };
    case "withdrawn":
      return { text: "Đã rút lại", tone: "neutral" };
    case "voided":
      return { text: "Tự huỷ", tone: "neutral" };
    case "expired":
      return { text: "Đã hết hạn", tone: "neutral" };
  }
}
