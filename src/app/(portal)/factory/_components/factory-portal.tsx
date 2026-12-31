"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Clock,
  Factory,
  MapPin,
  PackagePlus,
  Search,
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
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import { KpiStrip } from "@/components/kpi-strip";
import { LotStatusBadge, StatusDot } from "@/components/status-badges";
import { formatDateVi, formatKg } from "@/lib/format";
import { canRoleReserveLot } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/app/(auth)/_queries";
import { useOnboardingStatus } from "@/app/(onboarding)/_queries";
import {
  CULTIVAR_LABELS,
  type LotRead,
} from "@/app/(portal)/factory/_schemas";
import { useFactoryLots } from "@/app/(portal)/factory/_queries";
import { ReserveLotDialog } from "@/app/(portal)/factory/_components/reserve-lot-dialog";

const PROCESS_LABELS: Record<string, string> = {
  puree: "Puree",
  juice: "Nước ép",
  dried: "Sấy dẻo",
  frozen: "Cấp đông",
  fresh_cut: "Cắt tươi",
};

type CultivarFilter = "all" | "xoai_keo" | "xoai_dai_loan";
type AvailabilityFilter = "available" | "all";

export function FactoryPortal() {
  const [search, setSearch] = useState("");
  const [cultivarFilter, setCultivarFilter] = useState<CultivarFilter>("all");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("available");
  const [reserveTarget, setReserveTarget] = useState<LotRead | null>(null);

  const { data: user } = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();
  const lotsQuery = useFactoryLots();

  const allItems = useMemo(
    () => lotsQuery.data?.items ?? [],
    [lotsQuery.data?.items],
  );
  const canReserve = canRoleReserveLot(user?.role);

  function resetFilters() {
    setSearch("");
    setCultivarFilter("all");
    setAvailabilityFilter("all");
  }

  const org = onboardingQuery.data?.organization;
  const factory = onboardingQuery.data?.factory;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((lot) => {
      if (availabilityFilter === "available" && lot.available_weight_kg <= 0) {
        return false;
      }
      if (cultivarFilter !== "all" && lot.cultivar !== cultivarFilter) {
        return false;
      }
      if (q) {
        const hay = `${lot.lot_code} ${lot.farm_name} ${lot.province}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItems, search, cultivarFilter, availabilityFilter]);

  const stats = useMemo(() => {
    const availableLots = allItems.filter((lot) => lot.available_weight_kg > 0);
    const availableTotalKg = availableLots.reduce(
      (sum, lot) => sum + lot.available_weight_kg,
      0,
    );
    const totalDeclaredKg = allItems.reduce(
      (sum, lot) => sum + lot.declared_weight_kg,
      0,
    );
    const reservedKg = allItems.reduce(
      (sum, lot) =>
        sum + Math.max(0, lot.declared_weight_kg - lot.available_weight_kg),
      0,
    );
    const availablePct =
      totalDeclaredKg > 0
        ? Math.min(100, Math.round((availableTotalKg / totalDeclaredKg) * 100))
        : 0;
    const reservedPct =
      totalDeclaredKg > 0
        ? Math.min(100, Math.round((reservedKg / totalDeclaredKg) * 100))
        : 0;
    const xoaiKeoAvailableKg = availableLots
      .filter((lot) => lot.cultivar === "xoai_keo")
      .reduce((sum, lot) => sum + lot.available_weight_kg, 0);
    const xoaiDaiLoanAvailableKg = availableLots
      .filter((lot) => lot.cultivar === "xoai_dai_loan")
      .reduce((sum, lot) => sum + lot.available_weight_kg, 0);
    const cultivarTotalKg = xoaiKeoAvailableKg + xoaiDaiLoanAvailableKg;
    const xoaiKeoPct =
      cultivarTotalKg > 0
        ? Math.min(100, Math.round((xoaiKeoAvailableKg / cultivarTotalKg) * 100))
        : 0;
    const xoaiDaiLoanPct =
      cultivarTotalKg > 0
        ? Math.min(
            100,
            Math.round((xoaiDaiLoanAvailableKg / cultivarTotalKg) * 100),
          )
        : 0;
    return {
      availableLotsCount: availableLots.length,
      availableTotalKg,
      availablePct,
      totalDeclaredKg,
      reservedKg,
      reservedPct,
      xoaiKeoAvailableKg,
      xoaiKeoPct,
      xoaiDaiLoanAvailableKg,
      xoaiDaiLoanPct,
      processCount: factory?.process_types.length ?? 0,
    };
  }, [allItems, factory?.process_types.length]);

  const filteredSummary = useMemo(() => {
    let availableCount = 0;
    let cratesSum = 0;
    let availSum = 0;
    let declSum = 0;
    for (const lot of filteredItems) {
      if (lot.available_weight_kg > 0) availableCount += 1;
      cratesSum += lot.crates_total;
      availSum += lot.available_weight_kg;
      declSum += lot.declared_weight_kg;
    }
    return { availableCount, cratesSum, availSum, declSum };
  }, [filteredItems]);

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_292px]">
      <div className="min-w-0 space-y-4">
        <KpiStrip
          label="Chỉ số thu mua nhà máy"
          items={[
            {
              label: "Lô còn khả dụng",
              value: `${stats.availableLotsCount} lô`,
              hint: `Trên tổng ${allItems.length} lô`,
              tone: "ok",
            },
            {
              label: "Tổng khối lượng khả dụng",
              value: formatKg(stats.availableTotalKg),
              hint: `${stats.availablePct}% tổng khai báo`,
            },
            {
              label: "Đã giữ chỗ",
              value: formatKg(stats.reservedKg),
              hint: "Từ các lô đã khai báo",
            },
            {
              label: "Dây chuyền xưởng",
              value: stats.processCount,
              hint:
                factory?.process_types
                  .map((p) => PROCESS_LABELS[p] ?? p)
                  .join(" · ") || "Chưa cấu hình",
            },
          ]}
        />

        <section
          aria-label="Danh sách lô nguyên liệu từ HTX"
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          <div className="flex flex-col gap-2.5 border-b border-border-subtle px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Lọc theo giống xoài"
                className="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-surface-subtle p-0.5"
              >
                {(
                  [
                    { value: "all", label: "Tất cả giống" },
                    { value: "xoai_keo", label: "Xoài Keo" },
                    { value: "xoai_dai_loan", label: "Xoài Đài Loan" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCultivarFilter(opt.value)}
                    aria-pressed={cultivarFilter === opt.value}
                    className={cn(
                      "h-7 rounded-[5px] px-2.5 text-xs font-medium transition-colors",
                      cultivarFilter === opt.value
                        ? "bg-card text-heading shadow-xs"
                        : "text-muted-foreground hover:text-heading",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setAvailabilityFilter((prev) =>
                    prev === "available" ? "all" : "available",
                  )
                }
                aria-pressed={availabilityFilter === "available"}
                className={cn(
                  "h-8 rounded-md border px-3 text-xs font-medium transition-colors",
                  availabilityFilter === "available"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-surface-subtle hover:text-heading",
                )}
              >
                {availabilityFilter === "available"
                  ? "Chỉ lô còn khả dụng"
                  : "Tất cả lô"}
              </button>
            </div>

            <div className="w-full lg:w-56">
              <Label htmlFor="factory-search" className="sr-only">
                Tìm mã lô, HTX hoặc tỉnh
              </Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="factory-search"
                  type="search"
                  placeholder="Tìm mã lô, HTX, tỉnh…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 text-[13px]"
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
            <InlineAlert
              tone="err"
              title="Không thể tải danh sách lô"
              className="m-4"
            >
              {lotsQuery.error instanceof Error ? lotsQuery.error.message : null}
            </InlineAlert>
          ) : filteredItems.length === 0 ? (
            allItems.length === 0 ? (
              <EmptyState title="Chưa có lô nào từ HTX">
                Lô sẽ hiện ở đây khi nhà vườn khai báo.
              </EmptyState>
            ) : (
              <EmptyState
                title="Chưa có lô nào khớp bộ lọc"
                action={
                  <Button type="button" onClick={resetFilters}>
                    Xóa bộ lọc
                  </Button>
                }
              >
                Xóa bộ lọc để xem toàn bộ {allItems.length} lô.
              </EmptyState>
            )
          ) : (
            <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Bảng lô nguyên liệu từ nhà vườn"
              className="overflow-x-auto"
            >
              <Table className="min-w-[660px]">
                <TableCaption className="sr-only">
                  Bảng danh sách lô từ HTX và giữ chỗ cho nhà máy chế biến.
                </TableCaption>
                <TableHeader>
                  <TableRow className="border-b border-border-subtle bg-surface-subtle/75 hover:bg-surface-subtle/75">
                    <TableHead
                      scope="col"
                      className="px-3.5 py-2 text-[11.5px] font-medium text-muted-foreground"
                    >
                      Mã lô &amp; HTX / Vùng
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
                      Số sọt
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
                    <TableHead
                      scope="col"
                      className="px-3.5 py-2 text-right text-[11.5px] font-medium text-muted-foreground"
                    >
                      Thao tác
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((lot) => {
                    const disabledReserve =
                      !canReserve || lot.available_weight_kg <= 0;

                    return (
                      <TableRow
                        key={lot.id}
                        className="border-b border-border-subtle bg-card transition-colors hover:bg-surface-subtle/60"
                      >
                        <TableCell className="px-3.5 py-2.5">
                          <span className="block font-mono text-[12.5px] font-semibold text-heading tabular-nums">
                            {lot.lot_code}
                          </span>
                          <span className="block text-[11.5px] text-muted-foreground">
                            {lot.farm_name}, {lot.province}
                          </span>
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
                        <TableCell className="px-3.5 py-2.5 text-right">
                          <Button
                            type="button"
                            size="sm"
                            disabled={disabledReserve}
                            onClick={() => setReserveTarget(lot)}
                            className="text-xs"
                          >
                            <PackagePlus
                              className="size-3"
                              aria-hidden="true"
                            />
                            <span>Giữ chỗ</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-col gap-1 border-t border-border-subtle bg-surface-subtle/50 px-4 py-2 text-[11.5px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <span className="tabular-nums">
                Hiển thị {filteredItems.length} / {allItems.length} lô nguyên
                liệu ({filteredSummary.availableCount} lô khả dụng)
              </span>
              <span className="font-medium text-heading tabular-nums">
                {filteredSummary.cratesSum} sọt ·{" "}
                {formatKg(filteredSummary.availSum)} /{" "}
                {formatKg(filteredSummary.declSum)}
              </span>
            </div>
            </>
          )}
        </section>
      </div>

      <aside
        aria-label="Thông tin tiếp nhận và nguồn cung"
        className="space-y-3.5 xl:sticky xl:top-16"
      >
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="flex items-start gap-2">
            <Factory
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <h2 className="font-heading text-[13px] font-semibold leading-snug text-heading">
                {factory?.name ?? org?.name ?? "Hồ sơ tiếp nhận"}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                {factory ? (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {factory.factory_code}
                  </span>
                ) : null}
                {org ? (
                  <StatusDot tone={org.is_verified ? "ok" : "warn"}>
                    {org.is_verified ? "Đã xác minh" : "Chờ xác minh"}
                  </StatusDot>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-border-subtle pt-2.5 text-xs text-muted-foreground">
            {factory?.province ?? org?.province ? (
              <p className="flex items-center gap-1.5">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{factory?.province ?? org?.province}</span>
              </p>
            ) : null}
            <p className="flex items-center gap-1.5">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Cắt → nhận tối đa:{" "}
                <strong className="font-medium text-heading tabular-nums">
                  {factory?.max_harvest_to_receiving_hours != null
                    ? `${factory.max_harvest_to_receiving_hours} giờ`
                    : "Chờ xác nhận"}
                </strong>
              </span>
            </p>
          </div>

          {factory ? (
            <div className="space-y-2 border-t border-border-subtle pt-2.5">
              <div className="flex flex-wrap gap-1.5">
                {factory.process_types.map((proc) => (
                  <span
                    key={proc}
                    className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-heading"
                  >
                    {PROCESS_LABELS[proc] ?? proc}
                  </span>
                ))}
                {factory.accepted_cultivars.map((cult) => (
                  <span
                    key={cult}
                    className="rounded border border-accent-border bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-accent-ink"
                  >
                    {CULTIVAR_LABELS[cult]}
                  </span>
                ))}
              </div>
              {factory.receiving_windows.length > 0 ? (
                <ul className="space-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                  {factory.receiving_windows.map((win, idx) => (
                    <li key={`${win.day_range}-${win.start}-${idx}`}>
                      {win.day_range}: {win.start}–{win.end}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <Link
            href="/organization"
            className="flex items-center gap-1 border-t border-border-subtle pt-2.5 text-xs font-medium text-primary hover:underline"
          >
            <span>Cập nhật hồ sơ xưởng</span>
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </section>

        <section className="space-y-2.5 rounded-xl border border-border bg-card p-4">
          <h2 className="font-heading text-[13px] font-semibold text-heading">
            Nguồn cung khả dụng theo giống
          </h2>

          <dl className="space-y-2.5 text-xs">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Xoài Keo</dt>
                <dd className="font-semibold text-status-ok tabular-nums">
                  {formatKg(stats.xoaiKeoAvailableKg)}
                </dd>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full rounded-full bg-chart-3 transition-all"
                  style={{ width: `${stats.xoaiKeoPct}%` }}
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Xoài Đài Loan</dt>
                <dd className="font-semibold text-status-ok tabular-nums">
                  {formatKg(stats.xoaiDaiLoanAvailableKg)}
                </dd>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full rounded-full bg-chart-3 transition-all"
                  style={{ width: `${stats.xoaiDaiLoanPct}%` }}
                />
              </div>
            </div>
          </dl>

          <div className="space-y-1.5 border-t border-border-subtle pt-2.5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-muted-foreground">Tỷ lệ đã giữ chỗ</span>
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
              {formatKg(stats.reservedKg)} / {formatKg(stats.totalDeclaredKg)}
            </p>
          </div>
        </section>
      </aside>

      <ReserveLotDialog
        lot={reserveTarget}
        onClose={() => setReserveTarget(null)}
      />
    </div>
  );
}
