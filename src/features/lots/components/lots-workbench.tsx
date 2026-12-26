"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  DatabaseZap,
  RotateCcw,
  Search,
  Truck,
} from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateLotDialog } from "@/features/lots/components/create-lot-dialog";
import { LotDetailSheet } from "@/features/lots/components/lot-detail-sheet";
import {
  LotStatusBadge,
  SourceTypeBadge,
  SpecStatusBadge,
} from "@/features/lots/components/status-badges";
import { WorkbenchSkeleton } from "@/features/lots/components/workbench-skeleton";
import { useLots } from "@/features/lots/hooks";
import {
  CULTIVAR_LABELS,
  LOT_STATUS_LABELS,
  type LotRead,
  type LotStatus,
} from "@/features/lots/types";
import { formatBrix, formatKg, formatTonnes } from "@/lib/format";
import { useOpsUIStore } from "@/store/ops-ui-provider";

const TRUCK_CAPACITY_KG = 2000;

function extractBrix(lot: LotRead): number | null {
  const measurements = lot.latest_grading_card?.physical_measurements ?? [];
  const brixItem = measurements.find((m) =>
    m.metric.toLowerCase().includes("brix"),
  );
  return brixItem ? brixItem.value : null;
}

export function LotsWorkbench({
  pageTitle = "Điều phối lô xoài & Phiếu phân loại",
}: {
  pageTitle?: string;
}) {
  const lotFilters = useOpsUIStore((state) => state.lotFilters);
  const setLotFilters = useOpsUIStore((state) => state.setLotFilters);
  const resetLotFilters = useOpsUIStore((state) => state.resetLotFilters);
  const selectedLotId = useOpsUIStore((state) => state.selectedLotId);
  const setSelectedLotId = useOpsUIStore((state) => state.setSelectedLotId);

  const lotsQuery = useLots({
    status: lotFilters.status,
    cultivar: lotFilters.cultivar,
    search: lotFilters.search,
  });

  const lots = useMemo(
    () => lotsQuery.data?.data.items ?? [],
    [lotsQuery.data?.data.items],
  );
  const isDemoFallback = lotsQuery.data?.isDemoFallback ?? false;

  const metrics = useMemo(() => {
    const totalDeclaredKg = lots.reduce(
      (sum, lot) => sum + lot.declared_weight_kg,
      0,
    );
    const totalAvailableKg = lots.reduce(
      (sum, lot) => sum + lot.available_weight_kg,
      0,
    );
    const awaitingQaCount = lots.filter(
      (lot) => lot.status === "awaiting_qa" || lot.status === "syncing",
    ).length;
    const signedCount = lots.filter(
      (lot) => lot.latest_grading_card?.status === "signed",
    ).length;
    const allocatedKg = Math.max(0, totalDeclaredKg - totalAvailableKg);
    const truckFillPct = Math.min(
      100,
      Math.round((allocatedKg / TRUCK_CAPACITY_KG) * 100),
    );
    const remainingKg = Math.max(0, TRUCK_CAPACITY_KG - allocatedKg);

    return {
      totalLots: lotsQuery.data?.data.total ?? lots.length,
      totalDeclaredKg,
      totalAvailableKg,
      awaitingQaCount,
      signedCount,
      allocatedKg,
      truckFillPct,
      remainingKg,
    };
  }, [lots, lotsQuery.data?.data.total]);

  const hasActiveFilter =
    lotFilters.status !== "all" ||
    lotFilters.cultivar !== "all" ||
    lotFilters.search.trim() !== "";

  if (lotsQuery.isLoading) {
    return <WorkbenchSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {pageTitle}
          </h1>
          <p className="mt-1 max-w-[68ch] text-sm text-muted-foreground">
            Theo dõi khối lượng khả dụng, đối chiếu tiêu chuẩn nhà máy Puree /
            Nước ép / Sấy dẻo và niêm phong phiếu QA trước khi gom chuyến.
          </p>
        </div>
        <div className="shrink-0">
          <CreateLotDialog />
        </div>
      </div>

      {isDemoFallback ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-status-warn/35 bg-status-warn-bg px-4 py-2.5 text-sm text-status-warn"
        >
          <span className="flex items-center gap-2 font-medium">
            <DatabaseZap className="size-4 shrink-0" aria-hidden="true" />
            <span>Dữ liệu mô phỏng thí điểm · Chưa kết nối API</span>
          </span>
          <span className="text-xs">
            Khởi động FastAPI tại cổng 8000 để đồng bộ dữ liệu thực.
          </span>
        </div>
      ) : null}

      {/* Compact single-row KPI ledger strip */}
      <dl
        aria-label="Chỉ số vận hành lô xoài"
        className="grid grid-cols-2 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-4 lg:divide-x lg:divide-y-0"
      >
        <div className="p-4">
          <dt className="text-xs font-medium text-muted-foreground">
            Tổng số lô hiển thị
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {metrics.totalLots}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {formatTonnes(metrics.totalDeclaredKg)} khai báo
          </p>
        </div>
        <div className="border-l border-border p-4 lg:border-l-0">
          <dt className="text-xs font-medium text-muted-foreground">
            Khối lượng khả dụng
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {formatKg(metrics.totalAvailableKg)}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Sẵn sàng phân bổ chuyến
          </p>
        </div>
        <div className="p-4">
          <dt className="text-xs font-medium text-muted-foreground">
            Phiếu đã ký QA
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-status-ok">
            {metrics.signedCount}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Đã niêm phong SHA-256
          </p>
        </div>
        <div className="border-l border-border p-4 lg:border-l-0">
          <dt className="text-xs font-medium text-muted-foreground">
            Chờ QA / đồng bộ
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-status-warn">
            {metrics.awaitingQaCount}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Cần rà soát lấy mẫu
          </p>
        </div>
      </dl>

      {/* Consolidated 2-tonne truck capacity bar */}
      <section
        aria-label="Tiến độ gom chuyến xe tải 2 tấn"
        className="rounded-lg border border-border bg-card p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Truck className="size-4 text-foreground" aria-hidden="true" />
            <h2 className="font-heading text-sm font-semibold text-foreground">
              Gom chuyến xe tải 2 tấn (XF-2612A · Bình Dương)
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
            {formatKg(metrics.allocatedKg)} / {formatKg(TRUCK_CAPACITY_KG)} (
            {metrics.truckFillPct}%)
          </span>
        </div>
        <div
          className="mt-3 h-3 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={metrics.truckFillPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tỷ lệ lấp đầy xe tải 2 tấn"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
            style={{ width: `${metrics.truckFillPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground tabular-nums">
          Còn trống {formatKg(metrics.remainingKg)} trước giờ chốt chuyến. Bấm
          vào từng lô bên dưới để kiểm tra Phiếu phân loại số.
        </p>
      </section>

      {/* Filter Toolbar & Semantic Table */}
      <section
        aria-label="Danh sách lô xoài"
        className="overflow-hidden rounded-lg border border-border bg-card"
      >
        <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="lots-search" className="text-xs text-muted-foreground">
              Tìm mã lô, nhà vườn hoặc tỉnh
            </Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="lots-search"
                type="search"
                placeholder="Ví dụ: LOT-DN, Suối Lớn, Tiền Giang…"
                value={lotFilters.search}
                onChange={(event) =>
                  setLotFilters({ search: event.target.value })
                }
                className="min-h-11 pl-9"
              />
            </div>
          </div>

          <div className="w-full space-y-1.5 md:w-48">
            <Label
              htmlFor="lots-status-filter"
              className="text-xs text-muted-foreground"
            >
              Trạng thái lô
            </Label>
            <Select
              value={lotFilters.status}
              onValueChange={(value) => setLotFilters({ status: value })}
            >
              <SelectTrigger id="lots-status-filter" className="min-h-11 w-full">
                <SelectValue placeholder="Tất cả trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                {(Object.keys(LOT_STATUS_LABELS) as LotStatus[]).map(
                  (statusKey) => (
                    <SelectItem key={statusKey} value={statusKey}>
                      {LOT_STATUS_LABELS[statusKey]}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full space-y-1.5 md:w-44">
            <Label
              htmlFor="lots-cultivar-filter"
              className="text-xs text-muted-foreground"
            >
              Giống xoài
            </Label>
            <Select
              value={lotFilters.cultivar}
              onValueChange={(value) => setLotFilters({ cultivar: value })}
            >
              <SelectTrigger
                id="lots-cultivar-filter"
                className="min-h-11 w-full"
              >
                <SelectValue placeholder="Tất cả giống" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả giống</SelectItem>
                <SelectItem value="xoai_keo">
                  {CULTIVAR_LABELS.xoai_keo}
                </SelectItem>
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
              className="min-h-11 gap-1.5"
              onClick={resetLotFilters}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>Xoá lọc</span>
            </Button>
          ) : null}
        </div>

        {lotsQuery.isError ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 p-6 text-sm text-status-err"
          >
            <span className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="size-4" aria-hidden="true" />
              Không thể tải danh sách lô từ máy chủ
            </span>
            <p className="text-muted-foreground">
              {lotsQuery.error instanceof Error
                ? lotsQuery.error.message
                : "Vui lòng kiểm tra kết nối và thử lại."}
            </p>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => void lotsQuery.refetch()}
            >
              Thử tải lại
            </Button>
          </div>
        ) : lots.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-foreground">
              Không tìm thấy lô phù hợp bộ lọc
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Hãy xoá điều kiện lọc hoặc tạo mới lô xoài đầu vào.
            </p>
            {hasActiveFilter ? (
              <Button
                variant="outline"
                className="mt-4 min-h-11"
                onClick={resetLotFilters}
              >
                Đặt lại bộ lọc
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableCaption className="sr-only">
                Danh sách lô xoài công nghiệp, khối lượng, độ ngọt °Brix, nguồn
                kiểm định và tiêu chuẩn nhà máy.
              </TableCaption>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead scope="col" className="min-w-44 px-4">
                    Mã lô & giống
                  </TableHead>
                  <TableHead scope="col" className="min-w-44 px-4">
                    Nhà vườn / vùng trồng
                  </TableHead>
                  <TableHead scope="col" className="min-w-36 px-4 text-right">
                    Khối lượng
                  </TableHead>
                  <TableHead scope="col" className="min-w-32 px-4 text-right">
                    Độ ngọt & mẫu
                  </TableHead>
                  <TableHead scope="col" className="min-w-52 px-4">
                    Nguồn & chuẩn nhà máy
                  </TableHead>
                  <TableHead scope="col" className="min-w-40 px-4">
                    Trạng thái
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lots.map((lot) => {
                  const brix = extractBrix(lot);
                  const card = lot.latest_grading_card;
                  const isSelected = selectedLotId === lot.id;

                  return (
                    <TableRow
                      key={lot.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="cursor-pointer transition-colors hover:bg-muted/60"
                      onClick={() => setSelectedLotId(lot.id)}
                    >
                      <TableCell className="px-4 py-3 align-top">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedLotId(lot.id);
                          }}
                          className="text-left focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <span className="block font-mono text-sm font-semibold tabular-nums text-foreground">
                            {lot.lot_code}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {CULTIVAR_LABELS[lot.cultivar]} · {lot.crates_total} sọt
                          </span>
                        </button>
                      </TableCell>
                      <TableCell className="px-4 py-3 align-top">
                        <span className="block text-sm font-medium text-foreground">
                          {lot.farm_name}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {lot.province}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right align-top tabular-nums">
                        <span className="block font-mono text-sm font-semibold text-foreground">
                          {formatKg(lot.available_weight_kg)}
                        </span>
                        <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
                          / {formatKg(lot.declared_weight_kg)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right align-top tabular-nums">
                        <span className="block font-mono text-sm font-semibold text-foreground">
                          {formatBrix(brix)}
                        </span>
                        <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
                          {card ? `n=${card.fruits_inspected}/48` : "Chưa lấy mẫu"}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 align-top">
                        {card ? (
                          <div className="flex flex-wrap gap-1.5">
                            {card.visual_assessment?.source_type ? (
                              <SourceTypeBadge
                                sourceType={card.visual_assessment.source_type}
                              />
                            ) : null}
                            {card.factory_spec_evaluation
                              .slice(0, 2)
                              .map((spec, idx) => (
                                <SpecStatusBadge
                                  key={spec.factory_code ?? `${spec.line}-${idx}`}
                                  status={spec.status}
                                  prefix={spec.line}
                                  compact
                                />
                              ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Chờ phiếu phân loại số
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 align-top">
                        <LotStatusBadge status={lot.status} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <LotDetailSheet />
    </div>
  );
}
