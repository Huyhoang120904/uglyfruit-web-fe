"use client";

import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";
import { InlineAlert } from "@/components/inline-alert";
import { useCreateTrip } from "@/components/trips/trip-queries";
import { Button } from "@/components/ui/button";
import { isRequestTimeoutError, isStaleResourceError } from "@/lib/api-error";
import { formatKg, formatVnd } from "@/lib/format";
import type { TripRead } from "@/lib/trip-contract";
import { formatDateOnly, resolvePlannedStopTimes } from "@/lib/vn-time";
import type { PlannedTrip } from "@/app/(consolidation)/_schemas";

interface ProposeTripDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: PlannedTrip;
  factoryId: string;
  factoryName: string;
  receivingDate: string;
  targetArrivalTime: string;
  onSuccess: (created: TripRead) => void;
  onStaleError?: () => void;
}

function isDestinationStop(stopType: string): boolean {
  return stopType === "destination" || stopType === "factory_dropoff";
}

export function ProposeTripDialog({
  open,
  onOpenChange,
  trip,
  factoryId,
  factoryName,
  receivingDate,
  targetArrivalTime,
  onSuccess,
  onStaleError,
}: ProposeTripDialogProps) {
  const createMutation = useCreateTrip();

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
  const hasOtherGrowers =
    trip.has_hidden_stops || pickupStops.some(({ stop }) => !stop.is_own);
  const tollNote =
    trip.estimated_toll_vnd === null || trip.estimated_toll_vnd === undefined
      ? "Ước tính, chưa gồm phí BOT"
      : "Ước tính";

  async function handleConfirm() {
    try {
      const created = await createMutation.mutateAsync({
        factory_id: factoryId,
        receiving_date: receivingDate,
        target_arrival_time: targetArrivalTime,
        offer_ids: trip.offer_ids,
        expected_total_cost_vnd: trip.total_trip_cost_vnd,
      });
      onOpenChange(false);
      onSuccess(created);
    } catch (error) {
      if (isStaleResourceError(error) || isRequestTimeoutError(error)) {
        onOpenChange(false);
        onStaleError?.();
      }
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!createMutation.isPending) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-5">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-heading">
            Đề xuất chuyến ngày {formatDateOnly(receivingDate)}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {factoryName} · Đến xưởng dự kiến {targetArrivalTime} ·{" "}
            <span className="font-mono">{trip.trip_code}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          <div className="space-y-1.5">
            <p className="text-[11.5px] font-semibold text-heading">
              Các lô trên chuyến ({pickupStops.length})
            </p>
            <ul className="space-y-1.5">
              {pickupStops.map(({ stop, time }) => (
                <li
                  key={`${stop.sequence}-${stop.lot_code ?? stop.label}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-card px-3 py-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-heading">
                        {stop.label}
                      </span>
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
                      {stop.is_own && time?.etaLabel
                        ? ` · Đón ${time.etaLabel}`
                        : ""}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono font-semibold text-heading tabular-nums">
                    {formatKg(stop.net_weight_kg)} · {stop.crates} sọt
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1 rounded-lg border border-border-subtle bg-surface-subtle p-3">
            <p className="text-[11px] text-muted-foreground">
              Cước của bạn so với đi riêng
            </p>
            <div className="flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
              <span className="font-mono text-sm font-bold text-heading">
                {formatVnd(ownAllocatedVnd)}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                Đi riêng: {formatVnd(ownSoloVnd)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">{tollNote}</p>
          </div>

          <InlineAlert
            tone={hasOtherGrowers ? "warn" : "info"}
            title={
              hasOtherGrowers
                ? "Cần các nhà vườn khác cùng xác nhận"
                : "Chuyến chỉ gồm lô của bạn"
            }
          >
            {hasOtherGrowers
              ? "Khi đề xuất, các lô của bạn được tính là đã xác nhận. Chuyến chỉ được xác nhận khi tất cả nhà vườn khác trên chuyến cùng đồng ý."
              : "Tất cả lô trên chuyến thuộc tài khoản của bạn nên chuyến sẽ được xác nhận ngay sau khi đề xuất."}
          </InlineAlert>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-md px-4 text-[13px]"
            disabled={createMutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Quay lại
          </Button>
          <Button
            type="button"
            className="h-9 min-w-36 gap-1.5 rounded-md px-4 text-[13px] font-medium"
            disabled={createMutation.isPending}
            onClick={() => void handleConfirm()}
          >
            {createMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Đang gửi đề xuất…</span>
              </>
            ) : (
              <span>Xác nhận đề xuất</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
