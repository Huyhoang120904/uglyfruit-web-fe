"use client";

import { useMemo } from "react";
import { AlertTriangle, RotateCcw, Search } from "lucide-react";
import { CountingNumber } from "@/components/animate-ui/primitives/texts/counting-number";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SpecStatusBadge } from "@/components/status-badges";
import {
  computeFreshnessWindow,
  extractBrix,
  findFactoryLineSpec,
  getShortSpecLabel,
  isLotPureeReady,
  needsFirmnessMeasurement,
  type FactoryLineKey,
} from "@/components/lot-freshness";
import { formatBrix, formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useOpsUIStore } from "@/store/ops-ui-provider";
import type { MatrixPreset } from "@/store/ops-ui-store";
import {
  CULTIVAR_LABELS,
  LOT_STATUS_LABELS,
  type LotRead,
  type LotStatus,
} from "@/app/(portal)/qa/_schemas";
import { useQALots } from "@/app/(portal)/qa/_queries";
import { QALotSheet } from "@/app/(portal)/qa/_components/qa-lot-sheet";

const FACTORY_COLUMNS: Array<{ key: FactoryLineKey; label: string }> = [
  { key: "puree", label: "Puree" },
  { key: "juice", label: "Nước ép" },
  { key: "drying", label: "Sấy dẻo" },
];

export function QAWorkbench() {
  const lotFilters = useOpsUIStore((state) => state.lotFilters);
  const setLotFilters = useOpsUIStore((state) => state.setLotFilters);
  const resetLotFilters = useOpsUIStore((state) => state.resetLotFilters);
  const selectedLotId = useOpsUIStore((state) => state.selectedLotId);
  const setSelectedLotId = useOpsUIStore((state) => state.setSelectedLotId);

  const lotsQuery = useQALots({
    status: lotFilters.status,
    cultivar: lotFilters.cultivar,
    search: lotFilters.search,
  });

  const allLots = useMemo(
    () => lotsQuery.data?.items ?? [],
    [lotsQuery.data?.items],
  );

  const stats = useMemo(() => {
    const totalKg = allLots.reduce((sum, lot) => sum + lot.declared_weight_kg, 0);
    const pureeReadyCount = allLots.filter(isLotPureeReady).length;
    const awaitingFirmnessCount = allLots.filter(needsFirmnessMeasurement).length;
    const urgentCount = allLots.filter(
      (lot) => computeFreshnessWindow(lot).tone === "urgent",
    ).length;

    return {
      totalLots: allLots.length,
      totalKg,
      pureeReadyCount,
      awaitingFirmnessCount,
      urgentCount,
    };
  }, [allLots]);

  const displayedLots = useMemo(() => {
    if (lotFilters.matrixPreset === "puree_ready") {
      return allLots.filter(isLotPureeReady);
    }
    if (lotFilters.matrixPreset === "urgent") {
      return allLots.filter(
        (lot) => computeFreshnessWindow(lot).tone === "urgent",
      );
    }
    return allLots;
  }, [allLots, lotFilters.matrixPreset]);

  const hasActiveFilter =
    lotFilters.status !== "all" ||
    lotFilters.cultivar !== "all" ||
    lotFilters.search.trim() !== "" ||
    lotFilters.matrixPreset !== "all";

  const presetChips: Array<{ id: MatrixPreset; label: string; count: number }> = [
    { id: "all", label: "Tất cả", count: stats.totalLots },
    { id: "puree_ready", label: "Đạt Puree", count: stats.pureeReadyCount },
    { id: "urgent", label: "Xuất gấp", count: stats.urgentCount },
  ];

  function renderFactoryCell(lot: LotRead, lineKey: FactoryLineKey) {
    const spec = findFactoryLineSpec(lot, lineKey);
    const lowSample = Boolean(lot.latest_grading_card?.low_sample_power);
    if (!spec) {
      return (
        <span className="text-xs font-medium text-muted-foreground">
          Chờ phiếu
        </span>
      );
    }
    return (
      <SpecStatusBadge
        status={spec.status}
        label={getShortSpecLabel(spec, lineKey, lowSample)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <dl
        aria-label="Chỉ số kho lạnh và tương thích xưởng"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Lô trong kho lạnh
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-heading tabular-nums">
            <CountingNumber number={stats.totalLots} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {formatKg(stats.totalKg)} Xoài Keo &amp; Đài Loan
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Sẵn sàng Xưởng Puree
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-status-ok tabular-nums">
            <CountingNumber number={stats.pureeReadyCount} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            Đạt ≥ 12.5 °Brix · n ≥ 48
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Chờ đo độ cứng (Sấy)
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-primary tabular-nums">
            <CountingNumber number={stats.awaitingFirmnessCount} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Cần Penetrometer trước 13:00
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Cần xuất gấp (&lt; 12h)
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-status-err-bar tabular-nums">
            <CountingNumber number={stats.urgentCount} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Ưu tiên ghép xe 2 tấn #01
          </p>
        </div>
      </dl>

      <section
        aria-label="Ma trận tương thích 3 xưởng và cửa sổ độ tươi"
        className="overflow-hidden rounded-lg border border-border bg-card"
      >
        <div className="flex flex-col gap-3 border-b border-border-subtle bg-surface-subtle px-4 py-3 md:flex-row md:items-center md:justify-between">
          <h2 className="font-heading text-base font-extrabold text-heading">
            Phân luồng trực tiếp theo 3 dây chuyền chế biến (Puree · Nước ép ·
            Sấy dẻo)
          </h2>

          <div
            role="group"
            aria-label="Lọc nhanh theo nhóm ưu tiên"
            className="flex flex-wrap items-center gap-2"
          >
            {presetChips.map((chip) => {
              const active = lotFilters.matrixPreset === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setLotFilters({ matrixPreset: chip.id })}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex min-h-8 items-center rounded-md border px-3 text-xs font-semibold transition-colors",
                    active
                      ? "border-heading bg-heading text-white"
                      : "border-border bg-card text-foreground hover:bg-accent-soft hover:text-heading",
                  )}
                >
                  {chip.label} ({chip.count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-b border-border-subtle bg-card px-4 py-3 md:flex-row md:items-end">
          <div className="flex-1 space-y-1">
            <Label
              htmlFor="qa-search"
              className="text-[11px] font-semibold text-muted-foreground"
            >
              Tìm mã lô, HTX hoặc tỉnh
            </Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="qa-search"
                type="search"
                placeholder="LOT-DN, Xuân Lộc, Tiền Giang…"
                value={lotFilters.search}
                onChange={(e) => setLotFilters({ search: e.target.value })}
                className="min-h-10 rounded-md pl-9 text-sm"
              />
            </div>
          </div>

          <div className="w-full space-y-1 md:w-44">
            <Label
              htmlFor="qa-status"
              className="text-[11px] font-semibold text-muted-foreground"
            >
              Trạng thái lô
            </Label>
            <Select
              value={lotFilters.status}
              onValueChange={(value) => setLotFilters({ status: value })}
            >
              <SelectTrigger id="qa-status" className="min-h-10 w-full rounded-md text-sm">
                <SelectValue placeholder="Tất cả trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                {(Object.keys(LOT_STATUS_LABELS) as LotStatus[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {LOT_STATUS_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full space-y-1 md:w-40">
            <Label
              htmlFor="qa-cultivar"
              className="text-[11px] font-semibold text-muted-foreground"
            >
              Giống xoài
            </Label>
            <Select
              value={lotFilters.cultivar}
              onValueChange={(value) => setLotFilters({ cultivar: value })}
            >
              <SelectTrigger id="qa-cultivar" className="min-h-10 w-full rounded-md text-sm">
                <SelectValue placeholder="Tất cả giống" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả giống</SelectItem>
                <SelectItem value="xoai_keo">{CULTIVAR_LABELS.xoai_keo}</SelectItem>
                <SelectItem value="xoai_dai_loan">
                  {CULTIVAR_LABELS.xoai_dai_loan}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilter ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-10 gap-1.5 rounded-md"
              onClick={resetLotFilters}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Xoá lọc</span>
            </Button>
          ) : null}
        </div>

        {lotsQuery.isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : lotsQuery.isError ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-2 p-6 text-sm text-status-err"
          >
            <span className="flex items-center gap-2 font-bold">
              <AlertTriangle className="size-4" aria-hidden="true" />
              Không thể tải ma trận lô từ backend
            </span>
            <p className="text-muted-foreground">
              {lotsQuery.error instanceof Error ? lotsQuery.error.message : ""}
            </p>
          </div>
        ) : displayedLots.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Không tìm thấy lô phù hợp điều kiện lọc.
          </div>
        ) : (
          <>
            <p className="border-b border-border-subtle bg-surface-subtle/50 px-4 py-1.5 text-[11px] font-medium text-muted-foreground lg:hidden">
              Vuốt ngang bảng để xem đủ 3 xưởng và đồng hồ độ tươi.
            </p>
            <div className="overflow-x-auto">
              <Table className="min-w-[920px] table-fixed">
                <TableCaption className="sr-only">
                  Ma trận tương thích 3 dây chuyền chế biến và cửa sổ độ tươi
                  dành cho kiểm định QA/QC.
                </TableCaption>
                <colgroup>
                  <col className="w-[20%]" />
                  <col className="w-[14%]" />
                  <col className="w-[13%]" />
                  <col className="w-[13%]" />
                  <col className="w-[13%]" />
                  <col className="w-[15%]" />
                  <col className="w-[12%]" />
                </colgroup>
                <TableHeader>
                  <TableRow className="border-b border-border bg-surface-subtle hover:bg-surface-subtle">
                    <TableHead scope="col" className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-muted-foreground">
                      Mã lô &amp; Vùng
                    </TableHead>
                    <TableHead scope="col" className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-muted-foreground">
                      Giống · Kg
                    </TableHead>
                    <TableHead scope="col" className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-muted-foreground">
                      °Brix · Mẫu
                    </TableHead>
                    {FACTORY_COLUMNS.map((col) => (
                      <TableHead
                        key={col.key}
                        scope="col"
                        className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-muted-foreground"
                      >
                        {col.label}
                      </TableHead>
                    ))}
                    <TableHead scope="col" className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-muted-foreground">
                      Độ tươi còn
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedLots.map((lot) => {
                    const brix = extractBrix(lot);
                    const card = lot.latest_grading_card;
                    const freshness = computeFreshnessWindow(lot);
                    const isUrgent = freshness.tone === "urgent";
                    const isSelected = selectedLotId === lot.id;
                    const lowSample = Boolean(card?.low_sample_power);

                    return (
                      <TableRow
                        key={lot.id}
                        data-state={isSelected ? "selected" : undefined}
                        onClick={() => setSelectedLotId(lot.id)}
                        className={cn(
                          "cursor-pointer border-b border-border-subtle transition-colors",
                          isUrgent
                            ? "bg-row-urgent hover:bg-[#FEF3C7]/60"
                            : "bg-card hover:bg-surface-subtle",
                          isSelected && "bg-accent-soft",
                        )}
                      >
                        <TableCell className="px-3.5 py-3 align-middle">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLotId(lot.id);
                            }}
                            className="w-full text-left focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            <span className="block truncate font-mono text-[13px] font-bold text-foreground tabular-nums">
                              {lot.lot_code}
                            </span>
                            <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                              {lot.farm_name}, {lot.province}
                            </span>
                          </button>
                        </TableCell>
                        <TableCell className="px-3.5 py-3 align-middle">
                          <span className="block text-[13px] font-bold text-foreground">
                            {CULTIVAR_LABELS[lot.cultivar]}
                          </span>
                          <span className="mt-0.5 block font-mono text-[11px] text-muted-foreground tabular-nums">
                            {formatKg(lot.declared_weight_kg)}
                          </span>
                        </TableCell>
                        <TableCell className="px-3.5 py-3 align-middle font-mono tabular-nums">
                          <span className="block text-[13px] font-bold text-foreground">
                            {formatBrix(brix)}
                          </span>
                          <span
                            className={cn(
                              "mt-0.5 block text-[11px]",
                              lowSample
                                ? "font-bold text-status-err"
                                : "text-muted-foreground",
                            )}
                          >
                            {card ? `n=${card.fruits_inspected}/60` : "Chưa lấy mẫu"}
                          </span>
                        </TableCell>
                        {FACTORY_COLUMNS.map((col) => (
                          <TableCell
                            key={col.key}
                            className="px-3.5 py-3 align-middle"
                          >
                            {renderFactoryCell(lot, col.key)}
                          </TableCell>
                        ))}
                        <TableCell className="px-3.5 py-3 align-middle">
                          <div className="flex flex-col gap-1">
                            <span
                              className={cn(
                                "font-mono text-xs font-bold tabular-nums",
                                freshness.tone === "urgent"
                                  ? "text-status-err"
                                  : freshness.tone === "info"
                                    ? "text-accent-ink"
                                    : "text-status-ok",
                              )}
                            >
                              {freshness.label}
                            </span>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-border-subtle">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-[width] duration-300 ease-out",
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
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </section>

      <QALotSheet
        lotId={selectedLotId}
        onClose={() => setSelectedLotId(null)}
      />
    </div>
  );
}
