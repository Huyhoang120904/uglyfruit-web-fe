"use client";

import { useState, type ReactNode } from "react";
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
import { StatusDot } from "@/components/status-badges";
import { useTripAction } from "@/components/trips/trip-queries";
import { Button } from "@/components/ui/button";
import { formatKg, formatVnd } from "@/lib/format";
import { RIPENESS_LABELS } from "@/lib/lot-contract";
import {
  describeTripState,
  formatCultivarLabel,
  VEHICLE_CLASS_LABELS,
  type TripAction,
  type TripAudience,
  type TripRead,
} from "@/lib/trip-contract";
import { cn } from "@/lib/utils";
import {
  formatDateOnly,
  formatDateTimeVn,
  formatPickupRangeVn,
  formatTimeVn,
  isoToVnInput,
} from "@/lib/vn-time";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-[13px] text-foreground tabular-nums">
        {children}
      </dd>
    </div>
  );
}

type ConfirmableAction = Exclude<TripAction, "confirm">;

function actionLabel(action: TripAction): string {
  switch (action) {
    case "confirm":
      return "Xác nhận chuyến";
    case "decline":
      return "Từ chối";
    case "cancel":
      return "Huỷ chuyến";
  }
}

function confirmCopy(
  action: ConfirmableAction,
  trip: TripRead,
): { title: string; description: string; confirm: string } {
  if (action === "decline") {
    return {
      title: `Từ chối chuyến ${trip.trip_code}?`,
      description:
        "Nếu bạn từ chối, toàn bộ chuyến này sẽ bị huỷ cho tất cả nhà vườn tham gia và các lô sẽ trở lại danh sách chờ gom chuyến.",
      confirm: "Xác nhận từ chối",
    };
  }
  return {
    title: `Huỷ chuyến ${trip.trip_code}?`,
    description:
      "Thao tác này sẽ huỷ toàn bộ chuyến cho tất cả nhà vườn tham gia và giải phóng các lô trên chuyến.",
    confirm: "Xác nhận huỷ chuyến",
  };
}

function closedDescription(trip: TripRead): string | null {
  if (trip.status === "expired") {
    return "Chuyến đã hết hạn do quá giờ đón đầu tiên mà chưa đủ nhà vườn xác nhận.";
  }
  if (trip.status === "cancelled") {
    return trip.closed_reason === "declined"
      ? "Chuyến đã đóng do có nhà vườn từ chối tham gia."
      : "Chuyến đã bị huỷ bởi một nhà vườn tham gia.";
  }
  return null;
}

function TripActionButtonsAndDialog({ trip }: { trip: TripRead }) {
  const mutation = useTripAction();
  const [dialog, setDialog] = useState<{
    open: boolean;
    action: ConfirmableAction;
  }>({ open: false, action: "decline" });

  const copy = confirmCopy(dialog.action, trip);

  function closeDialog() {
    setDialog((current) => ({ ...current, open: false }));
  }

  function handleAction(action: TripAction) {
    if (action === "confirm") {
      mutation.mutate({ tripId: trip.id, action });
    } else {
      setDialog({ open: true, action });
    }
  }

  if (trip.allowed_actions.length === 0) return null;

  return (
    <>
      <div className="mt-auto flex flex-wrap justify-end gap-2 border-t border-border-subtle pt-3">
        {trip.allowed_actions.map((action) => (
          <Button
            key={action}
            type="button"
            variant={action === "confirm" ? "default" : "outline"}
            className={action === "confirm" ? "order-last" : ""}
            disabled={mutation.isPending}
            aria-label={`${actionLabel(action)}: chuyến ${trip.trip_code}`}
            onClick={() => handleAction(action)}
          >
            {mutation.isPending && mutation.variables?.action === action ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            {actionLabel(action)}
          </Button>
        ))}
      </div>

      <Dialog
        open={dialog.open}
        onOpenChange={(open) => {
          if (!mutation.isPending && !open) closeDialog();
        }}
      >
        <DialogContent className="max-w-md rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold text-heading">
              {copy.title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {copy.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-md px-4 text-[13px]"
              onClick={closeDialog}
              disabled={mutation.isPending}
            >
              Quay lại
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="h-9 min-w-36 gap-1.5 rounded-md px-4 text-[13px] font-medium"
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate(
                  { tripId: trip.id, action: dialog.action },
                  { onSettled: closeDialog },
                )
              }
            >
              {mutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{copy.confirm}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Thẻ chuyến gọn cho nhà vườn: chỉ giữ thông tin cần để quyết định. */
function GrowerSimpleTripCard({ trip }: { trip: TripRead }) {
  const state = describeTripState(trip, "grower");
  const orderedLots = [...trip.lots].sort(
    (a, b) => a.pickup_order - b.pickup_order,
  );
  const ownLots = orderedLots.filter((lot) => lot.is_own);
  const hasOwnAllocated = ownLots.some(
    (lot) => lot.allocated_freight_vnd !== null,
  );
  const ownAllocatedVnd = hasOwnAllocated
    ? ownLots.reduce((sum, lot) => sum + (lot.allocated_freight_vnd ?? 0), 0)
    : null;
  const hasOwnSolo = ownLots.some((lot) => lot.solo_cost_vnd !== null);
  const ownSoloVnd = hasOwnSolo
    ? ownLots.reduce((sum, lot) => sum + (lot.solo_cost_vnd ?? 0), 0)
    : null;

  const arrivalLocal = isoToVnInput(trip.planned_arrival_at);
  const arrivalLabel =
    arrivalLocal && arrivalLocal.slice(0, 10) === trip.receiving_date
      ? formatTimeVn(trip.planned_arrival_at)
      : formatDateTimeVn(trip.planned_arrival_at);

  const singleOwnPickupLabel =
    ownLots.length === 1 && ownLots[0]
      ? formatDateTimeVn(ownLots[0].planned_pickup_at)
      : null;

  const tollNote =
    trip.cost_breakdown?.toll === null
      ? "Ước tính, chưa gồm phí BOT"
      : "Ước tính";
  const closedNote = closedDescription(trip);

  return (
    <article
      aria-label={`Chuyến ngày ${formatDateOnly(trip.receiving_date)} đến ${trip.factory.name}`}
      className="flex w-full min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-2.5">
        <div className="min-w-0">
          <h3 className="font-heading text-base font-semibold text-heading">
            Chuyến ngày {formatDateOnly(trip.receiving_date)}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {trip.factory.name} ·{" "}
            <span className="font-mono text-[11px]">{trip.trip_code}</span>
          </p>
        </div>
        <StatusDot tone={state.tone}>{state.text}</StatusDot>
      </header>

      <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
        <Fact label="Giờ đến xưởng dự kiến">
          <span className="font-mono font-semibold text-heading">
            {arrivalLabel}
          </span>
        </Fact>

        {singleOwnPickupLabel ? (
          <Fact label="Giờ đón tại điểm của bạn">
            <span className="font-mono font-semibold text-accent-ink">
              {singleOwnPickupLabel}
            </span>
          </Fact>
        ) : null}

        {ownAllocatedVnd !== null ? (
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-[11px] text-muted-foreground">
              Cước của bạn so với đi riêng
            </dt>
            <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px] tabular-nums">
              <span className="font-mono font-semibold text-heading">
                {formatVnd(ownAllocatedVnd)}
              </span>
              {ownSoloVnd !== null ? (
                <span className="font-mono text-xs text-muted-foreground">
                  (đi riêng: {formatVnd(ownSoloVnd)})
                </span>
              ) : null}
              <span className="text-[11px] text-muted-foreground">
                · {tollNote}
              </span>
            </dd>
          </div>
        ) : null}
      </dl>

      {trip.peak_hour_ban_warning ? (
        <InlineAlert tone="warn" title="Lưu ý giờ cấm tải">
          {trip.peak_hour_ban_warning}
        </InlineAlert>
      ) : null}

      <div className="space-y-2 border-t border-border-subtle pt-3">
        <p className="text-xs font-semibold text-heading">
          Các lô trên chuyến ({orderedLots.length})
        </p>
        <ul className="space-y-1.5">
          {orderedLots.map((lot) => {
            const isConfirmed = lot.confirmed_at !== null;
            return (
              <li
                key={lot.offer_id}
                className={cn(
                  "flex flex-wrap items-start justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
                  lot.is_own
                    ? "border-border bg-surface-subtle/60"
                    : "border-border-subtle bg-card",
                )}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-heading">
                      {lot.farm_name}
                    </span>
                    {lot.is_own ? (
                      <span className="rounded border border-status-ok-border bg-status-ok-bg px-1.5 py-0.5 text-[10px] font-medium text-status-ok">
                        Của bạn
                      </span>
                    ) : (
                      <span className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        Nhà vườn khác
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {lot.lot_code} · {formatKg(lot.net_weight_kg)} ·{" "}
                    {lot.crates_total} sọt
                    {ownLots.length > 1 && lot.is_own
                      ? ` · Đón ${formatDateTimeVn(lot.planned_pickup_at)}`
                      : ""}
                  </p>
                </div>

                <div className="shrink-0">
                  {isConfirmed ? (
                    <StatusDot tone="ok">Đã xác nhận</StatusDot>
                  ) : (
                    <StatusDot tone="warn">Chưa xác nhận</StatusDot>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {closedNote ? (
        <p className="text-xs text-muted-foreground">
          {closedNote}
          {trip.closed_at ? ` (${formatDateTimeVn(trip.closed_at)})` : ""}
        </p>
      ) : null}

      <TripActionButtonsAndDialog trip={trip} />
    </article>
  );
}

/** Thẻ đầy đủ cho quản trị viên (chế độ quan sát). */
function ObserverFullTripCard({ trip }: { trip: TripRead }) {
  const state = describeTripState(trip, "observer");
  const orderedLots = [...trip.lots].sort(
    (a, b) => a.pickup_order - b.pickup_order,
  );
  const confirmedCount = orderedLots.filter(
    (lot) => lot.confirmed_at !== null,
  ).length;
  const closedNote = closedDescription(trip);

  return (
    <article
      aria-label={`Chuyến ${trip.trip_code} đến ${trip.factory.name}`}
      className="flex w-full min-w-0 flex-col gap-3.5 rounded-xl border border-border bg-card p-4"
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-2.5">
        <div className="min-w-0">
          <p className="font-heading text-xs font-semibold text-accent-ink">
            Chuyến ngày {formatDateOnly(trip.receiving_date)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-sm font-semibold text-heading">
              {trip.factory.name}
            </h3>
            <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] font-semibold text-heading">
              {trip.trip_code}
            </span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            {trip.factory.province} · {VEHICLE_CLASS_LABELS[trip.vehicle_class]} ·{" "}
            {confirmedCount}/{orderedLots.length} lô đã xác nhận
          </p>
        </div>
        <StatusDot tone={state.tone}>{state.text}</StatusDot>
      </header>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-3">
        <Fact label="Giờ đón đầu tiên (giờ VN)">
          <span className="font-medium text-heading">
            {formatDateTimeVn(trip.first_pickup_at)}
          </span>
        </Fact>
        <Fact label="Giờ đến xưởng dự kiến (giờ VN)">
          <span className="font-medium text-heading">
            {formatDateTimeVn(trip.planned_arrival_at)}
          </span>
        </Fact>
        <Fact label="Khối lượng &amp; Sọt">
          <span className="font-semibold text-heading">
            {formatKg(trip.total_net_kg)}
          </span>
          <span className="block text-xs text-muted-foreground">
            {trip.total_crates}/{trip.crate_limit} sọt · Hàng+sọt:{" "}
            {formatKg(trip.total_gross_cargo_kg)}
          </span>
        </Fact>
        <Fact label="Quãng đường dự kiến">
          {trip.road_distance_km.toLocaleString("vi-VN")} km
          <span className="block text-xs text-muted-foreground">
            ~{Math.round(trip.estimated_duration_min)} phút
          </span>
        </Fact>
        {trip.total_cost_vnd !== null ? (
          <Fact label="Tổng cước chuyến ước tính">
            <span className="font-semibold text-heading">
              {formatVnd(trip.total_cost_vnd)}
            </span>
            <span className="block text-xs text-muted-foreground">
              {trip.cost_breakdown?.toll === null
                ? "Chưa gồm phí cầu đường BOT"
                : "Đã gồm ước tính BOT"}
            </span>
          </Fact>
        ) : null}
      </dl>

      {trip.peak_hour_ban_warning ? (
        <InlineAlert tone="warn" title="Lưu ý giờ cấm tải">
          {trip.peak_hour_ban_warning}
        </InlineAlert>
      ) : null}

      <div className="space-y-2 border-t border-border-subtle pt-3">
        <p className="text-xs font-semibold text-heading">
          Các lô trên chuyến (theo thứ tự đón)
        </p>

        <ol className="space-y-2">
          {orderedLots.map((lot) => {
            const isConfirmed = lot.confirmed_at !== null;
            return (
              <li
                key={lot.offer_id}
                className="rounded-lg border border-border-subtle bg-card px-3 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle font-mono text-[10.5px] font-semibold text-heading tabular-nums">
                        {lot.pickup_order}
                      </span>
                      <span className="font-semibold text-heading">
                        {lot.farm_name}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {lot.lot_code}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-muted-foreground tabular-nums">
                      {lot.province} · {formatCultivarLabel(lot.cultivar)}
                      {lot.ripeness
                        ? ` · ${RIPENESS_LABELS[lot.ripeness]}`
                        : " · Chưa rõ độ chín"}{" "}
                      · {formatKg(lot.net_weight_kg)} · {lot.crates_total} sọt
                    </p>
                  </div>

                  <div className="shrink-0">
                    {isConfirmed && lot.confirmed_at ? (
                      <StatusDot tone="ok">
                        Đã xác nhận ({formatDateTimeVn(lot.confirmed_at)})
                      </StatusDot>
                    ) : (
                      <StatusDot tone="warn">Chưa xác nhận</StatusDot>
                    )}
                  </div>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border-subtle pt-1.5 text-[11px] tabular-nums">
                  <span className="text-muted-foreground">
                    Đón dự kiến:{" "}
                    <span className="font-mono font-medium text-foreground">
                      {formatPickupRangeVn(
                        lot.planned_pickup_at,
                        lot.planned_departure_at,
                      )}
                    </span>
                  </span>
                  {lot.allocated_freight_vnd !== null ? (
                    <span className="font-mono text-foreground">
                      Cước ước tính:{" "}
                      <strong className="font-semibold text-heading">
                        {formatVnd(lot.allocated_freight_vnd)}
                      </strong>
                      {lot.solo_cost_vnd !== null
                        ? ` (đi riêng: ${formatVnd(lot.solo_cost_vnd)})`
                        : ""}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {closedNote ? (
        <p className="text-xs text-muted-foreground">
          {closedNote}
          {trip.closed_at ? ` (${formatDateTimeVn(trip.closed_at)})` : ""}
        </p>
      ) : null}

      {trip.confirmed_at && trip.status === "confirmed" ? (
        <p className="text-xs text-muted-foreground tabular-nums">
          Chuyến được xác nhận đủ lúc {formatDateTimeVn(trip.confirmed_at)}.
        </p>
      ) : null}

      <TripActionButtonsAndDialog trip={trip} />
    </article>
  );
}

export function GrowerTripCard({
  trip,
  audience,
}: {
  trip: TripRead;
  audience: Extract<TripAudience, "grower" | "observer">;
}) {
  if (audience === "grower") {
    return <GrowerSimpleTripCard trip={trip} />;
  }
  return <ObserverFullTripCard trip={trip} />;
}
