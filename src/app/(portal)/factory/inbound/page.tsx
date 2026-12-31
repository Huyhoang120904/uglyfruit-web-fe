"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, QrCode, Route, Truck } from "lucide-react";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatKg } from "@/lib/format";
import {
  MOCK_INBOUND_TRUCKS,
  type MockInboundTruck,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type ShiftFilter = "all" | "morning" | "afternoon" | "blocked";

const TRUCK_STATUS_META: Record<
  MockInboundTruck["status"],
  { label: string; dotClass: string; badgeClass: string }
> = {
  approaching: {
    label: "Đang về cổng",
    dotClass: "bg-status-info",
    badgeClass:
      "border-status-info-border bg-status-info-bg text-status-info",
  },
  at_gate: {
    label: "Tại cổng cân",
    dotClass: "bg-status-ok",
    badgeClass: "border-status-ok-border bg-status-ok-bg text-status-ok",
  },
  unloading: {
    label: "Đang hạ sọt",
    dotClass: "bg-status-ok",
    badgeClass: "border-status-ok-border bg-status-ok-bg text-status-ok",
  },
  blocked: {
    label: "Khóa xuất bến",
    dotClass: "bg-status-err-bar",
    badgeClass: "border-status-err-border bg-status-err-bg text-status-err",
  },
};

function getTruckShift(truck: MockInboundTruck): "morning" | "afternoon" | "blocked" {
  if (truck.status === "blocked") return "blocked";
  const match = /^(\d{2}):(\d{2})$/.exec(truck.eta);
  if (!match) return "morning";
  const hour = Number(match[1]);
  return hour >= 12 ? "afternoon" : "morning";
}

// Nullable crate exchange 1:1 status by tripCode (null -> Chờ xác nhận)
const CRATE_EXCHANGE_BY_TRIP: Record<string, boolean | null> = {
  "TRIP-2612-01": null,
  "TRIP-2612-03": true,
  "TRIP-2612-02": null,
};

export default function FactoryInboundPage() {
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>("all");

  const stats = useMemo(() => {
    const approaching = MOCK_INBOUND_TRUCKS.filter(
      (t) => t.status === "approaching",
    ).length;
    const atGate = MOCK_INBOUND_TRUCKS.filter(
      (t) => t.status === "at_gate",
    ).length;
    const blocked = MOCK_INBOUND_TRUCKS.filter(
      (t) => t.status === "blocked",
    ).length;
    const totalKg = MOCK_INBOUND_TRUCKS.reduce((sum, t) => sum + t.totalKg, 0);
    const totalCrates = MOCK_INBOUND_TRUCKS.reduce(
      (sum, t) => sum + t.cratesLoaded,
      0,
    );
    return { approaching, atGate, blocked, totalKg, totalCrates };
  }, []);

  const visibleTrucks = useMemo(() => {
    if (shiftFilter === "all") return MOCK_INBOUND_TRUCKS;
    return MOCK_INBOUND_TRUCKS.filter((t) => getTruckShift(t) === shiftFilter);
  }, [shiftFilter]);

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-semibold text-heading">
            Lịch xe tải 2T về cổng xưởng
          </h2>
          <p className="text-xs text-muted-foreground">
            Giám sát ca nhận, tải trọng sọt nhựa thực tế và trạng thái đổi sọt
            1:1 tại cổng cân.
          </p>
        </div>
        <Link
          href="/consolidation"
          className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-heading transition-colors hover:bg-surface-subtle"
        >
          <Route className="size-3.5 text-status-ok" aria-hidden="true" />
          <span>Mở bản đồ VietMap</span>
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle sm:grid-cols-4">
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Đang về cổng
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-status-info tabular-nums">
            {stats.approaching} xe
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Tại cổng cân
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-status-ok tabular-nums">
            {stats.atGate} xe
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Bị khóa tải
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-status-err tabular-nums">
            {stats.blocked} xe
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Tổng sản lượng / Sọt
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-heading tabular-nums">
            {formatKg(stats.totalKg)}
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
            {stats.totalCrates} sọt khai báo
          </p>
        </div>
      </dl>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-2.5">
          <div
            role="group"
            aria-label="Lọc theo ca tiếp nhận"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-surface-subtle p-0.5"
          >
            {(
              [
                { value: "all", label: "Tất cả ca" },
                { value: "morning", label: "Ca sáng" },
                { value: "afternoon", label: "Ca chiều" },
                { value: "blocked", label: "Tạm khóa" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={shiftFilter === item.value}
                onClick={() => setShiftFilter(item.value)}
                className={cn(
                  "h-7 rounded-[5px] px-2.5 text-xs font-medium transition-colors",
                  shiftFilter === item.value
                    ? "bg-card text-heading shadow-xs"
                    : "text-muted-foreground hover:text-heading",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-[11.5px] text-muted-foreground tabular-nums">
            {visibleTrucks.length} / {MOCK_INBOUND_TRUCKS.length} chuyến
          </span>
        </div>

        {visibleTrucks.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Không có chuyến xe nào trong ca này.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[820px]">
              <TableHeader>
                <TableRow className="border-b border-border-subtle bg-surface-subtle/60 hover:bg-surface-subtle/60">
                  <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Chuyến &amp; Biển số
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Ca / ETA &amp; Cổng
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Các lô trên xe
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Tải sọt &amp; Khối lượng
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Đổi sọt 1:1
                  </TableHead>
                  <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Trạng thái
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleTrucks.map((truck) => {
                  const meta = TRUCK_STATUS_META[truck.status];
                  const overCapacity = truck.cratesLoaded > truck.crateLimit;
                  const fillPct = Math.min(
                    100,
                    Math.round((truck.cratesLoaded / truck.crateLimit) * 100),
                  );
                  const shift = getTruckShift(truck);
                  const exchange =
                    CRATE_EXCHANGE_BY_TRIP[truck.tripCode] ?? null;

                  return (
                    <TableRow
                      key={truck.id}
                      className="border-b border-border-subtle bg-card hover:bg-surface-subtle/40"
                    >
                      <TableCell className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Truck
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <div>
                            <Link
                              href="/consolidation"
                              className="block font-mono text-xs font-semibold text-heading hover:underline tabular-nums"
                            >
                              {truck.tripCode}
                            </Link>
                            <span className="block text-[11px] text-muted-foreground">
                              {truck.plateNumber} · {truck.carrierName}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-xs">
                        <span className="block font-medium text-heading tabular-nums">
                          {truck.eta} ·{" "}
                          {shift === "morning"
                            ? "Ca sáng"
                            : shift === "afternoon"
                              ? "Ca chiều"
                              : "Tạm khóa"}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          {truck.dock}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {truck.lotCodes.map((lotCode) => (
                            <Link
                              key={lotCode}
                              href={`/trace/${lotCode}`}
                              className="inline-flex items-center gap-1 rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-heading hover:border-status-ok-border hover:bg-accent-soft hover:text-status-ok"
                            >
                              <QrCode className="size-2.5" aria-hidden="true" />
                              <span>{lotCode}</span>
                            </Link>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-xs">
                        <div className="w-36 space-y-1">
                          <div className="flex items-baseline justify-between gap-2 tabular-nums">
                            <span
                              className={cn(
                                "font-semibold",
                                overCapacity
                                  ? "text-status-err"
                                  : "text-heading",
                              )}
                            >
                              {truck.cratesLoaded}/{truck.crateLimit} sọt
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {formatKg(truck.totalKg)}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                overCapacity
                                  ? "bg-status-err-bar"
                                  : "bg-status-ok",
                              )}
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-xs">
                        {exchange === null ? (
                          <span className="text-status-warn">Chờ xác nhận</span>
                        ) : exchange ? (
                          <span className="font-medium text-status-ok">
                            Sẵn sàng 1:1
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            Không hỗ trợ
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-xs">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            meta.badgeClass,
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "size-1.5 rounded-full",
                              meta.dotClass,
                            )}
                          />
                          {meta.label}
                        </span>
                        {overCapacity ? (
                          <p className="mt-1 flex items-center gap-1 text-[10.5px] text-status-err">
                            <AlertTriangle
                              className="size-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Vượt tải 84 sọt chín mềm</span>
                          </p>
                        ) : (
                          <p className="mt-1 text-[10.5px] text-muted-foreground">
                            {truck.note}
                          </p>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
