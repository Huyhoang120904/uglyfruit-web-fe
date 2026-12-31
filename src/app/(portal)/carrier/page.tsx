"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Route,
  Smartphone,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  MOCK_CARRIER_TRIPS,
  type MockCarrierTrip,
} from "@/lib/mock-flow-data";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

const TRIP_STATUS_META: Record<
  MockCarrierTrip["status"],
  { label: string; className: string; dotClass: string }
> = {
  dispatched: {
    label: "Đang chạy",
    className: "border-status-info-border bg-status-info-bg text-status-info",
    dotClass: "bg-status-info",
  },
  awaiting_transfer: {
    label: "Chờ nhận cước",
    className: "border-status-warn-border bg-status-warn-bg text-status-warn",
    dotClass: "bg-status-warn",
  },
  completed: {
    label: "Hoàn tất",
    className: "border-status-ok-border bg-status-ok-bg text-status-ok",
    dotClass: "bg-status-ok",
  },
  blocked: {
    label: "Khóa xuất bến",
    className: "border-status-err-border bg-status-err-bg text-status-err",
    dotClass: "bg-status-err",
  },
};

export default function CarrierTripsPage() {
  const [trips, setTrips] = useState<MockCarrierTrip[]>(MOCK_CARRIER_TRIPS);

  const totalFreight = trips.reduce((sum, t) => sum + t.totalFreightVnd, 0);
  const totalCollected = trips.reduce((sum, t) => sum + t.collectedVnd, 0);
  const awaitingCount = trips.filter(
    (t) => t.status === "awaiting_transfer",
  ).length;
  const blockedCount = trips.filter((t) => t.status === "blocked").length;

  function toggleConfirmFreight(trip: MockCarrierTrip) {
    if (trip.status === "blocked") return;
    const isFullyPaid = trip.collectedVnd >= trip.totalFreightVnd;

    setTrips((prev) =>
      prev.map((item) => {
        if (item.id !== trip.id) return item;
        if (isFullyPaid) {
          const orig = MOCK_CARRIER_TRIPS.find((o) => o.id === item.id);
          const resetCollected =
            orig && orig.collectedVnd < orig.totalFreightVnd
              ? orig.collectedVnd
              : 0;
          return {
            ...item,
            collectedVnd: resetCollected,
            status: "awaiting_transfer",
          };
        }
        return {
          ...item,
          collectedVnd: item.totalFreightVnd,
          status: "completed",
        };
      }),
    );

    if (isFullyPaid) {
      toast.info(`Đã chuyển về chờ đối soát cước (${trip.tripCode})`, {
        description: "Trạng thái xác nhận thu cước trực tiếp đã được hoàn tác.",
      });
    } else {
      toast.success(`Đã xác nhận nhận đủ cước (${trip.tripCode})`, {
        description: `Tổng cước ${formatVnd(trip.totalFreightVnd)} do HTX chuyển trực tiếp (VietQR).`,
      });
    }
  }

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      {/* KPI Strip */}
      <Card className="py-0">
        <div className="grid grid-cols-1 divide-y divide-border-subtle sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Chuyến xe 2T đang theo dõi
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              {trips.length} chuyến
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {blockedCount > 0
                ? `${blockedCount} chuyến khóa do vượt tải sọt`
                : "Tất cả đạt chuẩn tải sọt"}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Cước HTX đã xác nhận nhận
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              {formatVnd(totalCollected)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              Trên tổng {formatVnd(totalFreight)}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Chuyến chờ xác nhận cước
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              {awaitingCount} chuyến
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Thu trực tiếp từng vựa · Không qua ví trung gian
            </p>
          </div>
        </div>
      </Card>

      {/* Trips List */}
      <div className="space-y-3">
        {trips.map((trip) => {
          const st = TRIP_STATUS_META[trip.status];
          const overLimit = trip.cratesLoaded > trip.crateLimit;
          const loadPct = Math.min(
            Math.round((trip.cratesLoaded / trip.crateLimit) * 100),
            100,
          );
          const freightPct = Math.min(
            Math.round((trip.collectedVnd / Math.max(trip.totalFreightVnd, 1)) * 100),
            100,
          );
          const isPaid = trip.collectedVnd >= trip.totalFreightVnd;

          return (
            <Card key={trip.id}>
              <CardHeader className="border-b border-border-subtle pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-md border border-border-subtle bg-surface-subtle text-heading">
                        <Truck className="size-3.5" aria-hidden="true" />
                      </span>
                      <CardTitle className="font-mono text-sm font-semibold">
                        {trip.tripCode}
                      </CardTitle>
                      <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-heading">
                        {trip.vehiclePlate}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium",
                          st.className,
                        )}
                      >
                        <span
                          className={cn("size-1.5 rounded-full", st.dotClass)}
                          aria-hidden="true"
                        />
                        {st.label}
                      </span>
                    </div>
                    <CardDescription className="text-xs">
                      {trip.routeLabel} · Tài xế: {trip.driverName} ·{" "}
                      {trip.stops} điểm đón
                    </CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/d/${trip.tripCode}`}>
                        <Smartphone className="size-3.5" aria-hidden="true" />
                        ePOD tài xế
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/consolidation">
                        <Route className="size-3.5" aria-hidden="true" />
                        VietMap
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {/* Crate Capacity */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Tải sọt nhựa</span>
                      <span
                        className={cn(
                          "font-semibold tabular-nums",
                          overLimit ? "text-status-err" : "text-heading",
                        )}
                      >
                        {trip.cratesLoaded}/{trip.crateLimit} sọt
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          overLimit
                            ? "bg-status-err-bar"
                            : loadPct >= 90
                              ? "bg-status-warn"
                              : "bg-status-ok",
                        )}
                        style={{ width: `${loadPct}%` }}
                      />
                    </div>
                    {overLimit ? (
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-status-err">
                        <AlertTriangle className="size-3" aria-hidden="true" />
                        Vượt ngưỡng tối đa — đã khóa xuất bến
                      </p>
                    ) : null}
                  </div>

                  {/* Direct Freight Collection */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Thu cước trực tiếp HTX
                      </span>
                      <span className="font-semibold text-heading tabular-nums">
                        {formatVnd(trip.collectedVnd)} /{" "}
                        {formatVnd(trip.totalFreightVnd)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          isPaid ? "bg-status-ok" : "bg-status-warn",
                        )}
                        style={{ width: `${freightPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      Còn lại:{" "}
                      {formatVnd(
                        Math.max(trip.totalFreightVnd - trip.collectedVnd, 0),
                      )}
                    </p>
                  </div>

                  {/* ePOD Status & Action */}
                  <div className="flex flex-col justify-between gap-2 rounded-lg border border-border-subtle bg-surface-subtle p-3 sm:flex-row sm:items-center md:flex-col md:items-start lg:flex-row lg:items-center">
                    <div className="space-y-0.5">
                      <p className="text-[11px] text-muted-foreground">
                        Hồ sơ ePOD
                      </p>
                      {trip.epodDone ? (
                        <p className="inline-flex items-center gap-1 text-xs font-medium text-status-ok">
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          Đã hoàn tất ePOD
                        </p>
                      ) : (
                        <p className="inline-flex items-center gap-1 text-xs font-medium text-status-warn">
                          <Clock className="size-3.5" aria-hidden="true" />
                          Chưa có ePOD
                        </p>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant={isPaid ? "outline" : "default"}
                      disabled={trip.status === "blocked"}
                      onClick={() => toggleConfirmFreight(trip)}
                    >
                      {isPaid ? "Đã nhận đủ cước" : "Xác nhận đã nhận cước"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
