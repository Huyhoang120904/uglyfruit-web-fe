"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CircleAlert, RotateCcw, Search } from "lucide-react";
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
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import { KpiStrip } from "@/components/kpi-strip";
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
import { AwaitingQualityOffers } from "@/app/(portal)/qa/_components/awaiting-quality-offers";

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

  // Xưởng của đề nghị vừa bấm, để phiếu nháp chọn sẵn đúng xưởng.
  const [offerFactoryId, setOfferFactoryId] = useState<string | null>(null);

  function openLot(lotId: string, factoryId: string | null = null) {
    setOfferFactoryId(factoryId);
    setSelectedLotId(lotId);
  }

  const lotsQuery = useQALots({
    status: lotFilters.status,
    cultivar: lotFilters.cultivar,
    search: lotFilters.search,
  });

  const allLots = useMemo(
    // Lô đã huỷ chỉ hiện khi chủ động lọc, để không bị đếm là chờ kiểm định.
    () =>
      (lotsQuery.data?.items ?? []).filter(
        (lot) => lot.status !== "cancelled" || lotFilters.status === "cancelled",
      ),
    [lotsQuery.data?.items, lotFilters.status],
  );

  const stats = useMemo(() => {
    const totalKg = allLots.reduce((sum, lot) => sum + lot.declared_weight_kg, 0);
    const awaitingQaCount = allLots.filter(isAwaitingQaOrSign).length;
    const pureeReadyCount = allLots.filter(isLotPureeReady).length;
    const awaitingMeasurementCount = allLots.filter(needsFirmnessMeasurement).length;
    const lowSampleCount = allLots.filter((lot) =>
      Boolean(lot.latest_grading_card?.low_sample_power),
    ).length;
    const signedCount = allLots.filter(isSignedCard).length;

    return {
      totalLots: allLots.length,
      totalKg,
      awaitingQaCount,
      pureeReadyCount,
      awaitingMeasurementCount,
      lowSampleCount,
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
    { id: "signed", label: "Đã ký phiếu", count: stats.signedCount },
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
        label={getShortSpecLabel(spec, lowSample)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <KpiStrip
        label="Chỉ số kiểm định chất lượng"
        items={[
          {
            label: "Tổng lô đang quản lý",
            value: `${stats.totalLots} lô`,
            hint: `${formatKg(stats.totalKg)} tổng khai báo`,
          },
          {
            label: "Chờ kiểm định / ký",
            value: `${stats.awaitingQaCount} lô`,
            hint:
              stats.awaitingQaCount > 0
                ? "Cần lập hoặc ký phiếu"
                : "Không có phiếu tồn đọng",
            tone: stats.awaitingQaCount > 0 ? "warn" : "default",
            highlight: stats.awaitingQaCount > 0,
          },
          {
            label: "Đạt chuẩn Puree",
            value: `${stats.pureeReadyCount} lô`,
            hint: "Sẵn sàng chào nhà máy",
            tone: "ok",
          },
          {
            label: "Chờ đo bổ sung",
            value: `${stats.awaitingMeasurementCount} lô`,
            hint:
              stats.awaitingMeasurementCount > 0 && stats.lowSampleCount > 0
                ? `Thiếu phép đo · ${stats.lowSampleCount} lô mẫu thấp`
                : stats.awaitingMeasurementCount > 0
                  ? "Thiếu phép đo thiết bị"
                  : stats.lowSampleCount > 0
                    ? `${stats.lowSampleCount} lô mẫu thấp (n < 48)`
                    : "Đủ phép đo thiết bị",
            tone: stats.awaitingMeasurementCount > 0 ? "warn" : "default",
          },
        ]}
      />

      <AwaitingQualityOffers onOpenLot={openLot} />

      <section
        aria-label="Danh sách lô và đánh giá dây chuyền chế biến"
        className="overflow-hidden rounded-xl border border-border bg-card"
      >
        <div className="flex flex-col gap-2.5 border-b border-border-subtle px-4 py-2.5 md:flex-row md:items-center md:justify-between">
          <h2 className="font-heading text-sm font-semibold text-heading">
            Đánh giá tương thích dây chuyền
          </h2>

          <div
            role="group"
            aria-label="Lọc nhanh theo nhóm ưu tiên"
            className="flex flex-wrap items-center gap-1.5"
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
                    "inline-flex h-7 items-center rounded-md border px-2.5 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle",
                  )}
                >
                  {chip.label} ({chip.count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-b border-border-subtle bg-surface-subtle/40 px-4 py-2 md:flex-row md:items-center">
          <div className="flex-1">
            <Label htmlFor="qa-search" className="sr-only">
              Tìm mã lô, HTX hoặc tỉnh
            </Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="qa-search"
                type="search"
                placeholder="Tìm mã lô, tên HTX hoặc tỉnh…"
                value={lotFilters.search}
                onChange={(e) => setLotFilters({ search: e.target.value })}
                className="pl-8 text-[13px]"
              />
            </div>
          </div>

          <div className="w-full md:w-40">
            <Label htmlFor="qa-status" className="sr-only">
              Trạng thái lô
            </Label>
            <Select
              value={lotFilters.status}
              onValueChange={(value) => setLotFilters({ status: value })}
            >
              <SelectTrigger id="qa-status" className="h-8 w-full rounded-md bg-card text-xs font-medium">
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

          <div className="w-full md:w-36">
            <Label htmlFor="qa-cultivar" className="sr-only">
              Giống xoài
            </Label>
            <Select
              value={lotFilters.cultivar}
              onValueChange={(value) => setLotFilters({ cultivar: value })}
            >
              <SelectTrigger id="qa-cultivar" className="h-8 w-full rounded-md bg-card text-xs font-medium">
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
              className="h-8 gap-1.5 rounded-md bg-card px-3 text-xs"
              onClick={resetLotFilters}
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Xoá lọc</span>
            </Button>
          ) : null}
        </div>

        {lotsQuery.isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : lotsQuery.isError ? (
          <InlineAlert
            tone="err"
            title="Không thể tải danh sách lô"
            className="m-4"
          >
            {lotsQuery.error instanceof Error ? lotsQuery.error.message : null}
          </InlineAlert>
        ) : displayedLots.length === 0 ? (
          hasActiveFilter ? (
            <EmptyState
              title="Chưa có lô nào khớp bộ lọc"
              action={
                <Button type="button" onClick={resetLotFilters}>
                  Xóa bộ lọc
                </Button>
              }
            >
              Xóa bộ lọc để xem lại toàn bộ lô.
            </EmptyState>
          ) : (
            <EmptyState title="Chưa có lô hàng nào cần kiểm định">
              Lô do nhà vườn / HTX khai báo sẽ hiện ở đây để lập phiếu và ký.
            </EmptyState>
          )
        ) : (
          <>
            <p className="border-b border-border-subtle bg-surface-subtle/50 px-4 py-1 text-[11px] font-medium text-muted-foreground lg:hidden">
              Vuốt ngang bảng để xem đủ 3 dây chuyền và trạng thái lô.
            </p>
            <div
              tabIndex={0}
              role="region"
              aria-label="Bảng kiểm định và tương thích dây chuyền"
              className="overflow-x-auto"
            >
              <Table className="min-w-[860px] table-fixed">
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
                  <TableRow className="border-b border-border-subtle bg-surface-subtle/75 hover:bg-surface-subtle/75">
                    <TableHead scope="col" className="px-3.5 py-2 text-[11.5px] font-medium text-muted-foreground">
                      Mã lô &amp; Vùng
                    </TableHead>
                    <TableHead scope="col" className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                      Giống · Kg
                    </TableHead>
                    <TableHead scope="col" className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                      °Brix · Mẫu
                    </TableHead>
                    {FACTORY_COLUMNS.map((col) => (
                      <TableHead
                        key={col.key}
                        scope="col"
                        className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground"
                      >
                        {col.label}
                      </TableHead>
                    ))}
                    <TableHead scope="col" className="px-3.5 py-2 text-[11.5px] font-medium text-muted-foreground">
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
                        onClick={() => openLot(lot.id)}
                        className={cn(
                          "cursor-pointer border-b border-border-subtle bg-card transition-colors hover:bg-surface-subtle/60",
                          lowSample &&
                            !isSelected &&
                            "bg-row-urgent hover:bg-row-urgent/80",
                          isSelected && "bg-accent-soft hover:bg-accent-soft",
                        )}
                      >
                        <TableCell className="px-3.5 py-2.5 align-middle">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openLot(lot.id);
                            }}
                            className="w-full text-left focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            <span className="block truncate font-mono text-[12.5px] font-semibold text-heading tabular-nums">
                              {lot.lot_code}
                            </span>
                            <span className="mt-0.5 block truncate text-[11.5px] text-muted-foreground">
                              {lot.farm_name}, {lot.province}
                            </span>
                          </button>
                        </TableCell>
                        <TableCell className="px-3 py-2.5 align-middle">
                          <span className="block text-[12.5px] font-medium text-foreground">
                            {CULTIVAR_LABELS[lot.cultivar]}
                          </span>
                          <span className="mt-0.5 block text-[11.5px] text-muted-foreground tabular-nums">
                            {formatKg(lot.declared_weight_kg)}
                          </span>
                        </TableCell>
                        <TableCell className="px-3 py-2.5 align-middle tabular-nums">
                          <span className="block text-[12.5px] font-semibold text-foreground">
                            {formatBrix(brix)}
                          </span>
                          <span
                            className={cn(
                              "mt-0.5 flex items-center gap-1 font-mono text-[11px]",
                              lowSample
                                ? "font-semibold text-status-err"
                                : "text-muted-foreground",
                            )}
                          >
                            {lowSample ? (
                              <CircleAlert
                                className="size-3 shrink-0"
                                aria-label="Cỡ mẫu thấp"
                              />
                            ) : null}
                            {card ? `n=${card.fruits_inspected}/60` : "Chưa lấy mẫu"}
                          </span>
                        </TableCell>
                        {FACTORY_COLUMNS.map((col) => (
                          <TableCell
                            key={col.key}
                            className="px-3 py-2.5 align-middle"
                          >
                            {renderFactoryCell(lot, col.key)}
                          </TableCell>
                        ))}
                        <TableCell className="px-3.5 py-2.5 align-middle">
                          <div className="flex flex-col items-start gap-1">
                            <span className="text-[11.5px] font-medium text-foreground tabular-nums">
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
            <div className="flex flex-col gap-1.5 border-t border-border-subtle bg-surface-subtle/40 px-4 py-2 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-1.5 sm:items-center">
                <AlertTriangle
                  className="mt-0.5 size-3.5 shrink-0 text-status-err sm:mt-0"
                  aria-hidden="true"
                />
                <span>
                  Mẫu đỏ (
                  <span className="font-mono font-semibold text-status-err">
                    n=X/60
                  </span>
                  , <span className="font-mono">low_sample_power</span>) có cỡ
                  mẫu &lt; Wilson <span className="tabular-nums">n ≥ 48</span> —
                  cần lấy bổ sung trước khi ký phiếu.
                </span>
              </p>
              <p className="shrink-0 tabular-nums">
                Hiển thị {displayedLots.length} / {allLots.length} lô · Bấm dòng
                để mở phiếu
              </p>
            </div>
          </>
        )}
      </section>

      <QALotSheet
        lotId={selectedLotId}
        defaultFactoryId={offerFactoryId}
        onClose={() => setSelectedLotId(null)}
      />
    </div>
  );
}
