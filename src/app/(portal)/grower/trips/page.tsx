"use client";

import Link from "next/link";
import {
  AlertOctagon,
  ArrowUpRight,
  CheckCircle2,
  MapPin,
  QrCode,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import { Button } from "@/components/ui/button";
import { formatVnd } from "@/lib/format";
import { MOCK_GROWER_TRIPS } from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

const PAYMENT_LABELS = {
  paid: {
    label: "Đã thanh toán cước",
    className: "border-status-ok-border bg-status-ok-bg text-status-ok",
  },
  pending_transfer: {
    label: "Chờ chuyển khoản trực tiếp",
    className: "border-status-warn-border bg-status-warn-bg text-status-warn",
  },
  blocked: {
    label: "Tạm dừng thanh toán",
    className: "border-status-err-border bg-status-err-bg text-status-err",
  },
} as const;

export default function GrowerTripsPage() {
  const scheduledCount = MOCK_GROWER_TRIPS.filter(
    (t) => t.status !== "hard_blocked",
  ).length;
  const blockedCount = MOCK_GROWER_TRIPS.filter(
    (t) => t.status === "hard_blocked",
  ).length;
  const activeSavings = MOCK_GROWER_TRIPS.filter(
    (t) => t.status !== "hard_blocked",
  ).reduce((sum, t) => sum + t.savingVnd, 0);

  return (
    <div className="flex flex-col gap-4">
      <MockPreviewBanner />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-semibold text-heading">
            Chuyến ghép 2T của HTX
          </h2>
          <p className="text-xs text-muted-foreground">
            Theo dõi giới hạn sọt chín mềm (tối đa 84 sọt / 3 tầng), thứ tự lấy
            hàng ngược (LIFO) và mức tiết kiệm cước so với đi xe lẻ.
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-8.5 w-fit gap-1.5 rounded-md text-xs"
        >
          <Link href="/consolidation">
            Mở điều phối tuyến
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border-subtle bg-border-subtle sm:grid-cols-3">
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Chuyến hợp lệ đã xếp lịch
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-status-ok tabular-nums">
            {scheduledCount} chuyến
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Chuyến bị khóa cứng (vượt sọt)
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-status-err tabular-nums">
            {blockedCount} chuyến
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Hệ thống không tự động tách lô
          </p>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Tiết kiệm ước tính (chuyến hợp lệ)
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            +{formatVnd(activeSavings)}
          </dd>
        </div>
      </dl>

      <div className="space-y-4">
        {MOCK_GROWER_TRIPS.map((trip) => {
          const isBlocked = trip.status === "hard_blocked";
          const loadPct = Math.round((trip.cratesUsed / trip.crateLimit) * 100);
          const barPct = Math.min(100, loadPct);
          const paymentMeta = PAYMENT_LABELS[trip.paymentStatus];
          const routeStops = trip.routeLabel.split("→").map((s) => s.trim());
          const reverseStops = [...routeStops].reverse();

          return (
            <article
              key={trip.id}
              className={cn(
                "rounded-lg border p-5",
                isBlocked
                  ? "border-status-err-border bg-status-err-bg/35"
                  : "border-border-subtle bg-card",
              )}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-heading tabular-nums">
                      {trip.tripCode}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                        isBlocked
                          ? "border-status-err-border bg-status-err-bg text-status-err"
                          : "border-status-ok-border bg-status-ok-bg text-status-ok",
                      )}
                    >
                      {isBlocked ? (
                        <>
                          <AlertOctagon className="size-3" aria-hidden="true" />
                          Bị khóa xuất bến
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          Đủ điều kiện tải
                        </>
                      )}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                        paymentMeta.className,
                      )}
                    >
                      {paymentMeta.label}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-heading">
                    {trip.routeLabel}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {trip.vehicleLabel} · Khởi hành {trip.departureDate} · Lô{" "}
                    <span className="font-mono text-foreground">
                      {trip.lotCode}
                    </span>{" "}
                    · {trip.ripeness}
                  </p>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <p className="text-[11px] text-muted-foreground">
                    Tải trọng sọt ({trip.ripeness})
                  </p>
                  <p
                    className={cn(
                      "font-heading text-lg font-semibold tabular-nums",
                      isBlocked ? "text-status-err" : "text-heading",
                    )}
                  >
                    {trip.cratesUsed}/{trip.crateLimit} sọt
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      isBlocked ? "bg-status-err-bar" : "bg-status-ok",
                    )}
                    style={{ width: `${barPct}%` }}
                  />
                </div>
                <p className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                  <span>{loadPct}% giới hạn thùng xe 2T</span>
                  <span>
                    {isBlocked
                      ? `Vượt +${trip.cratesUsed - trip.crateLimit} sọt`
                      : `Còn dư ${trip.crateLimit - trip.cratesUsed} sọt`}
                  </span>
                </p>
              </div>

              {isBlocked && trip.blockReason ? (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-md border border-status-err-border bg-card px-3.5 py-2.5 text-xs text-status-err"
                >
                  <ShieldAlert
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="font-semibold">Khóa cứng an toàn tải trọng</p>
                    <p className="text-foreground">{trip.blockReason}</p>
                    <p className="text-[11.5px] text-muted-foreground">
                      HTX cần chủ động điều chỉnh số sọt hoặc chuyển sang chuyến
                      riêng 1T solo trước khi tài xế xuất bến.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-border-subtle pt-4 lg:grid-cols-2">
                <div className="space-y-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-heading">
                    <MapPin
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    Thứ tự bốc / dỡ hàng (ngược LIFO)
                  </h3>
                  <ol className="space-y-1.5">
                    {reverseStops.map((stop, idx) => (
                      <li
                        key={`${trip.id}-${stop}-${idx}`}
                        className="flex items-center gap-2.5 text-xs"
                      >
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-subtle text-[10.5px] font-semibold text-heading tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-foreground">
                          {stop}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {idx === 0
                            ? "Điểm dỡ đầu tiên (sát cửa)"
                            : idx === reverseStops.length - 1
                              ? "Điểm bốc đầu tiên (trong cùng)"
                              : "Điểm lấy trung gian"}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <dl className="grid grid-cols-3 gap-3 rounded-md bg-surface-subtle/70 p-3 text-xs">
                  <div>
                    <dt className="text-[11px] text-muted-foreground">
                      Cước đi lẻ
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {formatVnd(trip.soloFreightVnd)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">
                      Cước ghép 2T
                    </dt>
                    <dd className="mt-0.5 font-semibold text-heading tabular-nums">
                      {formatVnd(trip.sharedFreightVnd)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">
                      Chênh lệch
                    </dt>
                    <dd className="mt-0.5 font-semibold text-status-ok tabular-nums">
                      +{formatVnd(trip.savingVnd)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 rounded-md text-xs"
                >
                  <Link href="/consolidation">
                    <Truck className="size-3.5" aria-hidden="true" />
                    Xem điều phối
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 rounded-md text-xs"
                >
                  <Link href="/trace/LOT-DN-04">
                    <QrCode className="size-3.5" aria-hidden="true" />
                    Truy xuất LOT-DN-04
                  </Link>
                </Button>
                {!isBlocked ? (
                  <Button
                    asChild
                    size="sm"
                    className="h-8 gap-1.5 rounded-md bg-primary text-xs text-primary-foreground hover:bg-primary-hover"
                  >
                    <Link href="/d/TRIP-2612-01">
                      Link tài xế
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    disabled
                    className="h-8 rounded-md text-xs"
                  >
                    Khóa link tài xế
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
