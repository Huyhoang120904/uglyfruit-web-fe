"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  Coins,
  Factory,
  FileWarning,
  Lock,
  QrCode,
  Route,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sprout,
  Truck,
} from "lucide-react";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MOCK_AUDIT_LOGS,
  MOCK_COMPLIANCE_ORGS,
  MOCK_DISPUTES,
  MOCK_FACTORY_SETTLEMENTS,
  MOCK_FEES,
  MOCK_GROWER_TRIPS,
  MOCK_KCS_HISTORY,
} from "@/lib/mock-flow-data";
import { formatKg, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

interface RiskItem {
  id: string;
  href: string;
  tone: "err" | "warn";
  badge: string;
  title: string;
  meta: string;
  code: string;
  Icon: typeof ShieldAlert;
}

const WORKSPACE_LAUNCHERS = [
  {
    href: "/factory/demands/preview",
    title: "Nhu cầu & Smart Match",
    desc: "Phân bổ nguyên lô, chốt ACID và xem tiêu chuẩn °Brix nhà máy.",
    Icon: Factory,
    tag: "Nhà máy",
  },
  {
    href: "/grower/offers",
    title: "Chào giá nguyên lô",
    desc: "Phản hồi đề xuất thu mua và xem chênh lệch cước ghép / lẻ.",
    Icon: Sprout,
    tag: "HTX / Vựa",
  },
  {
    href: "/qa/gate",
    title: "Nghiệm thu cổng xưởng",
    desc: "Đối chiếu cân cổng, °Brix và tỷ lệ khuyết tật với KCS từ xa.",
    Icon: ScanLine,
    tag: "KCS",
  },
  {
    href: "/carrier",
    title: "Chuyến & Thu cước 2T",
    desc: "Theo dõi chuyến đã điều phối, ePOD và xác nhận cước trực tiếp.",
    Icon: Truck,
    tag: "Nhà xe",
  },
  {
    href: "/consolidation",
    title: "Gom chuyến VietMap",
    desc: "Bản đồ gom lô, chặn cứng quá tải sọt chín mềm và lộ trình.",
    Icon: Route,
    tag: "Logistics",
  },
  {
    href: "/trace/LOT-DN-04",
    title: "QR công khai (Tầng 1)",
    desc: "Trang truy xuất đã ẩn PII, giá mua và chứng từ gốc.",
    Icon: QrCode,
    tag: "Công khai",
  },
  {
    href: "/d/TRIP-2612-01",
    title: "Mobile ePOD tài xế",
    desc: "Giao diện không đăng nhập, ẩn giá trái cây và phí nền tảng.",
    Icon: Smartphone,
    tag: "Tài xế",
  },
] as const;

export default function AdminDashboardPage() {
  const totalNetAcceptedKg = MOCK_FACTORY_SETTLEMENTS.reduce(
    (sum, item) => sum + item.netAcceptedKg,
    0,
  );
  const totalCo2eKg = MOCK_FACTORY_SETTLEMENTS.reduce(
    (sum, item) => sum + item.co2eSavedKg,
    0,
  );

  const verifiedFeeTotal = MOCK_FEES.reduce(
    (sum, item) => sum + (item.platformFeeVnd ?? 0),
    0,
  );
  const pendingBaselineCount = MOCK_FEES.filter(
    (item) => !item.baselineDocReady,
  ).length;

  const activeHoldbackTotal = MOCK_DISPUTES.filter(
    (d) => d.status !== "resolved",
  ).reduce((sum, d) => sum + d.holdbackVnd, 0);
  const activeDisputeCount = MOCK_DISPUTES.filter(
    (d) => d.status !== "resolved",
  ).length;

  const validShaOrgs = MOCK_COMPLIANCE_ORGS.filter((o) => o.sha256Valid).length;
  const shaPercent =
    MOCK_COMPLIANCE_ORGS.length > 0
      ? Math.round((validShaOrgs / MOCK_COMPLIANCE_ORGS.length) * 100)
      : 100;

  const riskItems: RiskItem[] = [
    ...MOCK_DISPUTES.filter(
      (d) => d.status !== "resolved" && d.gateEvidence.defectPct > 5,
    ).map((d) => ({
      id: `risk-disp-${d.id}`,
      href: "/admin/disputes",
      tone: "err" as const,
      badge: `Lỗi ${d.gateEvidence.defectPct.toFixed(1).replace(".", ",")}% (>5%)`,
      title: `Tranh chấp ${d.coopName} · đang tạm giữ ${formatVnd(d.holdbackVnd)}`,
      meta: `KCS ${d.kcsEvidence.weightKg} kg → Cổng ${d.gateEvidence.weightKg} kg`,
      code: d.code,
      Icon: ShieldAlert,
    })),
    ...MOCK_FEES.filter((f) => !f.baselineDocReady).map((f) => ({
      id: `risk-fee-${f.id}`,
      href: "/admin/fees",
      tone: "warn" as const,
      badge: "Chờ chứng từ baseline",
      title: `Chưa thể tính phí tiết kiệm cước cho ${f.coopName}`,
      meta: `Cước ghép hiện tại ${formatVnd(f.sharedFreightVnd)}`,
      code: f.lotCode,
      Icon: Coins,
    })),
    ...MOCK_KCS_HISTORY.filter((k) => k.action === "voided_on_edit").map(
      (k) => ({
        id: `risk-kcs-${k.id}`,
        href: "/qa/history",
        tone: "warn" as const,
        badge: "Phiếu KCS vô hiệu",
        title: `${k.coopName} · dữ liệu tăng lên v${k.dataVersion} sau ký duyệt`,
        meta: k.reason,
        code: k.lotCode,
        Icon: FileWarning,
      }),
    ),
    ...MOCK_GROWER_TRIPS.filter((t) => t.status === "hard_blocked").map(
      (t) => ({
        id: `risk-trip-${t.id}`,
        href: "/consolidation",
        tone: "err" as const,
        badge: `Quá tải ${t.cratesUsed}/${t.crateLimit}`,
        title: `Khóa xuất bến ${t.routeLabel}`,
        meta: t.blockReason ?? "Vượt giới hạn sọt chín mềm 3 tầng.",
        code: t.tripCode,
        Icon: AlertTriangle,
      }),
    ),
  ];

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      {/* 4 Crisp KPI Strip with Hairline Dividers */}
      <Card className="py-0">
        <div className="grid grid-cols-1 divide-y divide-border-subtle sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
          <div className="p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                Tổng{" "}
                <code className="font-mono text-[11px] text-heading">
                  net_accepted_kg
                </code>{" "}
                (FLW)
              </span>
              <ClipboardCheck className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
            <p className="mt-2 font-heading text-2xl font-semibold tracking-tight text-heading tabular-nums">
              {formatKg(totalNetAcceptedKg)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {MOCK_FACTORY_SETTLEMENTS.length} lô · Tránh phát thải{" "}
              {totalCo2eKg.toFixed(1).replace(".", ",")} kg CO₂e
            </p>
          </div>

          <div className="p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Phí nền tảng đã xác minh</span>
              <Coins className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
            <p className="mt-2 font-heading text-2xl font-semibold tracking-tight text-heading tabular-nums">
              {formatVnd(verifiedFeeTotal)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {pendingBaselineCount} lô chờ chứng từ baseline
            </p>
          </div>

          <div className="p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Quỹ tạm giữ 10%</span>
              <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
            <p className="mt-2 font-heading text-2xl font-semibold tracking-tight text-heading tabular-nums">
              {formatVnd(activeHoldbackTotal)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {activeDisputeCount} hồ sơ đang xử lý đối soát
            </p>
          </div>

          <div className="p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Toàn vẹn SHA-256</span>
              <ShieldCheck className="size-3.5 text-status-ok" aria-hidden="true" />
            </div>
            <p className="mt-2 flex items-baseline gap-2 font-heading text-2xl font-semibold tracking-tight text-heading tabular-nums">
              {shaPercent}%
              <span className="inline-flex items-center gap-1 rounded-md border border-status-ok-border bg-status-ok-bg px-1.5 py-0.5 font-sans text-[11px] font-medium text-status-ok">
                <span className="size-1.5 rounded-full bg-status-ok" aria-hidden="true" />
                Hợp lệ
              </span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {validShaOrgs}/{MOCK_COMPLIANCE_ORGS.length} tổ chức khớp chuỗi ký
            </p>
          </div>
        </div>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Active Risk Feed */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border-subtle pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold">
                Cảnh báo rủi ro đang mở
              </CardTitle>
              <Badge
                variant="outline"
                className="border-status-err-border bg-status-err-bg text-status-err tabular-nums"
              >
                {riskItems.length} mục
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Tranh chấp &gt;5%, chứng từ baseline thiếu, phiếu KCS vô hiệu và
              chuyến bị khóa tải.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border-subtle">
              {riskItems.map((item) => {
                const Icon = item.Icon;
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle/80"
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border",
                          item.tone === "err"
                            ? "border-status-err-border bg-status-err-bg text-status-err"
                            : "border-status-warn-border bg-status-warn-bg text-status-warn",
                        )}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-medium text-heading">
                            {item.code}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center rounded border px-1.5 py-0.5 text-[10.5px] font-medium leading-none",
                              item.tone === "err"
                                ? "border-status-err-border bg-status-err-bg text-status-err"
                                : "border-status-warn-border bg-status-warn-bg text-status-warn",
                            )}
                          >
                            {item.badge}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-heading">
                          {item.title}
                        </p>
                        <p className="text-[11.5px] leading-snug text-muted-foreground">
                          {item.meta}
                        </p>
                      </div>
                      <ArrowRight
                        className="mt-1 size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        {/* Quick Workspace Launchers */}
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-border-subtle pb-3">
            <CardTitle className="text-sm font-semibold">
              Lối tắt không gian làm việc
            </CardTitle>
            <CardDescription className="text-xs">
              Điều hướng nhanh tới các màn hình vận hành chính và liên kết truy
              xuất độc lập.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {WORKSPACE_LAUNCHERS.map((entry) => {
              const Icon = entry.Icon;
              return (
                <Link
                  key={entry.href}
                  href={entry.href}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-border-subtle bg-card p-3 transition-colors hover:border-border hover:bg-surface-subtle/60"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface-subtle text-heading">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-semibold text-heading">
                          {entry.title}
                        </p>
                        <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium leading-none text-muted-foreground">
                          {entry.tag}
                        </span>
                      </div>
                      <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">
                        {entry.desc}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-heading"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Latest Audit Log Snapshot */}
      <Card>
        <CardHeader className="border-b border-border-subtle pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-semibold">
                Nhật ký kiểm toán gần nhất
              </CardTitle>
              <CardDescription className="text-xs">
                Bản ghi bất biến phục vụ đối soát TT 17/2021 và báo cáo FLW.
              </CardDescription>
            </div>
            <Link
              href="/admin/compliance"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
            >
              Xem tuân thủ &amp; kiểm toán
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <ul className="divide-y divide-border-subtle">
              {MOCK_AUDIT_LOGS.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        log.status === "ok"
                          ? "bg-status-ok"
                          : "bg-status-warn",
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-heading">{log.action}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {log.actor} · {log.at}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-heading">
                      {log.entity}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {log.hashShort}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
