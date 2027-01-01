"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import {
  useCreateOffer,
  useDemandMatches,
} from "@/components/offers/offer-queries";
import { QualitySummary } from "@/components/offers/quality-summary";
import { StatusDot } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeApiError } from "@/lib/api-error";
import type { DemandRead } from "@/lib/demand-contract";
import { formatKg } from "@/lib/format";
import { CULTIVAR_LABELS, RIPENESS_LABELS } from "@/lib/lot-contract";
import {
  describeOfferState,
  MATCH_LIMIT,
  type OfferAudience,
} from "@/lib/offer-contract";
import { canRoleCreateLot, canRoleSendOffer } from "@/lib/roles";
import { formatDateOnly, formatTimeVn } from "@/lib/vn-time";
import { useCurrentUser } from "@/app/(auth)/_queries";

/** Lô thế nào thì khớp, viết từ đúng những gì nhu cầu ghi. */
function describeRequirement(demand: DemandRead): string {
  const ripeness = demand.accepted_ripeness
    .map((value) => RIPENESS_LABELS[value].toLowerCase())
    .join(" hoặc ");
  return `Lô cần là ${CULTIVAR_LABELS[demand.cultivar]}, độ chín ${ripeness}, thu hoạch không muộn hơn ${formatDateOnly(demand.receiving_date)}, chưa chốt cho xưởng nào (chờ kiểm định hoặc đã phân loại) và cả lô vừa phần xưởng còn cần (còn ${formatKg(demand.remaining_kg)}, dung sai ${demand.quantity_tolerance_pct.toLocaleString("vi-VN")}%). Xưởng có giới hạn số giờ từ lúc cắt đến lúc nhận thì lô phải kịp giờ đó.`;
}

/** Các lô khớp một nhu cầu; vựa bấm "Gửi chào", xưởng bấm "Mời chào". */
export function LotMatchList({
  demand,
  side,
}: {
  demand: DemandRead;
  side: "grower" | "factory";
}) {
  const { data: user } = useCurrentUser();
  const matchesQuery = useDemandMatches(demand.id);
  const createMutation = useCreateOffer();

  const canSend = canRoleSendOffer(user?.role, side);
  const audience: OfferAudience = user?.role === "admin" ? "observer" : side;
  const sendLabel = side === "grower" ? "Gửi chào" : "Mời chào";
  const matches = matchesQuery.data;

  if (matchesQuery.isLoading) {
    return (
      <div aria-busy="true" className="space-y-2">
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
    );
  }

  if (!matches) {
    return (
      <InlineAlert
        tone="err"
        title="Không thể tải lô phù hợp"
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => void matchesQuery.refetch()}
          >
            Thử lại
          </Button>
        }
      >
        {describeApiError(matchesQuery.error)}
      </InlineAlert>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border">
        <EmptyState
          title="Chưa có lô nào phù hợp"
          action={
            side === "grower" && canRoleCreateLot(user?.role) ? (
              <Button asChild variant="outline">
                <Link href="/grower">Khai báo lô</Link>
              </Button>
            ) : null
          }
        >
          {describeRequirement(demand)}
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {matches.map(({ lot, weight_kg, distance_km, quality, offer }) => {
          const state = offer
            ? describeOfferState(offer.status, quality.status, audience)
            : null;
          const isSending =
            createMutation.isPending &&
            createMutation.variables?.lot_id === lot.id;

          return (
            <li
              key={lot.id}
              className="space-y-2 rounded-lg border border-border p-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="font-mono text-[13px] font-semibold text-heading">
                  {lot.lot_code}
                </p>
                <p className="text-[13px] font-semibold text-heading tabular-nums">
                  {formatKg(weight_kg)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    · {lot.crates_total} sọt
                  </span>
                </p>
              </div>
              <div className="text-xs text-muted-foreground tabular-nums">
                <p>
                  {lot.farm_name}, {lot.province}
                  {distance_km === null
                    ? ""
                    : ` · cách xưởng ${distance_km.toLocaleString("vi-VN")} km`}
                </p>
                <p>
                  {CULTIVAR_LABELS[lot.cultivar]} ·{" "}
                  {lot.ripeness ? RIPENESS_LABELS[lot.ripeness] : "Chưa khai độ chín"}{" "}
                  · thu hoạch {formatDateOnly(lot.harvest_date)}
                  {lot.harvested_at
                    ? `, cắt lúc ${formatTimeVn(lot.harvested_at)}`
                    : ""}
                </p>
              </div>
              <QualitySummary quality={quality} />
              <div className="flex flex-wrap items-center justify-end gap-2">
                {state ? (
                  <>
                    <StatusDot tone={state.tone} className="mr-auto">
                      {state.text}
                    </StatusDot>
                    <Button asChild variant="outline">
                      <Link href={`/${side}/offers`}>Mở mục Chào giá</Link>
                    </Button>
                  </>
                ) : canSend ? (
                  <Button
                    type="button"
                    disabled={createMutation.isPending}
                    aria-label={`${sendLabel} lô ${lot.lot_code}`}
                    onClick={() =>
                      createMutation.mutate({
                        demand_id: demand.id,
                        lot_id: lot.id,
                      })
                    }
                  >
                    {isSending ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : null}
                    {sendLabel}
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {matches.length >= MATCH_LIMIT ? (
        <p className="text-xs text-muted-foreground">
          Chỉ hiển thị {MATCH_LIMIT} lô đầu tiên.
        </p>
      ) : null}
    </div>
  );
}
