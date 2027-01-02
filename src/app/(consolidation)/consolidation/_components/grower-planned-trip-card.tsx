"use client";

import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Lock,
  Send,
} from "lucide-react";
import { InlineAlert } from "@/components/inline-alert";
import { ProposeTripDialog } from "@/components/trips/propose-trip-dialog";
import { Button } from "@/components/ui/button";
import { formatKg, formatVnd } from "@/lib/format";
import type { TripRead } from "@/lib/trip-contract";
import { cn } from "@/lib/utils";
import { formatDateOnly, resolvePlannedStopTimes } from "@/lib/vn-time";
import type { PlannedTrip } from "@/app/(consolidation)/_schemas";

function isDestinationStop(stopType: string): boolean {
  return stopType === "destination" || stopType === "factory_dropoff";
}

function isPassingStatus(status: string): boolean {
  const normalized = status.toLowerCase();
  return normalized === "pass" || normalized === "ok";
}

export function GrowerPlannedTripCard({
  trip,
  factoryId,
  factoryName,
  receivingDate,
  targetArrivalTime,
  onTripProposed,
  onPlanOutdated,
}: {
  trip: PlannedTrip;
  factoryId: string;
  factoryName: string;
  receivingDate: string;
  targetArrivalTime: string;
  onTripProposed: (created: TripRead) => void;
  onPlanOutdated: () => void;
}) {
  const [proposeOpen, setProposeOpen] = useState(false);

  const stopTimes = resolvePlannedStopTimes(
    trip.stops,
    receivingDate,
    targetArrivalTime,
  );
  const pickupStops = trip.stops
    .map((stop, idx) => ({ stop, time: stopTimes[idx] }))
    .filter(({ stop }) => !isDestinationStop(stop.stop_type));

  const ownStops = pickupStops.filter(({ stop }) => stop.is_own);
  const ownLotCodes = new Set(
    ownStops
      .map(({ stop }) => stop.lot_code)
      .filter((code): code is string => Boolean(code)),
  );
  const ownAllocations =
    ownLotCodes.size > 0
      ? trip.allocations.filter((row) => ownLotCodes.has(row.lot_code))
      : trip.allocations;

  const ownAllocatedVnd = ownAllocations.reduce(
    (sum, row) => sum + row.allocated_freight_vnd,
    0,
  );
  const ownSoloVnd = ownAllocations.reduce(
    (sum, row) => sum + row.solo_cost_vnd,
    0,
  );

  const nonPassingChecks = trip.constraint_checks.filter(
    (chk) =>
      !isPassingStatus(chk.status) &&
      !(trip.peak_hour_ban_warning && chk.code === "peak_hour_truck_ban"),
  );
  const exceedsSoftRipe = trip.stacking_status === "exceeds_soft_ripe_limit";
  const hasCrateCheckInFailed = nonPassingChecks.some(
    (chk) =>
      chk.code.toLowerCase().includes("crate") ||
      chk.code.toLowerCase().includes("stack") ||
      chk.code.toLowerCase().includes("soft"),
  );

  const canPropose =
    trip.can_confirm &&
    ownStops.length > 0 &&
    trip.offer_ids.length > 0 &&
    Boolean(factoryId && receivingDate);

  const singleOwnPickupLabel =
    ownStops.length === 1 ? (ownStops[0]?.time?.etaLabel ?? "--:--") : null;

  const tollNote =
    trip.estimated_toll_vnd === null || trip.estimated_toll_vnd === undefined
      ? "Ước tính, chưa gồm phí BOT"
      : "Ước tính";

  return (
    <article
      aria-label={`Chuyến ngày ${formatDateOnly(receivingDate)} đến ${factoryName}`}
      className="space-y-3 rounded-xl border border-border bg-card p-3.5"
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
        <div className="min-w-0">
          <h3 className="font-heading text-base font-semibold text-heading">
            Chuyến ngày {formatDateOnly(receivingDate)}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {factoryName} ·{" "}
            <span className="font-mono text-[11px]">{trip.trip_code}</span>
          </p>
        </div>

        {canPropose ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setProposeOpen(true)}
            className="h-8.5 gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Send className="size-3.5" aria-hidden="true" />
            Đề xuất chuyến
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled
            className="h-8.5 rounded-md px-2.5 text-xs font-medium"
          >
            <Lock className="size-3.5" aria-hidden="true" />
            Không thể đề xuất
          </Button>
        )}
      </header>

      <dl className="grid grid-cols-1 gap-2.5 rounded-lg border border-border-subtle bg-surface-subtle p-3 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Giờ đến xưởng dự kiến
          </dt>
          <dd className="mt-0.5 font-mono text-[13px] font-semibold text-heading tabular-nums">
            {targetArrivalTime}
          </dd>
        </div>

        {singleOwnPickupLabel ? (
          <div>
            <dt className="text-[11px] text-muted-foreground">
              Giờ đón tại điểm của bạn
            </dt>
            <dd className="mt-0.5 font-mono text-[13px] font-semibold text-accent-ink tabular-nums">
              {singleOwnPickupLabel}
            </dd>
          </div>
        ) : null}

        <div className="sm:col-span-2">
          <dt className="text-[11px] text-muted-foreground">
            Cước của bạn so với đi riêng
          </dt>
          <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
            <span className="font-mono text-sm font-bold text-heading">
              {formatVnd(ownAllocatedVnd)}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              (đi riêng: {formatVnd(ownSoloVnd)})
            </span>
            <span className="text-[11px] text-muted-foreground">· {tollNote}</span>
          </dd>
        </div>
      </dl>

      {exceedsSoftRipe && !hasCrateCheckInFailed ? (
        <InlineAlert tone="err" title="Vượt giới hạn sọt chín mềm">
          Chuyến có {trip.total_crates}/{trip.crate_limit} sọt. Vui lòng bỏ bớt
          lô để đáp ứng trần xếp tầng.
        </InlineAlert>
      ) : null}

      {trip.peak_hour_ban_warning ? (
        <InlineAlert tone="warn" title="Cảnh báo giờ cấm tải">
          {trip.peak_hour_ban_warning}
        </InlineAlert>
      ) : null}

      {nonPassingChecks.length > 0 ? (
        <div className="space-y-1.5">
          {nonPassingChecks.map((chk) => {
            const isErr = ["fail", "blocked", "error"].includes(
              chk.status.toLowerCase(),
            );
            return (
              <div
                key={chk.code}
                role={isErr ? "alert" : "status"}
                className={cn(
                  "flex items-start gap-2 rounded-md border px-3 py-2 text-xs",
                  isErr
                    ? "border-status-err-border bg-status-err-bg text-status-err"
                    : "border-status-warn-border bg-status-warn-bg text-status-warn",
                )}
              >
                {isErr ? (
                  <AlertOctagon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold">{chk.label}</p>
                  <p className="mt-0.5 text-foreground">{chk.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-heading">
          Các lô trên chuyến ({pickupStops.length})
        </p>
        <ul className="space-y-1.5">
          {pickupStops.map(({ stop, time }) => (
            <li
              key={`${stop.sequence}-${stop.lot_code ?? stop.label}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-card px-3 py-2 text-xs"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-heading">{stop.label}</span>
                  {stop.is_own ? (
                    <span className="rounded border border-status-ok-border bg-status-ok-bg px-1.5 py-0.5 text-[10px] font-medium text-status-ok">
                      Của bạn
                    </span>
                  ) : (
                    <span className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      Nhà vườn khác
                    </span>
                  )}
                </div>
                <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                  {stop.lot_code ?? ""}
                  {ownStops.length > 1 && stop.is_own && time?.etaLabel
                    ? ` · Đón ${time.etaLabel}`
                    : ""}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-heading tabular-nums">
                {formatKg(stop.net_weight_kg)} · {stop.crates} sọt
              </span>
            </li>
          ))}
        </ul>
      </div>

      {canPropose ? (
        <ProposeTripDialog
          open={proposeOpen}
          onOpenChange={setProposeOpen}
          trip={trip}
          factoryId={factoryId}
          factoryName={factoryName}
          receivingDate={receivingDate}
          targetArrivalTime={targetArrivalTime}
          onSuccess={onTripProposed}
          onStaleError={onPlanOutdated}
        />
      ) : null}
    </article>
  );
}
