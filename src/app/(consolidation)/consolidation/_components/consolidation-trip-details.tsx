"use client";

import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatKg, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PlannedTrip } from "@/app/(consolidation)/_schemas";

function formatPct(value: number): string {
  return `${value.toLocaleString("vi-VN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })}%`;
}

function constraintBadgeClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === "pass" || normalized === "ok") {
    return "border-status-ok-border bg-status-ok-bg text-status-ok";
  }
  if (normalized === "fail" || normalized === "blocked" || normalized === "error") {
    return "border-status-err-border bg-status-err-bg text-status-err";
  }
  return "border-status-warn-border bg-status-warn-bg text-status-warn";
}

function ConstraintIcon({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  if (normalized === "pass" || normalized === "ok") {
    return <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />;
  }
  if (normalized === "fail" || normalized === "blocked" || normalized === "error") {
    return <AlertOctagon className="size-3.5 shrink-0" aria-hidden="true" />;
  }
  return <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />;
}

export function ConsolidationTripDetails({
  trip,
  isSimulatedData,
}: {
  trip: PlannedTrip;
  isSimulatedData: boolean;
}) {
  const exceedsSoftRipe = trip.stacking_status === "exceeds_soft_ripe_limit";
  const isBlocked = exceedsSoftRipe || !trip.can_confirm;

  const allocatedSum = trip.allocations.reduce(
    (sum, row) => sum + row.allocated_freight_vnd,
    0,
  );
  const soloSum = trip.allocations.reduce((sum, row) => sum + row.solo_cost_vnd, 0);
  const savingsSum = trip.allocations.reduce((sum, row) => sum + row.savings_vnd, 0);
  const adjustmentSum = trip.allocations.reduce(
    (sum, row) => sum + row.rounding_adjustment_vnd,
    0,
  );
  const driftVnd = allocatedSum - Math.round(trip.total_trip_cost_vnd);

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-3.5">
      {/* Header chuyến đang chọn */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-block size-3 shrink-0 rounded-full"
              style={{ backgroundColor: trip.color_hex }}
              aria-hidden="true"
            />
            <h3 className="font-heading text-sm font-semibold text-heading">
              {trip.trip_code}
            </h3>
            <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-heading">
              {trip.vehicle_class}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
            GVW: {formatKg(trip.gross_vehicle_weight_kg)} · Hàng+sọt:{" "}
            {formatKg(trip.total_gross_cargo_kg)} ({trip.total_crates}/{trip.crate_limit} sọt) ·{" "}
            {trip.road_distance_km.toLocaleString("vi-VN")} km · ~{trip.estimated_duration_min} phút
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {trip.google_maps_nav_url ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-7.5 rounded-md px-2.5 text-xs font-medium"
            >
              <a
                href={trip.google_maps_nav_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                Dẫn đường Google Maps ↗
              </a>
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            disabled={isBlocked || isSimulatedData}
            title={
              exceedsSoftRipe
                ? "Bị khóa do vượt trần 84 sọt chín mềm (3 tầng)"
                : isSimulatedData
                  ? "Kịch bản mô phỏng — không lưu vào đơn thực tế"
                  : "Chốt kế hoạch chuyến"
            }
            className={cn(
              "h-7.5 rounded-md px-2.5 text-xs font-medium",
              isBlocked ? "bg-status-err text-white opacity-70" : "",
            )}
          >
            {isBlocked ? (
              <>
                <Lock className="size-3.5" aria-hidden="true" />
                Khóa xác nhận
              </>
            ) : (
              <>
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {isSimulatedData ? "Chế độ mô phỏng" : "Sẵn sàng chốt chuyến"}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Cảnh báo đỏ cứng khi vượt trần xếp tầng 84 sọt chín mềm */}
      {exceedsSoftRipe ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-status-err-border bg-status-err-bg px-3 py-2.5 text-xs text-status-err"
        >
          <AlertOctagon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="font-bold">
              KHÓA XÁC NHẬN: Vượt trần xếp tầng xoài chín mềm ({trip.total_crates} &gt;{" "}
              {trip.crate_limit} sọt)
            </p>
            <p className="leading-relaxed">
              Chuyến {trip.trip_code} có {trip.total_crates} sọt trong khi quy chuẩn xoài chín
              mềm chỉ cho phép tối đa {trip.crate_limit} sọt (3 tầng). Hệ thống KHÔNG tự ý tách
              lô — vui lòng đổi xe tải lớn hơn, giảm số lô trong chuyến hoặc xác minh lại độ chín.
            </p>
          </div>
        </div>
      ) : null}

      {/* Cảnh báo giờ cấm tải Đồng Nai / TP.HCM */}
      {trip.peak_hour_ban_warning ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-status-warn-border bg-status-warn-bg px-3 py-2 text-xs text-status-warn"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="font-bold">Cảnh báo giờ cấm tải: </span>
            <span>{trip.peak_hour_ban_warning}</span>
          </div>
        </div>
      ) : null}

      {/* 5 ràng buộc cứng */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          Kiểm tra 5 ràng buộc cứng
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {trip.constraint_checks.map((chk) => (
            <div
              key={chk.code}
              className={cn(
                "flex items-start gap-1.5 rounded-md border px-2 py-1.5 text-[11px]",
                constraintBadgeClass(chk.status),
              )}
            >
              <ConstraintIcon status={chk.status} />
              <div className="min-w-0">
                <p className="font-bold leading-tight">{chk.label}</p>
                <p className="mt-0.5 leading-snug opacity-90">{chk.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lộ trình lấy hàng giật lùi */}
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          <Clock className="size-3.5" aria-hidden="true" />
          Thứ tự lấy hàng giật lùi (xa xưởng nhất trước)
        </p>
        <ol className="space-y-1.5 border-l-2 border-border-subtle pl-3">
          {trip.stops.map((stop) => {
            const isDest = stop.stop_type === "destination";
            return (
              <li
                key={`${trip.trip_code}-${stop.sequence}-${stop.stop_type}`}
                className="relative rounded-md border border-border-subtle bg-surface-subtle px-2.5 py-2 text-xs"
              >
                <span
                  className={cn(
                    "absolute -left-[21px] top-2.5 flex size-4 items-center justify-center rounded-full border border-white font-mono text-[9px] font-extrabold text-white",
                    isDest ? "bg-sidebar" : "",
                  )}
                  style={isDest ? undefined : { backgroundColor: trip.color_hex }}
                >
                  {isDest ? "N" : stop.sequence}
                </span>
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="min-w-0 font-bold text-heading">
                    {stop.label}
                    {stop.lot_code ? (
                      <span className="ml-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                        ({stop.lot_code})
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] font-semibold text-accent-ink tabular-nums">
                    {stop.eta_time ?? "--:--"}
                    {stop.departure_time && !isDest ? ` → ${stop.departure_time}` : ""}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
                  {!isDest ? (
                    <>
                      <span>{formatKg(stop.net_weight_kg)}</span>
                      <span>{stop.crates} sọt</span>
                      <span>Bốc {stop.loading_minutes}p</span>
                    </>
                  ) : (
                    <span>Điểm giao nhà máy</span>
                  )}
                  {stop.leg_distance_km > 0 ? (
                    <span>Chặng: {stop.leg_distance_km.toLocaleString("vi-VN")} km</span>
                  ) : null}
                  {stop.feeder_transfer_required ? (
                    <span className="rounded-sm border border-status-warn-border bg-status-warn-bg px-1 py-0.5 font-bold text-status-warn">
                      Tăng bo hẻm nhỏ +{formatVnd(stop.feeder_cost_vnd)}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Chi tiết cơ cấu cước chuyến */}
      <div className="space-y-1.5 rounded-md border border-border-subtle bg-surface-subtle p-2.5 text-[11px]">
        <div className="flex items-center gap-1.5 font-bold text-heading">
          <Truck className="size-3.5 text-primary" aria-hidden="true" />
          Cơ cấu cước chuyến ({trip.trip_code})
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono tabular-nums text-muted-foreground">
          <span>
            {trip.vehicle_class.toLowerCase().includes("1t")
              ? "Cước nền 1T:"
              : "Cước nền 2T:"}
          </span>
          <span className="text-right text-heading">{formatVnd(trip.base_truck_cost_vnd)}</span>
          <span>Phụ phí thêm điểm:</span>
          <span className="text-right text-heading">{formatVnd(trip.extra_stops_fee_vnd)}</span>
          <span>Bốc xếp 2 đầu:</span>
          <span className="text-right text-heading">{formatVnd(trip.loading_fee_vnd)}</span>
          <span>Phí xe chờ:</span>
          <span className="text-right text-heading">{formatVnd(trip.waiting_fee_vnd)}</span>
          <span>Trả sọt rỗng:</span>
          <span className="text-right text-heading">{formatVnd(trip.crate_return_fee_vnd)}</span>
          <span>Tăng bo hẻm nhỏ:</span>
          <span className="text-right text-heading">{formatVnd(trip.feeder_transfer_fee_vnd)}</span>
          <span>Phí cầu đường BOT:</span>
          <span className="text-right font-semibold text-status-warn">
            {trip.estimated_toll_vnd !== null && trip.estimated_toll_vnd !== undefined
              ? formatVnd(trip.estimated_toll_vnd)
              : "Chưa gồm BOT"}
          </span>
          <span className="border-t border-border pt-1 font-sans font-bold text-heading">
            Tổng cước chuyến:
          </span>
          <span className="border-t border-border pt-1 text-right font-bold text-heading">
            {formatVnd(trip.total_trip_cost_vnd)}
          </span>
          <span className="font-sans text-status-ok">Tiết kiệm vs đi riêng:</span>
          <span className="text-right font-bold text-status-ok">
            {formatVnd(trip.savings_vnd)} ({formatPct(trip.savings_pct)})
          </span>
        </div>
      </div>

      {/* Bảng chia cước minh bạch theo tỷ trọng */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">
            Phân bổ cước theo từng lô
          </p>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium tabular-nums",
              driftVnd === 0
                ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                : "border-status-err-border bg-status-err-bg text-status-err",
            )}
          >
            Sai số làm tròn: {driftVnd.toLocaleString("vi-VN")} đ
          </span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Bảng phân bổ cước chuyến xe"
          className="overflow-x-auto rounded-xl border border-border"
        >
          <Table>
            <TableHeader>
              <TableRow className="bg-surface-subtle text-[10px]">
                <TableHead className="h-8 px-2 font-bold text-heading">Lô / Vựa</TableHead>
                <TableHead className="h-8 px-2 text-right font-bold text-heading">
                  Kg / Sọt
                </TableHead>
                <TableHead className="h-8 px-2 text-right font-bold text-heading">
                  Đi riêng
                </TableHead>
                <TableHead className="h-8 px-2 text-right font-bold text-heading">
                  Tỷ trọng
                </TableHead>
                <TableHead className="h-8 px-2 text-right font-bold text-heading">
                  Phân bổ
                </TableHead>
                <TableHead className="h-8 px-2 text-right font-bold text-heading">
                  Dư
                </TableHead>
                <TableHead className="h-8 px-2 text-right font-bold text-heading">
                  Tiết kiệm
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trip.allocations.map((row) => (
                <TableRow key={row.lot_code} className="text-[11px]">
                  <TableCell className="px-2 py-1.5">
                    <div className="font-semibold text-heading">{row.farm_name}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {row.lot_code}
                    </div>
                  </TableCell>
                  <TableCell className="px-2 py-1.5 text-right font-mono tabular-nums">
                    <div>{row.net_weight_kg.toLocaleString("vi-VN")} kg</div>
                    <div className="text-[10px] text-muted-foreground">
                      {row.crates_total} sọt
                    </div>
                  </TableCell>
                  <TableCell className="px-2 py-1.5 text-right font-mono tabular-nums text-muted-foreground">
                    {formatVnd(row.solo_cost_vnd)}
                  </TableCell>
                  <TableCell className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {formatPct(row.share_pct)}
                  </TableCell>
                  <TableCell className="px-2 py-1.5 text-right font-mono font-bold text-heading tabular-nums">
                    <div>{formatVnd(row.allocated_freight_vnd)}</div>
                    <div className="text-[9px] font-normal text-muted-foreground">
                      gốc: {formatVnd(Math.round(row.exact_allocated_vnd))}
                    </div>
                  </TableCell>
                  <TableCell className="px-2 py-1.5 text-right font-mono text-[10px] tabular-nums text-muted-foreground">
                    {row.rounding_adjustment_vnd > 0
                      ? `+${row.rounding_adjustment_vnd.toLocaleString("vi-VN")}`
                      : row.rounding_adjustment_vnd.toLocaleString("vi-VN")}
                  </TableCell>
                  <TableCell className="px-2 py-1.5 text-right font-mono font-semibold text-status-ok tabular-nums">
                    <div>{formatVnd(row.savings_vnd)}</div>
                    <div className="text-[10px]">-{formatPct(row.savings_pct)}</div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-surface-subtle text-[11px] font-bold">
                <TableCell className="px-2 py-1.5 text-heading">
                  Tổng cộng ({trip.allocations.length} lô)
                </TableCell>
                <TableCell className="px-2 py-1.5 text-right font-mono tabular-nums">
                  {trip.total_net_kg.toLocaleString("vi-VN")} kg / {trip.total_crates} sọt
                </TableCell>
                <TableCell className="px-2 py-1.5 text-right font-mono tabular-nums">
                  {formatVnd(soloSum)}
                </TableCell>
                <TableCell className="px-2 py-1.5 text-right font-mono tabular-nums">
                  100%
                </TableCell>
                <TableCell className="px-2 py-1.5 text-right font-mono text-heading tabular-nums">
                  {formatVnd(allocatedSum)}
                </TableCell>
                <TableCell className="px-2 py-1.5 text-right font-mono tabular-nums">
                  {adjustmentSum > 0
                    ? `+${adjustmentSum.toLocaleString("vi-VN")}`
                    : adjustmentSum.toLocaleString("vi-VN")}
                </TableCell>
                <TableCell className="px-2 py-1.5 text-right font-mono text-status-ok tabular-nums">
                  {formatVnd(savingsSum)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </div>
    </div>
  );
}
