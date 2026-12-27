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
import { LotStatusBadge, SpecStatusBadge } from "@/components/status-badges";
import {
  extractBrix,
  findFactoryLineSpec,
  getShortSpecLabel,
  isLotPureeReady,
  needsFirmnessMeasurement,
  type FactoryLineKey,
} from "@/components/lot-freshness";
import { formatBrix, formatDateVi, formatKg } from "@/lib/format";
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

function isAwaitingQaOrSign(lot: LotRead): boolean {
  return (
    lot.status === "awaiting_qa" ||
    !lot.latest_grading_card ||
    lot.latest_grading_card.status === "draft"
  );
}

function isSignedCard(lot: LotRead): boolean {
  return lot.latest_grading_card?.status === "signed";
}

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
    const awaitingQaCount = allLots.filter(isAwaitingQaOrSign).length;
    const pureeReadyCount = allLots.filter(isLotPureeReady).length;
    const awaitingMeasurementCount = allLots.filter(needsFirmnessMeasurement).length;
    const signedCount = allLots.filter(isSignedCard).length;

    return {
      totalLots: allLots.length,
      totalKg,
      awaitingQaCount,
      pureeReadyCount,
      awaitingMeasurementCount,
      signedCount,
    };
  }, [allLots]);

  const displayedLots = useMemo(() => {
    if (lotFilters.matrixPreset === "awaiting_qa") {
      return allLots.filter(isAwaitingQaOrSign);
    }
    if (lotFilters.matrixPreset === "puree_ready") {
      return allLots.filter(isLotPureeReady);
    }
    if (lotFilters.matrixPreset === "signed") {
      return allLots.filter(isSignedCard);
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
    { id: "awaiting_qa", label: "Chờ kiểm định", count: stats.awaitingQaCount },
    { id: "puree_ready", label: "Đạt Puree", count: stats.pureeReadyCount },
    { id: "signed", label: "Đã ký SHA-256", count: stats.signedCount },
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
        aria-label="Chỉ số kiểm định chất lượng thực tế"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Tổng lô đang quản lý
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-heading tabular-nums">
            <CountingNumber number={stats.totalLots} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {formatKg(stats.totalKg)} tổng khai báo
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Chờ kiểm định / ký
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-status-warn tabular-nums">
            <CountingNumber number={stats.awaitingQaCount} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Chưa có phiếu ký SHA-256
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Đạt tiêu chuẩn Puree
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-status-ok tabular-nums">
            <CountingNumber number={stats.pureeReadyCount} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Theo phiếu kiểm định thực tế
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Chờ đo bổ sung
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-primary tabular-nums">
            <CountingNumber number={stats.awaitingMeasurementCount} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Thiếu phép đo thiết bị / mẫu
          </p>
        </div>
      </dl>

      <section
        aria-label="Danh sách lô và đánh giá dây chuyền chế biến"
        className="overflow-hidden rounded-lg border border-border bg-card"
      >
        <div className="flex flex-col gap-3 border-b border-border-subtle bg-surface-subtle px-4 py-3 md:flex-row md:items-center md:justify-between">
          <h2 className="font-heading text-base font-extrabold text-heading">
            Kiểm định QC/QA theo dây chuyền chế biến (Puree · Nước ép · Sấy dẻo)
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
                placeholder="Nhập mã lô, tên HTX hoặc tỉnh…"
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
          <div className="space-y-1.5 p-10 text-center text-sm text-muted-foreground">
            {hasActiveFilter ? (
              <p>Không tìm thấy lô phù hợp điều kiện lọc.</p>
            ) : (
              <>
                <p className="font-semibold text-heading">
                  Chưa có lô hàng nào cần kiểm định
                </p>
                <p className="text-xs">
                  Các lô do HTX / nhà vườn khai báo trên hệ thống sẽ tự động hiển
                  thị tại đây để QC/QA lập phiếu và ký xác nhận SHA-256.
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            <p className="border-b border-border-subtle bg-surface-subtle/50 px-4 py-1.5 text-[11px] font-medium text-muted-foreground lg:hidden">
              Vuốt ngang bảng để xem đủ 3 dây chuyền và trạng thái lô.
            </p>
            <div className="overflow-x-auto">
              <Table className="min-w-[920px] table-fixed">
                <TableCaption className="sr-only">
                  Danh sách lô hàng, kết quả đánh giá dây chuyền chế biến và
                  trạng thái kiểm định QC/QA.
                </TableCaption>
                <colgroup>
                  <col className="w-[20%]" />
                  <col className="w-[13%]" />
                  <col className="w-[12%]" />
                  <col className="w-[12%]" />
                  <col className="w-[12%]" />
                  <col className="w-[13%]" />
                  <col className="w-[18%]" />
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
                      Thu hoạch · Trạng thái
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedLots.map((lot) => {
                    const brix = extractBrix(lot);
                    const card = lot.latest_grading_card;
                    const isSelected = selectedLotId === lot.id;
                    const lowSample = Boolean(card?.low_sample_power);

                    return (
                      <TableRow
                        key={lot.id}
                        data-state={isSelected ? "selected" : undefined}
                        onClick={() => setSelectedLotId(lot.id)}
                        className={cn(
                          "cursor-pointer border-b border-border-subtle bg-card transition-colors hover:bg-surface-subtle",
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
                          <div className="flex flex-col items-start gap-1">
                            <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                              {formatDateVi(lot.harvest_date)}
                            </span>
                            <LotStatusBadge status={lot.status} />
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
