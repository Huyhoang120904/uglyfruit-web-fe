import { z } from "zod";
import { apiClient, isNetworkUnreachable } from "@/lib/api-client";
import { env } from "@/lib/env";

export const healthReadySchema = z.object({
  status: z.string(),
  database: z.string().optional(),
  latency_ms: z.number().optional(),
});

export type HealthReadyResponse = z.infer<typeof healthReadySchema>;

export interface BackendHealthResult {
  connected: boolean;
  status: "connected" | "degraded" | "offline";
  database: string;
  latencyMs: number | null;
  checkedAt: string;
}

export async function fetchBackendHealth(
  signal?: AbortSignal,
): Promise<BackendHealthResult> {
  const checkedAt = new Date().toISOString();
  try {
    const raw = await apiClient.get<unknown>("/health/ready", {
      baseUrl: env.NEXT_PUBLIC_API_ORIGIN,
      timeoutMs: 2500,
      signal,
      cache: "no-store",
    });
    const parsed = healthReadySchema.safeParse(raw);
    if (!parsed.success) {
      return {
        connected: true,
        status: "degraded",
        database: "unknown",
        latencyMs: null,
        checkedAt,
      };
    }

    const ok = parsed.data.status === "ok";
    return {
      connected: true,
      status: ok ? "connected" : "degraded",
      database: parsed.data.database ?? (ok ? "connected" : "unknown"),
      latencyMs: parsed.data.latency_ms ?? null,
      checkedAt,
    };
  } catch (error) {
    return {
      connected: false,
      status: isNetworkUnreachable(error) ? "offline" : "degraded",
      database: "disconnected",
      latencyMs: null,
      checkedAt,
    };
  }
}
