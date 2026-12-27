"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Search,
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
import { LotStatusBadge } from "@/components/status-badges";
import { cn } from "@/lib/utils";
import { formatDateVi, formatKg } from "@/lib/format";
import { canRoleCreateLot } from "@/lib/roles";
import { useCurrentUser } from "@/app/(auth)/_queries";
import { useOnboardingStatus } from "@/app/(onboarding)/_queries";
import { CULTIVAR_LABELS } from "@/app/(portal)/grower/_schemas";
import { useGrowerLots } from "@/app/(portal)/grower/_queries";
import { GrowerCreateLotDialog } from "@/app/(portal)/grower/_components/create-lot-dialog";
import {
  GrowerLotDetailContent,
  GrowerLotSheet,
} from "@/app/(portal)/grower/_components/grower-lot-sheet";

export function GrowerPortal() {
  const [search, setSearch] = useState("");
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [mobileSheetLotId, setMobileSheetLotId] = useState<string | null>(null);
  const { data: user } = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();
  const lotsQuery = useGrowerLots(search);

  const items = useMemo(
    () => lotsQuery.data?.items ?? [],
    [lotsQuery.data?.items],
  );

  const stats = useMemo(() => {
    const totalDeclaredKg = items.reduce(
      (sum, lot) => sum + lot.declared_weight_kg,
      0,
    );
    const totalAvailableKg = items.reduce(
      (sum, lot) => sum + lot.available_weight_kg,
      0,
    );
    const reservedKg = Math.max(0, totalDeclaredKg - totalAvailableKg);
    const totalCrates = items.reduce((sum, lot) => sum + lot.crates_total, 0);
    const reservedPct =
      totalDeclaredKg > 0
        ? Math.min(100, Math.round((reservedKg / totalDeclaredKg) * 100))
        : 0;
    const awaitingCount = items.filter(
      (lot) =>
        lot.status === "draft" ||
        lot.status === "syncing" ||
        lot.status === "awaiting_qa",
    ).length;
    const gradedCount = items.filter((lot) => lot.status === "graded").length;
    const allocatedCount = items.filter(
      (lot) =>
        lot.status === "partially_allocated" ||
        lot.status === "fully_allocated",
    ).length;
    return {
      totalLots: items.length,
      totalDeclaredKg,
      totalAvailableKg,
      reservedKg,
      totalCrates,
      reservedPct,
      awaitingCount,
      gradedCount,
      allocatedCount,
    };
  }, [items]);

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
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                org.is_verified
                  ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                  : "border-status-warn-border bg-status-warn-bg text-status-warn",
              )}
            >
              {org.is_verified ? "Đã xác minh" : "Chờ xác minh"}
            </span>
            <span className="text-[11.5px] text-muted-foreground">
              {cp ? `${cp.commune}, ${cp.province}` : org.province}
            </span>
          </div>
        ) : (
          <p className="text-[13px] text-muted-foreground">
            Quản lý và theo dõi các lô xoài đã khai báo của đơn vị.
          </p>
        )}

        <GrowerCreateLotDialog
          disabled={!canCreate}
          defaultFarmName={cp?.name || org?.name || ""}
          defaultProvince={cp?.province || org?.province || ""}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <dl
            aria-label="Chỉ số cổng HTX"
            className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border-subtle sm:grid-cols-4"
          >
            <div className="bg-card px-4 py-3">
              <dt className="text-[11.5px] font-medium text-muted-foreground">
                Tổng số lô đã tạo
              </dt>
              <dd className="mt-1 font-heading text-[19px] font-semibold leading-tight tracking-[-0.015em] text-heading tabular-nums">
                {stats.totalLots} lô
              </dd>
              <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                {stats.totalCrates} sọt nhựa
              </p>
            </div>

            <div className="bg-card px-4 py-3">
              <dt className="text-[11.5px] font-medium text-muted-foreground">
                Khối lượng khai báo
              </dt>
              <dd className="mt-1 font-heading text-[19px] font-semibold leading-tight tracking-[-0.015em] text-heading tabular-nums">
                {formatKg(stats.totalDeclaredKg)}
              </dd>
            </div>

            <div className="bg-card px-4 py-3">
              <dt className="text-[11.5px] font-medium text-muted-foreground">
                Còn khả dụng
              </dt>
              <dd className="mt-1 font-heading text-[19px] font-semibold leading-tight tracking-[-0.015em] text-status-ok tabular-nums">
                {formatKg(stats.totalAvailableKg)}
              </dd>
            </div>

            <div className="bg-card px-4 py-3">
              <dt className="text-[11.5px] font-medium text-muted-foreground">
                Đã được giữ chỗ
              </dt>
              <dd className="mt-1 font-heading text-[19px] font-semibold leading-tight tracking-[-0.015em] text-heading tabular-nums">
                {formatKg(stats.reservedKg)}
              </dd>
            </div>
          </dl>

          <section
            aria-label="Danh sách lô nhà vườn"
            className="overflow-hidden rounded-lg border border-border bg-card"
          >
            <div className="flex flex-col gap-2.5 border-b border-border-subtle px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-heading text-sm font-semibold text-heading">
                Nhật ký lô hàng của HTX
              </h2>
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
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-8 rounded-md bg-background/60 pl-8 text-[13px]"
                  />
                </div>
              </div>
            </div>

            {lotsQuery.isLoading ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : lotsQuery.isError ? (
              <div
                role="alert"
                className="flex items-center gap-2 p-5 text-[13px] font-medium text-status-err"
              >
                <AlertTriangle className="size-4" aria-hidden="true" />
                <span>
                  Không thể tải danh sách lô:{" "}
                  {lotsQuery.error instanceof Error
                    ? lotsQuery.error.message
                    : ""}
                </span>
              </div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-muted-foreground">
                HTX chưa có lô xoài nào. Bấm{" "}
                <strong className="font-semibold text-heading">
                  Khai báo lô mới
                </strong>{" "}
                để tạo lô đầu tiên.
              </div>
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
                            <span className="font-semibold text-status-ok">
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
              </div>
            )}
          </section>
        </div>

        <aside
          aria-label={
            selectedLotId ? "Chi tiết lô đã chọn" : "Tình trạng nguồn cung của HTX"
          }
          className="hidden xl:block xl:sticky xl:top-16"
        >
          {selectedLotId ? (
            <div className="space-y-3 rounded-lg border border-border bg-card p-4">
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
            <div className="space-y-3 rounded-lg border border-border bg-card p-4">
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

              <dl className="space-y-1.5 border-t border-border-subtle pt-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Chờ kiểm định</dt>
                  <dd className="font-semibold text-status-warn tabular-nums">
                    {stats.awaitingCount} lô
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Đã phân loại</dt>
                  <dd className="font-semibold text-status-ok tabular-nums">
                    {stats.gradedCount} lô
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Đang / Đã phân bổ</dt>
                  <dd className="font-semibold text-heading tabular-nums">
                    {stats.allocatedCount} lô
                  </dd>
                </div>
              </dl>

              {cp ? (
                <div className="space-y-1 border-t border-border-subtle pt-3 text-xs">
                  <p className="font-medium text-heading">{cp.name}</p>
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <Truck className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{accessLabel}</span>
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
