"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { DemandPager as Pager } from "@/components/demand-card";
import { FilterSelect } from "@/components/filter-select";
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import { KpiStrip } from "@/components/kpi-strip";
import { LotStatusBadge, StatusDot } from "@/components/status-badges";
import { cn } from "@/lib/utils";
import { formatDateVi, formatKg } from "@/lib/format";
import { canRoleCreateLot } from "@/lib/roles";
import { useCurrentUser } from "@/app/(auth)/_queries";
import { useOnboardingStatus } from "@/app/(onboarding)/_queries";
import {
  CULTIVAR_LABELS,
  LOT_STATUS_LABELS,
  type LotStatus,
} from "@/app/(portal)/grower/_schemas";
import { GROWER_LOT_PAGE_SIZE } from "@/app/(portal)/grower/_api";
import {
  useAllGrowerLots,
  useGrowerLots,
} from "@/app/(portal)/grower/_queries";
import { GrowerLotFormDialog } from "@/app/(portal)/grower/_components/create-lot-dialog";
import {
  GrowerLotDetailContent,
  GrowerLotSheet,
} from "@/app/(portal)/grower/_components/grower-lot-sheet";

export function GrowerPortal() {
  const [filters, setFilters] = useState<{
    search: string;
    status: LotStatus | "";
    page: number;
  }>({ search: "", status: "", page: 1 });
  const { search, status } = filters;
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [mobileSheetLotId, setMobileSheetLotId] = useState<string | null>(null);
  const { data: user } = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();
  const lotsQuery = useGrowerLots(filters);
  const allLotsQuery = useAllGrowerLots();
  const totalMatches = lotsQuery.data?.total ?? 0;

  const items = useMemo(
    () => lotsQuery.data?.items ?? [],
    [lotsQuery.data?.items],
  );
  const allItems = useMemo(
    // Lô đã huỷ không còn là nguồn cung nên không tính vào chỉ số.
    () =>
      (allLotsQuery.data ?? items).filter((lot) => lot.status !== "cancelled"),
    [allLotsQuery.data, items],
  );

  const stats = useMemo(() => {
    const totalDeclaredKg = allItems.reduce(
      (sum, lot) => sum + lot.declared_weight_kg,
      0,
    );
    const totalAvailableKg = allItems.reduce(
      (sum, lot) => sum + lot.available_weight_kg,
      0,
    );
    const reservedKg = Math.max(0, totalDeclaredKg - totalAvailableKg);
    const totalCrates = allItems.reduce((sum, lot) => sum + lot.crates_total, 0);
    const reservedPct =
      totalDeclaredKg > 0
        ? Math.min(100, Math.round((reservedKg / totalDeclaredKg) * 100))
        : 0;
    const keoCount = allItems.filter((lot) => lot.cultivar === "xoai_keo").length;
    const daiLoanCount = allItems.filter(
      (lot) => lot.cultivar === "xoai_dai_loan",
    ).length;
    const draftOrSyncingCount = allItems.filter(
      (lot) => lot.status === "draft" || lot.status === "syncing",
    ).length;
    const awaitingCount = allItems.filter(
      (lot) =>
        lot.status === "draft" ||
        lot.status === "syncing" ||
        lot.status === "awaiting_qa",
    ).length;
    const gradedCount = allItems.filter((lot) => lot.status === "graded").length;
    const allocatedCount = allItems.filter(
      (lot) =>
        lot.status === "partially_allocated" ||
        lot.status === "fully_allocated",
    ).length;
    const closedCount = allItems.filter((lot) => lot.status === "closed").length;
    return {
      totalLots: allItems.length,
      totalDeclaredKg,
      totalAvailableKg,
      reservedKg,
      totalCrates,
      reservedPct,
      keoCount,
      daiLoanCount,
      draftOrSyncingCount,
      awaitingCount,
      gradedCount,
      allocatedCount,
      closedCount,
    };
  }, [allItems]);

  const selectedLot = useMemo(
    () => items.find((lot) => lot.id === selectedLotId) ?? null,
    [items, selectedLotId],
  );

  const canCreate = canRoleCreateLot(user?.role);
  const org = onboardingQuery.data?.organization;
  const cp = onboardingQuery.data?.collection_point;

  const accessLabel =
    cp?.truck_2t_accessible === true
      ? "Xe tải 2T vào tận bãi"
      : cp?.truck_2t_accessible === false
        ? cp.feeder_transfer_required
          ? "Cần trung chuyển"
          : "Xe 2T không vào được"
        : "Chờ xác nhận";

  function handleSelectLot(lotId: string) {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1280px)").matches
    ) {
      setSelectedLotId(lotId);
    } else {
      setMobileSheetLotId(lotId);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {org ? (
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
            <Building2
              className="size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="font-semibold text-heading">{org.name}</span>
            <StatusDot tone={org.is_verified ? "ok" : "warn"}>
              {org.is_verified ? "Đã xác minh" : "Chờ xác minh"}
            </StatusDot>
            <span className="text-[11.5px] text-muted-foreground">
              {cp ? `${cp.commune}, ${cp.province}` : org.province}
            </span>
          </div>
        ) : (
          <p className="text-[13px] text-muted-foreground">
            Quản lý và theo dõi các lô xoài đã khai báo của đơn vị.
          </p>
        )}

        <GrowerLotFormDialog
          trigger={
            <Button
              disabled={!canCreate}
              className="h-8.5 gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Khai báo lô mới</span>
            </Button>
          }
          defaultFarmName={cp?.name || org?.name || ""}
          defaultProvince={cp?.province || org?.province || ""}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <KpiStrip
            label="Chỉ số cổng HTX"
            items={[
              {
                label: "Tổng số lô",
                value: `${stats.totalLots} lô`,
                hint: `${stats.totalCrates} sọt nhựa`,
              },
              {
                label: "Khối lượng khai báo",
                value: formatKg(stats.totalDeclaredKg),
                hint:
                  stats.totalLots > 0
                    ? `${stats.keoCount} Keo · ${stats.daiLoanCount} Đài Loan`
                    : "Chưa có lô khai báo",
              },
              {
                label: "Còn khả dụng",
                value: formatKg(stats.totalAvailableKg),
                hint: "Sẵn sàng chào nhà máy",
                tone: "ok",
              },
              {
                label: "Đã được giữ chỗ",
                value: formatKg(stats.reservedKg),
                hint: `${stats.reservedPct}% tổng sản lượng`,
              },
            ]}
          />

          <section
            aria-label="Danh sách lô nhà vườn"
            className="overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="flex flex-col gap-2.5 border-b border-border-subtle px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-sm font-semibold text-heading">
                  Nhật ký lô hàng của HTX
                </h2>
                <span className="inline-flex items-center rounded bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                  {totalMatches} lô
                </span>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <FilterSelect
                label="Lọc theo trạng thái lô"
                allLabel="Mọi trạng thái"
                options={LOT_STATUS_LABELS}
                value={status}
                onChange={(next) =>
                  setFilters({ search, status: next, page: 1 })
                }
              />
              <div className="w-full sm:w-60">
                <Label htmlFor="grower-search" className="sr-only">
                  Tìm mã lô hoặc tên điểm gom
                </Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="grower-search"
                    type="search"
                    placeholder="Tìm mã lô, điểm gom…"
                    value={search}
                    onChange={(e) =>
                      setFilters({ search: e.target.value, status, page: 1 })
                    }
                    className="pl-8 text-[13px]"
                  />
                </div>
              </div>
              </div>
            </div>

            {lotsQuery.isLoading ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : lotsQuery.isError ? (
              <InlineAlert
                tone="err"
                title="Không thể tải danh sách lô"
                className="m-4"
              >
                {lotsQuery.error instanceof Error
                  ? lotsQuery.error.message
                  : null}
              </InlineAlert>
            ) : items.length === 0 ? (
              search.trim() || status ? (
                <EmptyState
                  title="Không tìm thấy lô nào"
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setFilters({ search: "", status: "", page: 1 })
                      }
                    >
                      Xoá bộ lọc
                    </Button>
                  }
                >
                  Thử từ khoá hoặc trạng thái khác.
                </EmptyState>
              ) : (
                <EmptyState title="HTX chưa có lô xoài nào">
                  Bấm “Khai báo lô mới” để tạo lô đầu tiên.
                </EmptyState>
              )
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label="Bảng nhật ký lô hàng của HTX"
                className="overflow-x-auto"
              >
                <Table className="min-w-[620px]">
                  <TableCaption className="sr-only">
                    Bảng theo dõi lô xoài của HTX gồm khối lượng, số sọt và
                    trạng thái.
                  </TableCaption>
                  <TableHeader>
                    <TableRow className="border-b border-border-subtle bg-surface-subtle/75 hover:bg-surface-subtle/75">
                      <TableHead
                        scope="col"
                        className="px-3.5 py-2 text-[11.5px] font-medium text-muted-foreground"
                      >
                        Mã lô &amp; Điểm gom
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="px-3.5 py-2 text-[11.5px] font-medium text-muted-foreground"
                      >
                        Giống · Thu hoạch
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="px-3.5 py-2 text-right text-[11.5px] font-medium text-muted-foreground"
                      >
                        Sọt nhựa
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="px-3.5 py-2 text-right text-[11.5px] font-medium text-muted-foreground"
                      >
                        Khả dụng / Khai báo
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="px-3.5 py-2 text-[11.5px] font-medium text-muted-foreground"
                      >
                        Trạng thái
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((lot) => {
                      const isSelected = selectedLotId === lot.id;
                      return (
                        <TableRow
                          key={lot.id}
                          data-state={isSelected ? "selected" : undefined}
                          onClick={() => handleSelectLot(lot.id)}
                          className={cn(
                            "cursor-pointer border-b border-border-subtle transition-colors hover:bg-surface-subtle/60",
                            isSelected && "bg-accent-soft",
                          )}
                        >
                          <TableCell className="px-3.5 py-2.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectLot(lot.id);
                              }}
                              className="text-left focus-visible:outline-2 focus-visible:outline-ring"
                            >
                              <span className="block font-mono text-[12.5px] font-semibold text-heading tabular-nums">
                                {lot.lot_code}
                              </span>
                              <span className="block text-[11.5px] text-muted-foreground">
                                {lot.farm_name}, {lot.province}
                              </span>
                            </button>
                          </TableCell>
                          <TableCell className="px-3.5 py-2.5">
                            <span className="block text-[13px] font-medium text-foreground">
                              {CULTIVAR_LABELS[lot.cultivar]}
                            </span>
                            <span className="block text-[11.5px] text-muted-foreground tabular-nums">
                              {formatDateVi(lot.harvest_date)}
                            </span>
                          </TableCell>
                          <TableCell className="px-3.5 py-2.5 text-right text-[13px] tabular-nums">
                            {lot.crates_total} sọt
                          </TableCell>
                          <TableCell className="px-3.5 py-2.5 text-right text-[13px] tabular-nums">
                            <span
                              className={cn(
                                "font-semibold",
                                lot.available_weight_kg > 0
                                  ? "text-status-ok"
                                  : "text-muted-foreground",
                              )}
                            >
                              {formatKg(lot.available_weight_kg)}
                            </span>
                            <span className="block text-[11.5px] text-muted-foreground">
                              / {formatKg(lot.declared_weight_kg)}
                            </span>
                          </TableCell>
                          <TableCell className="px-3.5 py-2.5">
                            <LotStatusBadge status={lot.status} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <div className="flex flex-col gap-1 border-t border-border-subtle bg-surface-subtle/40 px-4 py-2 text-[11.5px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                  <span className="tabular-nums">
                    Hiển thị {items.length} / {totalMatches} lô
                  </span>
                  <span className="font-medium text-heading/80">
                    Bấm vào dòng để xem chi tiết phiếu kiểm định →
                  </span>
                </div>
              </div>
            )}
          </section>

          <Pager
            label="Phân trang lô hàng"
            page={filters.page}
            pageSize={GROWER_LOT_PAGE_SIZE}
            total={totalMatches}
            onPageChange={(page) => setFilters({ search, status, page })}
          />

          <div className="flex flex-col gap-1.5 rounded-xl border border-status-ok-border bg-status-ok-bg px-4 py-2.5 text-xs text-foreground sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2">
              <ShieldCheck
                className="size-3.5 shrink-0 text-status-ok"
                aria-hidden="true"
              />
              <span>
                Mọi lô khai báo đều được gắn khóa chống tạo trùng lặp{" "}
                <code className="rounded border border-border-subtle bg-card px-1 py-0.5 font-mono text-[10.5px] text-heading">
                  draft_id
                </code>{" "}
                (UUID) và mã{" "}
                <code className="rounded border border-border-subtle bg-card px-1 py-0.5 font-mono text-[10.5px] text-heading">
                  QR ULID
                </code>{" "}
                công khai.
              </span>
            </p>
            {stats.draftOrSyncingCount > 0 ? (
              <span className="shrink-0 font-semibold text-heading tabular-nums">
                {stats.draftOrSyncingCount} lô nháp / chờ đồng bộ
              </span>
            ) : null}
          </div>
        </div>

        <aside
          aria-label={
            selectedLotId ? "Chi tiết lô đã chọn" : "Tình trạng nguồn cung của HTX"
          }
          className="hidden xl:block xl:sticky xl:top-16"
        >
          {selectedLotId ? (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2 border-b border-border-subtle pb-2.5">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-mono text-sm font-semibold text-heading">
                      {selectedLot ? selectedLot.lot_code : "Chi tiết lô"}
                    </h2>
                    {selectedLot ? (
                      <LotStatusBadge status={selectedLot.status} />
                    ) : null}
                  </div>
                  {selectedLot ? (
                    <p className="text-[11.5px] text-muted-foreground">
                      {CULTIVAR_LABELS[selectedLot.cultivar]} ·{" "}
                      {selectedLot.farm_name}, {selectedLot.province}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedLotId(null)}
                  aria-label="Đóng chi tiết lô"
                  className="size-7 shrink-0 rounded-md text-muted-foreground hover:text-heading"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </Button>
              </div>

              <GrowerLotDetailContent lotId={selectedLotId} />
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4">
              <h2 className="font-heading text-[13px] font-semibold text-heading">
                Tình trạng nguồn cung của HTX
              </h2>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-muted-foreground">
                    Tỷ lệ đã giữ chỗ
                  </span>
                  <span className="font-semibold text-heading tabular-nums">
                    {stats.reservedPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${stats.reservedPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {formatKg(stats.reservedKg)} /{" "}
                  {formatKg(stats.totalDeclaredKg)} đã được nhà máy giữ chỗ
                </p>
              </div>

              <div className="space-y-2 border-t border-border-subtle pt-3">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-heading">
                    Phân bổ theo trạng thái
                  </span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {stats.totalLots} lô
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`Chờ kiểm định ${stats.awaitingCount} lô, đã phân loại ${stats.gradedCount} lô, đang hoặc đã phân bổ ${stats.allocatedCount} lô, đã đóng ${stats.closedCount} lô`}
                  className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-surface-subtle"
                >
                  {stats.totalLots > 0 ? (
                    <>
                      {stats.awaitingCount > 0 ? (
                        <div
                          className="h-full bg-status-warn transition-all"
                          style={{
                            width: `${(stats.awaitingCount / stats.totalLots) * 100}%`,
                          }}
                          title={`Chờ kiểm định: ${stats.awaitingCount} lô`}
                        />
                      ) : null}
                      {stats.gradedCount > 0 ? (
                        <div
                          className="h-full bg-status-ok transition-all"
                          style={{
                            width: `${(stats.gradedCount / stats.totalLots) * 100}%`,
                          }}
                          title={`Đã phân loại: ${stats.gradedCount} lô`}
                        />
                      ) : null}
                      {stats.allocatedCount > 0 ? (
                        <div
                          className="h-full bg-status-info transition-all"
                          style={{
                            width: `${(stats.allocatedCount / stats.totalLots) * 100}%`,
                          }}
                          title={`Đang / Đã phân bổ: ${stats.allocatedCount} lô`}
                        />
                      ) : null}
                      {stats.closedCount > 0 ? (
                        <div
                          className="h-full bg-muted-foreground/45 transition-all"
                          style={{
                            width: `${(stats.closedCount / stats.totalLots) * 100}%`,
                          }}
                          title={`Đã đóng lô: ${stats.closedCount} lô`}
                        />
                      ) : null}
                    </>
                  ) : null}
                </div>
                <dl className="space-y-1.5 pt-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className="size-2 shrink-0 rounded-full bg-status-warn"
                        aria-hidden="true"
                      />
                      <span>Chờ kiểm định</span>
                    </dt>
                    <dd className="font-semibold text-status-warn tabular-nums">
                      {stats.awaitingCount} lô
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className="size-2 shrink-0 rounded-full bg-status-ok"
                        aria-hidden="true"
                      />
                      <span>Đã phân loại</span>
                    </dt>
                    <dd className="font-semibold text-status-ok tabular-nums">
                      {stats.gradedCount} lô
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className="size-2 shrink-0 rounded-full bg-status-info"
                        aria-hidden="true"
                      />
                      <span>Đang / Đã phân bổ</span>
                    </dt>
                    <dd className="font-semibold text-status-info tabular-nums">
                      {stats.allocatedCount} lô
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className="size-2 shrink-0 rounded-full bg-muted-foreground/45"
                        aria-hidden="true"
                      />
                      <span>Đã đóng lô</span>
                    </dt>
                    <dd className="font-semibold text-muted-foreground tabular-nums">
                      {stats.closedCount} lô
                    </dd>
                  </div>
                </dl>
              </div>

              {cp ? (
                <div className="space-y-1.5 rounded-md bg-surface-subtle p-3 text-xs">
                  <p className="font-semibold text-heading">{cp.name}</p>
                  <p
                    className={cn(
                      "flex items-center gap-1.5",
                      cp.truck_2t_accessible === true
                        ? "text-status-ok"
                        : "text-status-warn",
                    )}
                  >
                    <Truck className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{accessLabel}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {cp.commune}, {cp.province}
                    </span>
                  </p>
                  <Link
                    href="/organization"
                    className="inline-flex items-center gap-1 pt-0.5 font-medium text-primary hover:underline"
                  >
                    <span>Cập nhật điểm gom</span>
                    <ArrowRight className="size-3" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}

              <p className="border-t border-border-subtle pt-2.5 text-[11.5px] text-muted-foreground">
                Chọn một lô ở bảng bên trái để xem chi tiết phiếu kiểm định.
              </p>
            </div>
          )}
        </aside>
      </div>

      <GrowerLotSheet
        lotId={mobileSheetLotId}
        onClose={() => setMobileSheetLotId(null)}
      />
    </div>
  );
}
