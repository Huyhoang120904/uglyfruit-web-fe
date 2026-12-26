import { z } from "zod";
import {
  healthReadySchema,
  lotReadSchema,
  paginatedLotsSchema,
} from "@/lib/lot-contract";

export { healthReadySchema, lotReadSchema, paginatedLotsSchema };

export const landingSnapshotSchema = z.object({
  apiConnected: z.boolean(),
  latencyMs: z.number().nullable(),
  totalLots: z.number().int().nonnegative(),
  totalDeclaredKg: z.number().nonnegative(),
  signedCardsCount: z.number().int().nonnegative(),
  pureeReadyCount: z.number().int().nonnegative(),
  previewLots: z.array(lotReadSchema),
});

export type LandingSnapshot = z.infer<typeof landingSnapshotSchema>;

export const landingKeys = {
  all: ["landing"] as const,
  snapshot: () => [...landingKeys.all, "snapshot"] as const,
};
