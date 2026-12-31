"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeftRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Leaf,
  Loader2,
  LogIn,
  MapPin,
  Package,
  ShieldCheck,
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
import { MOCK_PUBLIC_TRACE } from "@/lib/mock-flow-data";
import { formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";

function QrGlyph({ seed, label }: { seed: string; label: string }) {
  const hash = seed
    .split("")
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) & 0xffffffff, 7);
  const cells: boolean[] = [];
  for (let i = 0; i < 49; i++) {
    const r = Math.floor(i / 7);
    const c = i % 7;
    const isCorner =
      (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
    cells.push(isCorner || ((hash >> (i % 24)) & 1) === 1);
  }

  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 7 7"
      role="img"
      aria-label={label}
      className="shrink-0 rounded border border-[#dbe6df] bg-white p-1"
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={(idx % 7) + 0.08}
            y={Math.floor(idx / 7) + 0.08}
            width="0.84"
            height="0.84"
            rx="0.14"
            fill="#144535"
          />
        ) : null,
      )}
    </svg>
  );
}

function PublicTraceContent() {
  const params = useParams<{ code?: string }>();
  const rawCode =
    typeof params?.code === "string"
      ? decodeURIComponent(params.code)
      : MOCK_PUBLIC_TRACE.code;

  const isExactSample =
    rawCode.toUpperCase() === MOCK_PUBLIC_TRACE.code.toUpperCase();
  const displayCode = isExactSample ? MOCK_PUBLIC_TRACE.code : rawCode;

  const [verifyState, setVerifyState] = useState<
    "idle" | "verifying" | "verified"
  >("idle");

  function handleVerifySha() {
    if (verifyState === "verifying") return;
    setVerifyState("verifying");
    window.setTimeout(() => {
      setVerifyState("verified");
      toast.success("Toàn vẹn chuỗi SHA-256 hợp lệ", {
        description: `Dữ liệu công khai lô ${displayCode} khớp bản ký lưu vết.`,
      });
    }, 650);
  }

  return (
    <div className="min-h-dvh bg-[#f7faf8] text-[#10211a]">
      {/* Calm Pine Light Header — No AuthGuard, No Sidebar */}
      <header className="sticky top-0 z-20 border-b border-[#dbe6df] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="sm" />
            <div className="min-w-0 leading-tight">
              <p className="truncate font-heading text-sm font-semibold text-[#10211a]">
                UglyFruit Supply
              </p>
              <p className="truncate text-[11px] text-[#52665d]">
                Truy xuất nguồn gốc nông sản
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-status-ok-border bg-status-ok-bg px-2 py-1 text-[11px] font-medium text-status-ok">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Tier 1 · Công khai
            </span>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden border-[#dbe6df] bg-white text-[#10211a] hover:bg-[#eef4f0] sm:inline-flex"
            >
              <Link href="/login">
                <LogIn className="size-3.5" aria-hidden="true" />
                Đăng nhập đối tác
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:px-6 sm:py-8"
      >
        {/* Strict Tier 1 Redaction Banner */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-[#dbe6df] bg-[#eef4f0] px-4 py-3 text-xs text-[#253830]"
        >
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-[#144535]"
            aria-hidden="true"
          />
          <div className="space-y-1 leading-relaxed">
            <p className="font-semibold text-[#10211a]">
              Chế độ bảo vệ dữ liệu Tầng 1 (đã ẩn thông tin nhạy cảm)
            </p>
            <p>{MOCK_PUBLIC_TRACE.redactionNotice}</p>
            {!isExactSample ? (
              <p className="text-[11px] text-[#52665d]">
                Đang hiển thị hồ sơ mẫu công khai{" "}
                <span className="font-mono font-medium text-[#10211a]">
                  {MOCK_PUBLIC_TRACE.code}
                </span>{" "}
                tương ứng mã tra cứu{" "}
                <span className="font-mono font-medium text-[#10211a]">
                  {displayCode}
                </span>
                .
              </p>
            ) : null}
          </div>
        </div>

        {/* Hero Lot Identity + 2-Way QR Bridge */}
        <Card className="border border-[#dbe6df] bg-white ring-0">
          <CardHeader className="border-b border-[#dbe6df] pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="font-mono text-lg font-semibold text-[#10211a]">
                    {displayCode}
                  </CardTitle>
                  <span className="rounded-md border border-[#dbe6df] bg-[#eef4f0] px-2 py-0.5 text-[11px] font-medium text-[#144535]">
                    {MOCK_PUBLIC_TRACE.ripeness}
                  </span>
                </div>
                <CardDescription className="text-xs text-[#52665d]">
                  {MOCK_PUBLIC_TRACE.cultivar} · {MOCK_PUBLIC_TRACE.gradeLabel}
                </CardDescription>
                <p className="inline-flex items-center gap-1.5 pt-0.5 text-xs font-medium text-[#10211a]">
                  <MapPin
                    className="size-3.5 shrink-0 text-[#144535]"
                    aria-hidden="true"
                  />
                  {MOCK_PUBLIC_TRACE.areaLabel}
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-[#dbe6df] bg-[#f7faf8] p-2">
                <QrGlyph
                  seed={MOCK_PUBLIC_TRACE.tripCode}
                  label={`QR chuyến ${MOCK_PUBLIC_TRACE.tripCode}`}
                />
                <ArrowLeftRight
                  className="size-3.5 text-[#52665d]"
                  aria-hidden="true"
                />
                <QrGlyph seed={displayCode} label={`QR lô ${displayCode}`} />
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-[#dbe6df] bg-[#f7faf8] p-3">
                <p className="text-[11px] text-[#52665d]">Khối lượng lô</p>
                <p className="mt-1 font-heading text-base font-semibold text-[#10211a] tabular-nums">
                  {formatKg(MOCK_PUBLIC_TRACE.weightKg)}
                </p>
              </div>
              <div className="rounded-lg border border-[#dbe6df] bg-[#f7faf8] p-3">
                <p className="text-[11px] text-[#52665d]">Quy cách đóng gói</p>
                <p className="mt-1 font-heading text-base font-semibold text-[#10211a] tabular-nums">
                  {MOCK_PUBLIC_TRACE.crates} sọt
                </p>
              </div>
              <div className="rounded-lg border border-[#dbe6df] bg-[#f7faf8] p-3">
                <p className="text-[11px] text-[#52665d]">Độ ngọt đo mẫu</p>
                <p className="mt-1 font-heading text-base font-semibold text-[#10211a] tabular-nums">
                  {MOCK_PUBLIC_TRACE.brix.toFixed(1).replace(".", ",")} °Brix
                </p>
              </div>
              <div className="rounded-lg border border-[#dbe6df] bg-[#f7faf8] p-3">
                <p className="text-[11px] text-[#52665d]">Khuyết tật bề mặt</p>
                <p className="mt-1 font-heading text-base font-semibold text-[#10211a] tabular-nums">
                  {MOCK_PUBLIC_TRACE.defectPct.toFixed(1).replace(".", ",")}%
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#dbe6df] pt-3 text-xs text-[#52665d]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-[#144535]" aria-hidden="true" />
                Thu hoạch:{" "}
                <strong className="font-medium text-[#10211a] tabular-nums">
                  {MOCK_PUBLIC_TRACE.harvestDate}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Package className="size-3.5 text-[#144535]" aria-hidden="true" />
                Tiếp nhận dự kiến:{" "}
                <strong className="font-medium text-[#10211a] tabular-nums">
                  {MOCK_PUBLIC_TRACE.receivedDate}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                Mã chuyến:{" "}
                <strong className="font-mono font-medium text-[#10211a]">
                  {MOCK_PUBLIC_TRACE.tripCode}
                </strong>
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Live SHA-256 Verification */}
        <Card className="border border-[#dbe6df] bg-white ring-0">
          <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-[#10211a]">
                  Chữ ký toàn vẹn dữ liệu (SHA-256)
                </p>
                {verifyState === "verified" ? (
                  <span className="inline-flex items-center gap-1 rounded border border-status-ok-border bg-status-ok-bg px-1.5 py-0.5 text-[11px] font-medium text-status-ok">
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    Toàn vẹn hợp lệ
                  </span>
                ) : null}
              </div>
              <p className="break-all rounded-md border border-[#dbe6df] bg-[#f7faf8] px-2.5 py-1.5 font-mono text-[11px] text-[#253830]">
                {MOCK_PUBLIC_TRACE.sha256Hash}
              </p>
              <p className="text-[11px] text-[#52665d] tabular-nums">
                Dấu thời gian xác thực: {MOCK_PUBLIC_TRACE.verifiedAt}
              </p>
            </div>

            <Button
              onClick={handleVerifySha}
              disabled={verifyState === "verifying"}
              className="shrink-0 bg-[#144535] text-white hover:bg-[#0f3629]"
            >
              {verifyState === "verifying" ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Đang kiểm tra...
                </>
              ) : verifyState === "verified" ? (
                <>
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Kiểm tra lại
                </>
              ) : (
                <>
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Xác minh chuỗi SHA-256 trực tiếp
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 2-Way Trip QR <-> Lot QR Timeline */}
        <Card className="border border-[#dbe6df] bg-white ring-0">
          <CardHeader className="border-b border-[#dbe6df] pb-3">
            <CardTitle className="text-sm font-semibold text-[#10211a]">
              Hành trình liên kết 2 chiều Trip QR ↔ Lot QR
            </CardTitle>
            <CardDescription className="text-xs text-[#52665d]">
              Đối chiếu liên thông từ điểm gom cấp xã/huyện/tỉnh tới cổng tiếp
              nhận nhà máy.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-[#dbe6df]">
              {MOCK_PUBLIC_TRACE.journey.map((step, index) => {
                const isVerified = step.status === "verified";
                return (
                  <li key={`${step.step}-${index}`} className="relative flex gap-3">
                    <span
                      className={cn(
                        "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border",
                        isVerified
                          ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                          : "border-[#dbe6df] bg-[#f7faf8] text-[#52665d]",
                      )}
                    >
                      {isVerified ? (
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Clock className="size-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 rounded-lg border border-[#dbe6df] bg-[#f7faf8] px-3 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#10211a]">
                          {step.step}
                        </p>
                        <span
                          className={cn(
                            "rounded border px-1.5 py-0.5 text-[10.5px] font-medium leading-none",
                            isVerified
                              ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                              : "border-[#dbe6df] bg-white text-[#52665d]",
                          )}
                        >
                          {isVerified ? "Đã xác thực" : "Chờ cập nhật"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11.5px] text-[#253830]">
                        {step.location}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#52665d] tabular-nums">
                        {step.at}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>

        {/* ESG Scope 3 Avoided FLW Card */}
        <Card className="border border-[#dbe6df] bg-[#eef4f0] ring-0">
          <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-status-ok-border bg-white text-[#144535]">
                <Leaf className="size-5" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#10211a]">
                  Tác động giảm thất thoát lương thực (ESG Scope 3 · FLW)
                </p>
                <p className="text-xs text-[#253830]">
                  Lô xoài chế biến này đã tránh phát thải{" "}
                  <strong className="font-semibold text-[#144535] tabular-nums">
                    {MOCK_PUBLIC_TRACE.co2eSavedKg.toFixed(1).replace(".", ",")}{" "}
                    kg CO₂e
                  </strong>{" "}
                  từ {formatKg(MOCK_PUBLIC_TRACE.weightKg)} nông sản được thu
                  mua thay vì bỏ lại vườn.
                </p>
              </div>
            </div>
            <div className="shrink-0 rounded-lg border border-[#dbe6df] bg-white px-3.5 py-2 text-center">
              <p className="font-heading text-xl font-semibold text-[#144535] tabular-nums">
                {MOCK_PUBLIC_TRACE.co2eSavedKg.toFixed(1).replace(".", ",")}
              </p>
              <p className="text-[10.5px] font-medium text-[#52665d]">
                kg CO₂e tránh được
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dbe6df] pt-4 text-xs text-[#52665d]">
          <Link href="/" className="font-medium text-[#144535] hover:underline">
            Về trang chủ UglyFruit Supply
          </Link>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-[#dbe6df] bg-white text-[#10211a] hover:bg-[#eef4f0]"
          >
            <Link href="/login">
              <LogIn className="size-3.5" aria-hidden="true" />
              Đăng nhập đối tác (Tier 2)
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}

export default function PublicTracePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#f7faf8] text-xs text-[#52665d]">
          Đang tải hồ sơ truy xuất công khai...
        </div>
      }
    >
      <PublicTraceContent />
    </Suspense>
  );
}
