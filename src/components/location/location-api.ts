import { z } from "zod";
import { fetchClient } from "@/lib/fetch-client";

export const provinceSchema = z.object({
  code: z.string(),
  name: z.string(),
  full_name: z.string(),
  name_en: z.string(),
  codename: z.string(),
  ward_count: z.number().int().nonnegative(),
});

export type ProvinceOption = z.infer<typeof provinceSchema>;

export const wardSchema = z.object({
  code: z.string(),
  province_code: z.string(),
  name: z.string(),
  full_name: z.string(),
  name_en: z.string(),
  codename: z.string(),
});

export type WardOption = z.infer<typeof wardSchema>;

export const reverseGeocodeSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  in_vietnam_bounds: z.boolean(),
  provider: z.enum(["nominatim_osm", "offline_fallback"]),
  display_name: z.string().nullable().optional(),
  province: provinceSchema.nullable().optional(),
  ward: wardSchema.nullable().optional(),
  address_detail: z.string().nullable().optional(),
  raw_province: z.string().nullable().optional(),
  raw_ward: z.string().nullable().optional(),
  warning: z.string().nullable().optional(),
});

export type ReverseGeocodeResult = z.infer<typeof reverseGeocodeSchema>;

export function normalizeVnText(input: string): string {
  return input
    .replaceAll("đ", "d")
    .replaceAll("Đ", "D")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[.,\-_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isCoordsInVietnam(lat: number, lng: number): boolean {
  return lat >= 7.5 && lat <= 24.0 && lng >= 101.5 && lng <= 115.0;
}

export async function fetchProvinces(): Promise<ProvinceOption[]> {
  const raw = await fetchClient.get<unknown>("/locations/provinces", {
    skipAuth: true,
  });
  return z.array(provinceSchema).parse(raw);
}

export async function fetchWardsByProvinceCode(
  provinceCode: string,
): Promise<WardOption[]> {
  const raw = await fetchClient.get<unknown>(
    `/locations/provinces/${encodeURIComponent(provinceCode)}/wards`,
    { skipAuth: true },
  );
  return z.array(wardSchema).parse(raw);
}

export async function reverseGeocodeCoords(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeResult> {
  const raw = await fetchClient.get<unknown>("/locations/reverse", {
    query: { lat, lng },
    timeoutMs: 10000,
    cache: "no-store",
  });
  return reverseGeocodeSchema.parse(raw);
}
