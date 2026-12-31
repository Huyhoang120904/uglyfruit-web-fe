"use client";

import { Suspense, useState } from "react";
import { useParams } from "next/navigation";
import {
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  EyeOff,
  MapPin,
  Navigation,
  QrCode,
  Tag,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  MOCK_DRIVER_TRIP,
  type MockDriverStop,
} from "@/lib/mock-flow-data";
import { formatKg, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

type DriverTab = "route" | "epod" | "qr";

interface DriverStopState extends MockDriverStop {
  bayChecked: boolean;
}

function CompactQrSvg({ seed, size = 128 }: { seed: string; size?: number }) {
  const hash = seed
    .split("")
    .reduce((acc, ch) => (acc * 33 + ch.charCodeAt(0)) & 0xffffffff, 13);
  const cells: boolean[] = [];
  for (let i = 0; i < 81; i++) {
    const r = Math.floor(i / 9);
    const c = i % 9;
    const finder =
      (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
    cells.push(finder || ((hash >> (i % 27)) & 1) === 1);
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 9 9"
      role="img"
      aria-label={`Mã QR ${seed}`}
      className="shrink-0 rounded-lg border border-border-subtle bg-white p-2"
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={(idx % 9) + 0.08}
            y={Math.floor(idx / 9) + 0.08}
            width="0.84"
            height="0.84"
            rx="0.14"
            fill="#09090b"
          />
        ) : null,
      )}
    </svg>
  );
}

function DriverEpodContent() {
  const params = useParams<{ token?: string }>();
  const rawToken =
    typeof params?.token === "string"
      ? decodeURIComponent(params.token)
      : MOCK_DRIVER_TRIP.tripCode;

  const [tab, setTab] = useState<DriverTab>("route");
  const [stops, setStops] = useState<DriverStopState[]>(() =>
    MOCK_DRIVER_TRIP.stops.map((s) => ({
      ...s,
      bayChecked: s.hasWeighTicketPhoto && s.hasTruckBedPhoto,
    })),
  );

  // Reverse pickup order (<= 3 stops)
  const reverseOrderedStops = [...stops].sort((a, b) => b.order - a.order);

  const completedEpodCount = stops.filter(
    (s) => s.hasWeighTicketPhoto && s.hasTruckBedPhoto && s.bayChecked,
  ).length;
  const paidCount = stops.filter((s) => s.paymentState === "paid").length;

  function toggleBayCheck(lotCode: string) {
    setStops((prev) =>
      prev.map((s) =>
        s.lotCode === lotCode ? { ...s, bayChecked: !s.bayChecked } : s,
      ),
    );
  }

  function togglePhoto(
    lotCode: string,
    field: "hasWeighTicketPhoto" | "hasTruckBedPhoto",
  ) {
    const label = field === "hasWeighTicketPhoto" ? "Phiếu cân" : "Thùng xe";
    setStops((prev) =>
      prev.map((s) => {
        if (s.lotCode !== lotCode) return s;
        const nextVal = !s[field];
        if (nextVal) {
          toast.success(`Đã đính kèm ảnh ${label} (${lotCode})`);
        } else {
          toast.info(`Đã bỏ chọn ảnh ${label} (${lotCode})`);
        }
        return { ...s, [field]: nextVal };
      }),
    );
  }

  function togglePayment(lotCode: string) {
    setStops((prev) =>
      prev.map((s) => {
        if (s.lotCode !== lotCode) return s;
        const nextPaid = s.paymentState !== "paid";
        if (nextPaid) {
          toast.success(`Đã xác nhận thu cước (${lotCode})`, {
            description: `${s.coopName} · ${formatVnd(s.freightShareVnd)}`,
          });
        } else {
          toast.info(`Chuyển về chờ chuyển khoản VietQR (${lotCode})`);
        }
        return {
          ...s,
          paymentState: nextPaid ? "paid" : "awaiting_vietqr",
        };
      }),
    );
  }

  async function handleCopyQrPayload() {
    try {
      await navigator.clipboard.writeText(MOCK_DRIVER_TRIP.qrPayload);
      toast.success("Đã sao chép chuỗi QR chuyến");
    } catch {
      toast.info(MOCK_DRIVER_TRIP.qrPayload);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col border-x border-border-subtle bg-background">
      {/* Compact Sticky Driver Header */}
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-card px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="sm" />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <p className="truncate font-mono text-sm font-semibold text-heading">
                  {MOCK_DRIVER_TRIP.tripCode}
                </p>
                <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-heading">
                  {MOCK_DRIVER_TRIP.vehiclePlate}
                </span>
              </div>
              <p className="truncate text-[11px] text-muted-foreground">
                {MOCK_DRIVER_TRIP.factoryGateLabel}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-md border border-status-ok-border bg-status-ok-bg px-2 py-1 text-[11px] font-semibold text-status-ok tabular-nums">
            {MOCK_DRIVER_TRIP.cratesLoaded}/{MOCK_DRIVER_TRIP.crateLimit} sọt
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="tabular-nums">
            Giờ về cổng: {MOCK_DRIVER_TRIP.targetArrival}
          </span>
          <span>{MOCK_DRIVER_TRIP.ripeness}</span>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main id="main-content" className="flex-1 space-y-3 px-4 py-3.5 pb-24">
        {/* Subtle Redaction Notice */}
        <div
          role="note"
          className="flex items-start gap-2 rounded-lg border border-border-subtle bg-card px-3 py-2 text-[11.5px] text-muted-foreground"
        >
          <EyeOff className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <p className="leading-snug">
            {MOCK_DRIVER_TRIP.redactionNote}
            {rawToken.toUpperCase() !== MOCK_DRIVER_TRIP.tripCode.toUpperCase()
              ? ` (Liên kết mẫu cho mã ${rawToken}.)`
              : null}
          </p>
        </div>

        {/* Tab 1: Reverse-order Route (<=3 stops) */}
        {tab === "route" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-heading">
                Thứ tự đón hàng (xếp ngược vào thùng xe)
              </h2>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {reverseOrderedStops.length} điểm đón
              </span>
            </div>

            {reverseOrderedStops.map((stop, idx) => {
              const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.mapsQuery)}`;
              const isDone =
                stop.hasWeighTicketPhoto && stop.hasTruckBedPhoto;

              return (
                <Card key={stop.lotCode} size="sm">
                  <CardContent className="space-y-3 pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-subtle font-heading text-xs font-semibold text-heading tabular-nums">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-heading">
                            {stop.coopName}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Thứ tự đón gốc #{stop.order} ·{" "}
                            <span className="font-mono text-heading">
                              {stop.lotCode}
                            </span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "rounded border px-1.5 py-0.5 text-[10.5px] font-medium",
                          isDone
                            ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                            : "border-status-warn-border bg-status-warn-bg text-status-warn",
                        )}
                      >
                        {isDone ? "Đủ ePOD" : "Chưa xong"}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {stop.commune}, {stop.district}, {stop.province}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Tag className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">
                          {stop.crates} sọt ({formatKg(stop.weightKg)}) ·{" "}
                          {stop.bayTag}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        asChild
                        variant="outline"
                        className="min-h-10 flex-1 text-xs"
                      >
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Navigation className="size-3.5" aria-hidden="true" />
                          Mở Google Maps
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      </Button>
                      <Button
                        variant="default"
                        className="min-h-10 text-xs"
                        onClick={() => setTab("epod")}
                      >
                        Kiểm nhận
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {/* Final Factory Gate Card */}
            <Card size="sm" className="bg-surface-subtle">
              <CardContent className="flex items-center gap-3 pt-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-card text-heading">
                  <Truck className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-heading">
                    Điểm trả cuối: {MOCK_DRIVER_TRIP.factoryGateLabel}
                  </p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    Dự kiến có mặt: {MOCK_DRIVER_TRIP.targetArrival}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}

        {/* Tab 2: ePOD Receiving Checklist (2 mandatory photos!) */}
        {tab === "epod" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-heading">
                Checklist nhận hàng &amp; 2 ảnh bắt buộc
              </h2>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                Hoàn tất {completedEpodCount}/{stops.length} lô
              </span>
            </div>

            {reverseOrderedStops.map((stop) => {
              const photosOk =
                stop.hasWeighTicketPhoto && stop.hasTruckBedPhoto;
              return (
                <Card key={stop.lotCode} size="sm">
                  <CardHeader className="border-b border-border-subtle pb-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-xs font-semibold">
                          {stop.coopName}
                        </CardTitle>
                        <CardDescription className="text-[11px]">
                          <span className="font-mono text-heading">
                            {stop.lotCode}
                          </span>{" "}
                          · {stop.crates} sọt · {formatKg(stop.weightKg)}
                        </CardDescription>
                      </div>
                      <span
                        className={cn(
                          "rounded border px-1.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap",
                          photosOk
                            ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                            : "border-status-warn-border bg-status-warn-bg text-status-warn",
                        )}
                      >
                        {photosOk ? "Đủ 2 ảnh bắt buộc" : "Thiếu ảnh ePOD"}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-2.5 pt-3">
                    {/* Bay / Color Tag Checklist Toggle */}
                    <button
                      type="button"
                      onClick={() => toggleBayCheck(stop.lotCode)}
                      aria-pressed={stop.bayChecked}
                      className={cn(
                        "flex min-h-11 w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                        stop.bayChecked
                          ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                          : "border-border-subtle bg-card text-heading hover:bg-surface-subtle",
                      )}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <Tag className="size-3.5 shrink-0" aria-hidden="true" />
                        Thẻ màu &amp; khoang: {stop.bayTag}
                      </span>
                      <span
                        className={cn(
                          "flex size-5 items-center justify-center rounded border",
                          stop.bayChecked
                            ? "border-status-ok bg-status-ok text-white"
                            : "border-border bg-white",
                        )}
                      >
                        {stop.bayChecked ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : null}
                      </span>
                    </button>

                    {/* 2 Mandatory ePOD Photo Check Toggles */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          togglePhoto(stop.lotCode, "hasWeighTicketPhoto")
                        }
                        aria-pressed={stop.hasWeighTicketPhoto}
                        className={cn(
                          "flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-center text-xs font-medium transition-colors",
                          stop.hasWeighTicketPhoto
                            ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                            : "border-border-subtle bg-card text-heading hover:bg-surface-subtle",
                        )}
                      >
                        {stop.hasWeighTicketPhoto ? (
                          <CheckCircle2 className="size-4" aria-hidden="true" />
                        ) : (
                          <Camera className="size-4" aria-hidden="true" />
                        )}
                        <span>Phiếu cân</span>
                        <span className="text-[10px] opacity-80">
                          {stop.hasWeighTicketPhoto
                            ? "Đã chụp"
                            : "Bắt buộc chụp"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          togglePhoto(stop.lotCode, "hasTruckBedPhoto")
                        }
                        aria-pressed={stop.hasTruckBedPhoto}
                        className={cn(
                          "flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-center text-xs font-medium transition-colors",
                          stop.hasTruckBedPhoto
                            ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                            : "border-border-subtle bg-card text-heading hover:bg-surface-subtle",
                        )}
                      >
                        {stop.hasTruckBedPhoto ? (
                          <CheckCircle2 className="size-4" aria-hidden="true" />
                        ) : (
                          <Camera className="size-4" aria-hidden="true" />
                        )}
                        <span>Thùng xe</span>
                        <span className="text-[10px] opacity-80">
                          {stop.hasTruckBedPhoto
                            ? "Đã chụp"
                            : "Bắt buộc chụp"}
                        </span>
                      </button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : null}

        {/* Tab 3: Trip QR & Direct VietQR Freight Collection */}
        {tab === "qr" ? (
          <div className="space-y-3">
            <Card size="sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold">
                  Trip QR trình diện cổng cân
                </CardTitle>
                <CardDescription className="text-[11px]">
                  Đưa mã này cho KCS cổng để liên kết tự động các lô trên xe.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-3 pb-4">
                <CompactQrSvg seed={MOCK_DRIVER_TRIP.qrPayload} size={136} />
                <code className="rounded border border-border-subtle bg-surface-subtle px-2.5 py-1 font-mono text-[11px] text-heading">
                  {MOCK_DRIVER_TRIP.qrPayload}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-10"
                  onClick={() => void handleCopyQrPayload()}
                >
                  <Copy className="size-3.5" aria-hidden="true" />
                  Sao chép mã chuyến
                </Button>
              </CardContent>
            </Card>

            <div className="flex items-center justify-between pt-1">
              <h2 className="text-xs font-semibold text-heading">
                Thu cước vận chuyển VietQR theo vựa
              </h2>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                Đã thu {paidCount}/{stops.length} điểm
              </span>
            </div>

            {stops.map((stop) => {
              const paid = stop.paymentState === "paid";
              return (
                <Card key={stop.lotCode} size="sm">
                  <CardContent className="flex items-center gap-3 pt-3">
                    <CompactQrSvg
                      seed={`VIETQR-${stop.lotCode}-${stop.freightShareVnd}`}
                      size={72}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-heading">
                          {stop.coopName}
                        </p>
                        <span
                          className={cn(
                            "shrink-0 rounded border px-1.5 py-0.5 text-[10.5px] font-medium",
                            paid
                              ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                              : "border-status-warn-border bg-status-warn-bg text-status-warn",
                          )}
                        >
                          {paid ? "Đã thu" : "Chờ VietQR"}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {stop.lotCode}
                      </p>
                      <p className="font-heading text-sm font-semibold text-heading tabular-nums">
                        Cước phần vựa: {formatVnd(stop.freightShareVnd)}
                      </p>
                      <Button
                        size="sm"
                        variant={paid ? "outline" : "default"}
                        className="mt-1 min-h-10 w-full text-xs"
                        onClick={() => togglePayment(stop.lotCode)}
                      >
                        {paid ? "Đã nhận tiền cước" : "Xác nhận đã thu cước"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : null}
      </main>

      {/* Fixed Bottom Navigation — 3 tabs with >=48px (min-h-12) touch targets */}
      <nav
        aria-label="Điều hướng tài xế"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-border-subtle bg-card/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xs"
      >
        <div className="grid grid-cols-3 gap-1 py-1.5">
          {(
            [
              { key: "route", label: "Lộ trình", Icon: Navigation },
              { key: "epod", label: "Nhận hàng ePOD", Icon: ClipboardCheck },
              { key: "qr", label: "QR & Thu cước", Icon: QrCode },
            ] as const
          ).map(({ key, label, Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent-ink"
                    : "text-muted-foreground hover:bg-surface-subtle hover:text-heading",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function DriverEpodPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-dvh max-w-md items-center justify-center border-x border-border-subtle bg-background text-xs text-muted-foreground">
          Đang tải chuyến vận chuyển...
        </div>
      }
    >
      <DriverEpodContent />
    </Suspense>
  );
}
