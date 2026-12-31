"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, Leaf, QrCode } from "lucide-react";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatKg, formatVnd } from "@/lib/format";
import {
  MOCK_FACTORY_SETTLEMENTS,
  type MockFactorySettlement,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type SettlementFilter = "all" | "verified" | "holdback" | "disputed";

const SETTLEMENT_STATUS_META: Record<
  MockFactorySettlement["status"],
  { label: string; dotClass: string; badgeClass: string }
> = {
  verified: {
    label: "Đã đối soát",
    dotClass: "bg-status-ok",
    badgeClass: "border-status-ok-border bg-status-ok-bg text-status-ok",
  },
  holdback: {
    label: "Tạm giữ 10%",
    dotClass: "bg-status-warn",
    badgeClass: "border-status-warn-border bg-status-warn-bg text-status-warn",
  },
  disputed: {
    label: "Đang tranh chấp",
    dotClass: "bg-status-err-bar",
    badgeClass: "border-status-err-border bg-status-err-bg text-status-err",
  },
};

export default function FactorySettlementPage() {
  const [filter, setFilter] = useState<SettlementFilter>("all");

  const stats = useMemo(() => {
    const totalDeclaredKg = MOCK_FACTORY_SETTLEMENTS.reduce(
      (sum, row) => sum + row.declaredKg,
      0,
    );
    const totalNetKg = MOCK_FACTORY_SETTLEMENTS.reduce(
      (sum, row) => sum + row.netAcceptedKg,
      0,
    );
    const rejectedKg = Math.max(0, totalDeclaredKg - totalNetKg);
    const rejectPctKg =
      totalDeclaredKg > 0 ? (rejectedKg / totalDeclaredKg) * 100 : 0;
    const highRejectLots = MOCK_FACTORY_SETTLEMENTS.filter(
      (row) => row.rejectedPct > 5,
    ).length;
    const rejectPctLots =
      MOCK_FACTORY_SETTLEMENTS.length > 0
        ? (highRejectLots / MOCK_FACTORY_SETTLEMENTS.length) * 100
        : 0;
    const totalCo2eKg = MOCK_FACTORY_SETTLEMENTS.reduce(
      (sum, row) => sum + row.co2eSavedKg,
      0,
    );
    const totalHoldbackVnd = MOCK_FACTORY_SETTLEMENTS.reduce(
      (sum, row) => sum + row.holdback10PctVnd,
      0,
    );

    return {
      totalDeclaredKg,
      totalNetKg,
      rejectedKg,
      rejectPctKg,
      highRejectLots,
      totalLots: MOCK_FACTORY_SETTLEMENTS.length,
      rejectPctLots,
      totalCo2eKg,
      totalHoldbackVnd,
    };
  }, []);

  const visibleRows = useMemo(() => {
    if (filter === "all") return MOCK_FACTORY_SETTLEMENTS;
    return MOCK_FACTORY_SETTLEMENTS.filter((row) => row.status === filter);
  }, [filter]);

  const showThresholdWarning = stats.rejectPctKg > 5 || stats.highRejectLots > 0;

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-semibold text-heading">
            Nghiệm thu cổng xưởng &amp; báo cáo ESG
          </h2>
          <p className="text-xs text-muted-foreground">
            Sổ đối soát thực nhận, tạm giữ 10% khi tranh chấp và khối lượng thất
            thoát thực phẩm (FLW) tránh thải Scope 3.
          </p>
        </div>
        <span className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md border border-status-ok-border bg-status-ok-bg px-2.5 text-xs font-medium text-status-ok">
          <Leaf className="size-3.5" aria-hidden="true" />
          <span>Scope 3 · {stats.totalCo2eKg.toFixed(1)} kg CO₂e</span>
        </span>
      </div>

      {showThresholdWarning ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-status-warn-border bg-status-warn-bg px-3.5 py-2.5 text-xs text-status-warn"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>
            Cảnh báo ngưỡng 30 ngày: Có{" "}
            <strong className="font-semibold tabular-nums">
              {stats.highRejectLots}/{stats.totalLots} lô (
              {stats.rejectPctLots.toFixed(1)}%)
            </strong>{" "}
            có tỷ lệ từ chối vượt 5% (tính theo khối lượng:{" "}
            <strong className="font-semibold tabular-nums">
              {stats.rejectPctKg.toFixed(1)}%
            </strong>
            ). Vui lòng rà soát biên bản cổng xưởng trước khi giải tỏa tạm giữ.
          </p>
        </div>
      ) : null}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle sm:grid-cols-4">
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Thực nhận cổng xưởng
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-heading tabular-nums">
            {formatKg(stats.totalNetKg)}
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
            Trên {formatKg(stats.totalDeclaredKg)} khai báo
          </p>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Tỷ lệ từ chối 30 ngày (% kg)
          </dt>
          <dd
            className={cn(
              "mt-1 font-heading text-lg font-semibold tabular-nums",
              stats.rejectPctKg > 5 ? "text-status-warn" : "text-heading",
            )}
          >
            {stats.rejectPctKg.toFixed(1)}%
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
            {formatKg(stats.rejectedKg)} chênh lệch cân
          </p>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Lô vượt ngưỡng 5% (% lô)
          </dt>
          <dd
            className={cn(
              "mt-1 font-heading text-lg font-semibold tabular-nums",
              stats.highRejectLots > 0 ? "text-status-warn" : "text-status-ok",
            )}
          >
            {stats.rejectPctLots.toFixed(1)}%
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
            {stats.highRejectLots} / {stats.totalLots} lô vượt 5%
          </p>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            ESG Scope 3 (FLW tránh thải)
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-status-ok tabular-nums">
            {formatKg(stats.totalNetKg)}
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
            Tương đương {stats.totalCo2eKg.toFixed(1)} kg CO₂e
          </p>
        </div>
      </dl>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-2.5">
          <div
            role="group"
            aria-label="Lọc trạng thái đối soát"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-surface-subtle p-0.5"
          >
            {(
              [
                { value: "all", label: "Tất cả" },
                { value: "verified", label: "Đã đối soát" },
                { value: "holdback", label: "Tạm giữ 10%" },
                { value: "disputed", label: "Đang tranh chấp" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
                className={cn(
                  "h-7 rounded-[5px] px-2.5 text-xs font-medium transition-colors",
                  filter === item.value
                    ? "bg-card text-heading shadow-xs"
                    : "text-muted-foreground hover:text-heading",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-[11.5px] text-muted-foreground tabular-nums">
            Tổng tạm giữ 10%:{" "}
            <strong className="font-medium text-heading">
              {formatVnd(stats.totalHoldbackVnd)}
            </strong>
          </span>
        </div>

        {visibleRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Không có biên bản nghiệm thu trong mục này.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[880px]">
              <TableHeader>
                <TableRow className="border-b border-border-subtle bg-surface-subtle/60 hover:bg-surface-subtle/60">
                  <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Kỳ &amp; Lô / Chuyến
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    HTX &amp; Giống
                  </TableHead>
                  <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    Thực nhận / Khai báo
                  </TableHead>
                  <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    Từ chối (%)
                  </TableHead>
                  <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    Giá trị / Tạm giữ 10%
                  </TableHead>
                  <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    CO₂e tránh thải
                  </TableHead>
                  <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Trạng thái
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRows.map((row) => {
                  const meta = SETTLEMENT_STATUS_META[row.status];
                  const overFivePct = row.rejectedPct > 5;
                  return (
                    <TableRow
                      key={row.id}
                      className="border-b border-border-subtle bg-card hover:bg-surface-subtle/40"
                    >
                      <TableCell className="px-4 py-3 text-xs">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/trace/${row.lotCode}`}
                            className="inline-flex items-center gap-1 font-mono font-semibold text-heading hover:underline tabular-nums"
                          >
                            <QrCode className="size-3" aria-hidden="true" />
                            <span>{row.lotCode}</span>
                          </Link>
                        </div>
                        <span className="mt-0.5 block text-[11px] text-muted-foreground tabular-nums">
                          {row.period} ·{" "}
                          <span className="font-mono">{row.tripCode}</span>
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-xs">
                        <span className="block font-medium text-heading">
                          {row.coopName}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          {row.cultivar}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-right text-xs tabular-nums">
                        <span className="block font-semibold text-heading">
                          {formatKg(row.netAcceptedKg)}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          / {formatKg(row.declaredKg)}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-right text-xs tabular-nums">
                        {overFivePct ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-status-warn-border bg-status-warn-bg px-2 py-0.5 text-[11px] font-semibold text-status-warn">
                            <AlertTriangle
                              className="size-3"
                              aria-hidden="true"
                            />
                            <span>{row.rejectedPct.toFixed(1)}%</span>
                          </span>
                        ) : (
                          <span className="font-medium text-status-ok">
                            {row.rejectedPct.toFixed(1)}%
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-3 py-3 text-right text-xs tabular-nums">
                        <span className="block font-semibold text-heading">
                          {formatVnd(row.fruitTotalVnd)}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          Tạm giữ: {formatVnd(row.holdback10PctVnd)}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-right text-xs font-medium text-status-ok tabular-nums">
                        {row.co2eSavedKg.toFixed(1)} kg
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
