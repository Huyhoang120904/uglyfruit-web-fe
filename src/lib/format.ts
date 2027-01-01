import { formatDateOnly } from "@/lib/vn-time";

const numberFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 0,
});

const decimalOneFormatter = new Intl.NumberFormat("vi-VN", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatKg(value: number): string {
  return `${numberFormatter.format(Math.round(value))} kg`;
}

export function formatTonnes(kg: number): string {
  return `${decimalOneFormatter.format(kg / 1000)} tấn`;
}

export function formatVnd(value: number): string {
  return currencyFormatter.format(value);
}

export function formatBrix(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Chưa đo";
  }
  return `${decimalOneFormatter.format(value)} °Brix`;
}

export function formatFirmness(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Chưa đo";
  }
  return `${decimalOneFormatter.format(value)} kg/cm²`;
}

export function formatDateVi(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  // Ngày không kèm giờ mà qua Date sẽ lệch một ngày ở múi giờ phía tây.
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return formatDateOnly(isoDate);
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return dateFormatter.format(parsed);
}

export function formatDateTimeVi(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return dateTimeFormatter.format(parsed);
}

export function formatShortHash(hash: string | null | undefined): string {
  if (!hash) return "Chưa ký";
  if (hash.length <= 16) return hash;
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}
