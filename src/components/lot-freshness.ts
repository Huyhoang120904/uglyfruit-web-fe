import type { FactorySpecEvaluation, LotRead } from "@/lib/lot-contract";

export const FRESHNESS_WINDOW_HOURS = 36;
export const URGENT_THRESHOLD_HOURS = 12;

export interface FreshnessWindow {
  remainingHours: number;
  fillPct: number;
  tone: "ok" | "info" | "urgent";
  label: string;
}

export function computeFreshnessWindow(lot: LotRead): FreshnessWindow {
  const harvestMs = Date.parse(`${lot.harvest_date}T00:00:00Z`);
  const createdMs = Date.parse(lot.created_at);
  const referenceMs =
    Number.isFinite(harvestMs) && Number.isFinite(createdMs)
      ? Math.min(harvestMs, createdMs)
      : Number.isFinite(harvestMs)
        ? harvestMs
        : createdMs;
  const elapsedHours = Number.isFinite(referenceMs)
    ? Math.max(0, (Date.now() - referenceMs) / 3_600_000)
    : 8;
  const remainingHours = Math.max(
    4,
    Math.min(
      FRESHNESS_WINDOW_HOURS,
      Math.round(FRESHNESS_WINDOW_HOURS - elapsedHours),
    ),
  );

  const fillPct = Math.max(
    8,
    Math.min(100, Math.round((remainingHours / FRESHNESS_WINDOW_HOURS) * 100)),
  );

  if (remainingHours < URGENT_THRESHOLD_HOURS) {
    return {
      remainingHours,
      fillPct,
      tone: "urgent",
      label: `Gấp · ${remainingHours}h`,
    };
  }

  if (remainingHours <= 24) {
    return {
      remainingHours,
      fillPct,
      tone: "info",
      label: `Còn ${remainingHours}h`,
    };
  }

  return {
    remainingHours,
    fillPct,
    tone: "ok",
    label: `Còn ${remainingHours}h`,
  };
}

export type FactoryLineKey = "puree" | "juice" | "drying";

export function findFactoryLineSpec(
  lot: LotRead,
  lineKey: FactoryLineKey,
): FactorySpecEvaluation | null {
  const specs = lot.latest_grading_card?.factory_spec_evaluation ?? [];
  return (
    specs.find((spec) => {
      const normalized = `${spec.line} ${spec.factory_name ?? ""} ${spec.factory_code ?? ""}`.toLowerCase();
      if (lineKey === "puree") return normalized.includes("puree");
      if (lineKey === "juice") {
        return (
          normalized.includes("nước ép") ||
          normalized.includes("nuoc ep") ||
          normalized.includes("juice")
        );
      }
      return (
        normalized.includes("sấy") ||
        normalized.includes("say") ||
        normalized.includes("dry")
      );
    }) ?? null
  );
}

export function isLotPureeReady(lot: LotRead): boolean {
  return findFactoryLineSpec(lot, "puree")?.status === "eligible";
}

export function needsFirmnessMeasurement(lot: LotRead): boolean {
  const specs = lot.latest_grading_card?.factory_spec_evaluation ?? [];
  return specs.some((spec) => spec.status === "awaiting_measurement");
}

export function extractBrix(lot: LotRead): number | null {
  const measurements = lot.latest_grading_card?.physical_measurements ?? [];
  const item = measurements.find((m) => m.metric.toLowerCase().includes("brix"));
  return item ? item.value : null;
}

export function extractFirmness(lot: LotRead): number | null {
  const measurements = lot.latest_grading_card?.physical_measurements ?? [];
  const item = measurements.find(
    (m) =>
      m.metric.toLowerCase().includes("cứng") ||
      m.metric.toLowerCase().includes("firmness"),
  );
  return item ? item.value : null;
}

export function getShortSpecLabel(
  spec: FactorySpecEvaluation | null,
  lineKey: FactoryLineKey,
  lowSamplePower: boolean,
): string {
  if (!spec) return "Chờ phiếu";
  if (spec.status === "eligible") {
    return lineKey === "puree"
      ? "Puree: Đạt"
      : lineKey === "juice"
        ? "Nước ép: Đạt"
        : "Sấy dẻo: Đạt";
  }
  const reason = (spec.reason ?? "").toLowerCase();
  if (lowSamplePower || reason.includes("mẫu") || reason.includes("thiếu")) {
    return "Thiếu mẫu";
  }
  if (spec.status === "awaiting_measurement") {
    if (reason.includes("hạ giá")) return "Hạ giá 10%";
    return "Chờ đo độ cứng";
  }
  if (reason.includes("quá chín")) return "Quá chín";
  if (reason.includes("brix")) return "Dưới Brix";
  return "Không đạt";
}
