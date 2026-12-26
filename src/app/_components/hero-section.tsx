"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Activity, ArrowRight, ShieldCheck, ThermometerSnowflake, WifiOff } from "lucide-react";
import { CountingNumber } from "@/components/animate-ui/primitives/texts/counting-number";
import { Button } from "@/components/ui/button";
import { SpecStatusBadge } from "@/components/status-badges";
import {
  computeFreshnessWindow,
  extractBrix,
  findFactoryLineSpec,
  getShortSpecLabel,
} from "@/components/lot-freshness";
import { formatBrix, formatKg } from "@/lib/format";
import { CULTIVAR_LABELS } from "@/lib/lot-contract";
import { useLandingSnapshot } from "@/app/_queries";
import { cn } from "@/lib/utils";

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HeroSection() {
  const { data: snapshot } = useLandingSnapshot();

  const totalLots = snapshot?.totalLots ?? 0;
  const totalKg = snapshot?.totalDeclaredKg ?? 0;
  const signedCount = snapshot?.signedCardsCount ?? 0;
  const apiConnected = snapshot?.apiConnected ?? false;
  const previewLots = snapshot?.previewLots ?? [];

  return (
    <section className="border-b border-border bg-card">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-16">
        <motion.div
          initial={{ opacity: 0.92, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
          className="space-y-6 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center gap-2">
            {apiConnected ? (
              <span className="status-pill inline-flex h-8 items-center gap-1.5 rounded-sm border border-status-ok-border bg-status-ok-bg px-2.5 font-mono text-[11px] font-bold text-status-ok tabular-nums">
                <Activity className="size-3.5" aria-hidden="true" />
                <span>
                  API trực tuyến
                  {snapshot?.latencyMs !== null && snapshot?.latencyMs !== undefined
                    ? ` · ${Math.round(snapshot.latencyMs)}ms`
                    : ""}
                </span>
              </span>
            ) : (
              <span className="status-pill inline-flex h-8 items-center gap-1.5 rounded-sm border border-status-warn-border bg-status-warn-bg px-2.5 font-mono text-[11px] font-bold text-status-warn">
                <WifiOff className="size-3.5" aria-hidden="true" />
                <span>Chờ kết nối backend</span>
              </span>
            )}
            <span className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-accent-border bg-accent-soft px-2.5 font-mono text-[11px] font-bold text-accent-ink tabular-nums">
              <ThermometerSnowflake className="size-3.5" aria-hidden="true" />
              <span>Kho mát 11,5°C · Hạn xuất ≤ 36h</span>
            </span>
          </div>

          <h1 className="font-heading text-3xl font-extrabold leading-[1.12] tracking-[-0.03em] text-heading sm:text-5xl">
            Kết nối xoài chế biến theo chất lượng thực, không đoán bằng cảm tính
          </h1>

          <p className="max-w-[60ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
            UglyFruit Supply hợp nhất 3 cổng vận hành trên cùng một nền tảng:
            <strong className="font-semibold text-foreground"> Nhà vườn / HTX</strong> khai báo lô nhanh,
            <strong className="font-semibold text-foreground"> Kiểm định QA/QC</strong> ký số SHA-256 theo tiêu chuẩn xưởng, và
            <strong className="font-semibold text-foreground"> Nhà máy chế biến</strong> giữ chỗ kg chính xác cho dây chuyền Puree, Nước ép và Sấy dẻo.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              asChild
              className="min-h-12 gap-2 rounded-md bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
            >
              <Link href="/login">
                <span>Vào bàn điều hành</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="min-h-12 gap-2 rounded-md border-border px-5 text-sm font-semibold text-heading hover:bg-surface-subtle"
            >
              <a href="#ba-cong-van-hanh">Khám phá 3 cổng vai trò</a>
            </Button>
          </div>

          <dl className="grid grid-cols-3 gap-4 border-t border-border-subtle pt-5">
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Lô trực tuyến
              </dt>
              <dd className="mt-1 font-mono text-2xl font-bold text-heading tabular-nums">
                <CountingNumber
                  number={totalLots}
                  initiallyStable
                  transition={{ stiffness: 120, damping: 24 }}
                />{" "}
                <span className="text-sm font-semibold text-muted-foreground">lô</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Tổng khối lượng
              </dt>
              <dd className="mt-1 font-mono text-2xl font-bold text-heading tabular-nums">
                {totalKg.toLocaleString("vi-VN")}{" "}
                <span className="text-sm font-semibold text-muted-foreground">kg</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Phiếu đã ký số
              </dt>
              <dd className="mt-1 font-mono text-2xl font-bold text-status-ok tabular-nums">
                <CountingNumber
                  number={signedCount}
                  initiallyStable
                  transition={{ stiffness: 120, damping: 24 }}
                />{" "}
                <span className="text-sm font-semibold text-muted-foreground">SHA</span>
              </dd>
            </div>
          </dl>
        </motion.div>

        <motion.div
          initial={{ opacity: 0.9, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT_EXPO }}
          className="lg:col-span-6"
        >
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between gap-2 bg-sidebar px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-sidebar-muted" aria-hidden="true" />
                <span className="font-heading text-sm font-bold">
                  Xem trước trực tiếp từ PostgreSQL 17
                </span>
              </div>
              <span className="rounded-sm bg-white/15 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums">
                {previewLots.length} lô gần nhất
              </span>
            </div>

            {previewLots.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Đang chờ dữ liệu lô từ API FastAPI. Hãy đăng nhập hoặc khởi động
                backend tại cổng 8000.
              </div>
            ) : (
              <div className="divide-y divide-border-subtle">
                {previewLots.map((lot) => {
                  const brix = extractBrix(lot);
                  const freshness = computeFreshnessWindow(lot);
                  const pureeSpec = findFactoryLineSpec(lot, "puree");
                  const lowSample = Boolean(lot.latest_grading_card?.low_sample_power);
                  const isUrgent = freshness.tone === "urgent";

                  return (
                    <div
                      key={lot.id}
                      className={cn(
                        "grid grid-cols-1 gap-3 px-4 py-3.5 sm:grid-cols-12 sm:items-center",
                        isUrgent ? "bg-row-urgent" : "bg-card",
                      )}
                    >
                      <div className="sm:col-span-5">
                        <p className="font-mono text-xs font-bold text-heading tabular-nums">
                          {lot.lot_code}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {CULTIVAR_LABELS[lot.cultivar]} · {lot.province} ·{" "}
                          <span className="font-mono tabular-nums">
                            {formatKg(lot.declared_weight_kg)}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 sm:col-span-4 sm:flex-col sm:items-start">
                        <span className="font-mono text-xs font-bold text-foreground tabular-nums">
                          {formatBrix(brix)}
                        </span>
                        {pureeSpec ? (
                          <SpecStatusBadge
                            status={pureeSpec.status}
                            label={getShortSpecLabel(pureeSpec, "puree", lowSample)}
                          />
                        ) : (
                          <span className="text-[11px] text-muted-foreground">
                            Chờ phiếu
                          </span>
                        )}
                      </div>

                      <div className="sm:col-span-3">
                        <span
                          className={cn(
                            "block font-mono text-[11px] font-bold tabular-nums",
                            freshness.tone === "urgent"
                              ? "text-status-err"
                              : freshness.tone === "info"
                                ? "text-accent-ink"
                                : "text-status-ok",
                          )}
                        >
                          {freshness.label}
                        </span>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-border-subtle">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              freshness.tone === "urgent"
                                ? "bg-status-err-bar"
                                : freshness.tone === "info"
                                  ? "bg-primary"
                                  : "bg-status-ok",
                            )}
                            style={{ width: `${freshness.fillPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface-subtle px-4 py-2.5 text-xs text-muted-foreground">
              <span>Bấm đăng nhập để thao tác tạo lô, ký số hoặc giữ chỗ kg.</span>
              <Link
                href="/qa"
                className="font-bold text-primary hover:text-primary-hover"
              >
                Mở ma trận QA/QC
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
