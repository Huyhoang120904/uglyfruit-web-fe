"use client";

import { useState } from "react";
import { Truck } from "lucide-react";
import { useCurrentUser } from "@/app/(auth)/_queries";
import { DemandPager } from "@/components/demand-card";
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import { StatusDot } from "@/components/status-badges";
import { TRIP_PAGE_SIZE } from "@/components/trips/trip-api";
import {
  useFactoryInboundTrips,
  type InboundFilter,
} from "@/components/trips/trip-queries";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeApiError } from "@/lib/api-error";
import { formatKg } from "@/lib/format";
import { RIPENESS_LABELS } from "@/lib/lot-contract";
import {
  describeTripState,
  formatCultivarLabel,
  VEHICLE_CLASS_LABELS,
  type TripRead,
} from "@/lib/trip-contract";
import { cn } from "@/lib/utils";
import {
  formatDateOnly,
  formatDateTimeVn,
  formatPickupRangeVn,
} from "@/lib/vn-time";

const FILTER_OPTIONS: ReadonlyArray<{ value: InboundFilter; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "cancelled", label: "Đã huỷ" },
];

function InboundTripCard({ trip }: { trip: TripRead }) {
  const state = describeTripState(trip, "factory");
  const isCancelled = trip.status === "cancelled";
  const orderedLots = [...trip.lots].sort(
    (a, b) => a.pickup_order - b.pickup_order,
  );

  return (
    <article
      aria-label={`Chuyến ${trip.trip_code} về ${trip.factory.name}`}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-4",
        isCancelled
          ? "border-status-err-border bg-status-err-bg/20"
          : "border-border",
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-2.5">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Truck className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="font-mono text-sm font-semibold text-heading tabular-nums">
              {trip.trip_code}
            </span>
            <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-heading">
              {VEHICLE_CLASS_LABELS[trip.vehicle_class]}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {trip.factory.name} · {trip.factory.province}
          </p>
        </div>

        <StatusDot tone={state.tone}>{state.text}</StatusDot>
      </header>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Giờ đến dự kiến (giờ VN)
          </dt>
          <dd className="mt-0.5 font-mono text-[13px] font-semibold text-heading tabular-nums">
            {formatDateTimeVn(trip.planned_arrival_at)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Ngày nhận</dt>
          <dd className="mt-0.5 font-mono text-[13px] text-foreground tabular-nums">
            {formatDateOnly(trip.receiving_date)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Khối lượng hàng</dt>
          <dd className="mt-0.5 font-mono text-[13px] font-semibold text-heading tabular-nums">
            {formatKg(trip.total_net_kg)}
            <span className="block text-[11px] font-normal text-muted-foreground">
              Hàng + sọt: {formatKg(trip.total_gross_cargo_kg)}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Số sọt</dt>
          <dd className="mt-0.5 font-mono text-[13px] font-semibold text-heading tabular-nums">
            {trip.total_crates}/{trip.crate_limit} sọt
            <span className="block text-[11px] font-normal text-muted-foreground">
              Đón đầu: {formatDateTimeVn(trip.first_pickup_at)}
            </span>
          </dd>
        </div>
      </dl>

      <div className="space-y-1.5 border-t border-border-subtle pt-3">
        <p className="text-xs font-semibold text-heading">
          Danh sách lô trên chuyến ({orderedLots.length} lô)
        </p>
        <ul className="space-y-1.5">
          {orderedLots.map((lot) => (
            <li
              key={lot.offer_id}
              className="flex flex-col gap-1 rounded-md border border-border-subtle bg-surface-subtle/60 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-card font-mono text-[10.5px] font-semibold text-heading tabular-nums">
                    {lot.pickup_order}
                  </span>
                  <span className="font-mono font-semibold text-heading">
                    {lot.lot_code}
                  </span>
                  <span className="font-medium text-foreground">
                    {lot.farm_name}
                  </span>
                  <span className="text-muted-foreground">({lot.province})</span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {formatCultivarLabel(lot.cultivar)}
                  {lot.ripeness
                    ? ` · ${RIPENESS_LABELS[lot.ripeness]}`
                    : " · Chưa rõ độ chín"}{" "}
                  · Đón:{" "}
                  <span className="font-mono tabular-nums">
                    {formatPickupRangeVn(
                      lot.planned_pickup_at,
                      lot.planned_departure_at,
                    )}
                  </span>
                </p>
              </div>
              <div className="shrink-0 font-mono text-xs font-semibold text-heading tabular-nums">
                {formatKg(lot.net_weight_kg)} · {lot.crates_total} sọt
              </div>
            </li>
          ))}
        </ul>
      </div>

      {isCancelled ? (
        <p className="text-xs font-medium text-status-err">
          Chuyến này đã bị huỷ sau khi xác nhận
          {trip.closed_at ? ` (${formatDateTimeVn(trip.closed_at)})` : ""}.
        </p>
      ) : null}
    </article>
  );
}

export function FactoryInboundView() {
  const [filter, setFilter] = useState<InboundFilter>("all");
  const [page, setPage] = useState(1);
  const { data: user } = useCurrentUser();
  const isAdmin = user?.role === "admin";

  const inboundQuery = useFactoryInboundTrips(filter, page, isAdmin);
  const data = inboundQuery.data;

  if (data && data.items.length === 0 && page > 1) {
    const lastPage = Math.max(1, Math.ceil(data.total / TRIP_PAGE_SIZE));
    setPage(Math.min(page - 1, lastPage));
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-base font-semibold text-heading">
          Lịch xe về xưởng
        </h2>
        <p className="text-[13px] text-muted-foreground">
          Theo dõi các chuyến đã được tất cả nhà vườn xác nhận về nhà máy,
          kèm thời gian dự kiến, danh sách lô, khối lượng và số sọt.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Lọc chuyến theo trạng thái"
          className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-border bg-surface-subtle p-0.5"
        >
          {FILTER_OPTIONS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => {
                setFilter(item.value);
                setPage(1);
              }}
              className={cn(
                "h-7.5 rounded-md px-3 text-xs font-medium transition-colors",
                filter === item.value
                  ? "bg-card text-heading shadow-xs"
                  : "text-muted-foreground hover:text-heading",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {data ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            Tổng {data.total} chuyến
          </span>
        ) : null}
      </div>

      {inboundQuery.isLoading ? (
        <div aria-busy="true" className="grid gap-3">
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
        </div>
      ) : !data ? (
        <InlineAlert
          tone="err"
          title="Không thể tải lịch xe về xưởng"
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => void inboundQuery.refetch()}
            >
              Thử lại
            </Button>
          }
        >
          {describeApiError(inboundQuery.error)}
        </InlineAlert>
      ) : data.items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            title={
              filter === "cancelled"
                ? "Không có chuyến đã xác nhận nào bị huỷ"
                : "Chưa có chuyến xe nào đã xác nhận"
            }
          >
            Khi các nhà vườn xác nhận đủ một chuyến về xưởng của bạn, thông tin
            chuyến sẽ hiển thị tại đây.
          </EmptyState>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <ul className="grid gap-3">
            {data.items.map((trip) => (
              <li key={trip.id}>
                <InboundTripCard trip={trip} />
              </li>
            ))}
          </ul>

          <DemandPager
            label="Phân trang lịch xe về xưởng"
            page={page}
            pageSize={TRIP_PAGE_SIZE}
            total={data.total}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
