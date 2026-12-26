import { env } from "@/lib/env";
import { nativeFetch } from "@/lib/fetch-client";
import { isLotPureeReady } from "@/components/lot-freshness";
import {
  healthReadySchema,
  paginatedLotsSchema,
  type LandingSnapshot,
} from "@/app/_schemas";

export async function fetchLandingSnapshot(): Promise<LandingSnapshot> {
  const isBrowser = typeof window !== "undefined";
  let apiConnected = false;
  let latencyMs: number | null = null;

  if (!isBrowser) {
    try {
      const healthRaw = await nativeFetch<unknown>("/health/ready", {
        baseUrl: env.API_INTERNAL_URL,
        timeoutMs: 2500,
        cache: "no-store",
      });
      const parsed = healthReadySchema.safeParse(healthRaw);
      if (parsed.success && parsed.data.status === "ok") {
        apiConnected = true;
        latencyMs = parsed.data.latency_ms ?? null;
      }
    } catch {
      apiConnected = false;
    }
  }

  try {
    const rawLots = await nativeFetch<unknown>("/lots", {
      query: { page: 1, page_size: 25 },
      timeoutMs: 3000,
      cache: "no-store",
    });
    const parsedLots = paginatedLotsSchema.parse(rawLots);
    const items = parsedLots.items;

    return {
      apiConnected: isBrowser ? true : apiConnected || true,
      latencyMs,
      totalLots: parsedLots.total,
      totalDeclaredKg: items.reduce(
        (sum, lot) => sum + lot.declared_weight_kg,
        0,
      ),
      signedCardsCount: items.filter(
        (lot) => lot.latest_grading_card?.status === "signed",
      ).length,
      pureeReadyCount: items.filter(isLotPureeReady).length,
      previewLots: items.slice(0, 3),
    };
  } catch {
    return {
      apiConnected,
      latencyMs,
      totalLots: 0,
      totalDeclaredKg: 0,
      signedCardsCount: 0,
      pureeReadyCount: 0,
      previewLots: [],
    };
  }
}
