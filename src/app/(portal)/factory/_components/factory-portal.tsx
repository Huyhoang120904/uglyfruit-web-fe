"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Factory,
  MapPin,
  PackagePlus,
  Pencil,
  Search,
} from "lucide-react";
import { CountingNumber } from "@/components/animate-ui/primitives/texts/counting-number";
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
    const reservedKg = allItems.reduce(
      (sum, lot) =>
        sum + Math.max(0, lot.declared_weight_kg - lot.available_weight_kg),
      0,
    );
    return {
      availableLotsCount: availableLots.length,
      availableTotalKg,
      reservedKg,
      processCount: factory?.process_types.length ?? 0,
    };
  }, [allItems, factory?.process_types.length]);

  return (
    <div className="flex flex-col gap-4">
      {org || factory ? (
        <section
          aria-label="Hồ sơ nhà máy tiếp nhận"
          className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-start"
        >
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Factory
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <h2 className="font-heading text-base font-extrabold text-heading">
                {factory?.name ?? org?.name}
              </h2>
              {factory ? (
                <span className="rounded-sm border border-accent-border bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold text-accent-ink">
                  {factory.factory_code}
                </span>
              ) : null}
              {org ? (
                <span className="rounded-sm border border-status-warn-border bg-status-warn-bg px-2 py-0.5 text-[11px] font-semibold text-status-warn">
                  {org.is_verified ? "Đã xác minh" : "Chờ xác minh"}
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden="true" />
                {factory?.province ?? org?.province}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden="true" />
                Cắt → nhận tối đa:{" "}
                <strong className="text-heading">
                  {factory?.max_harvest_to_receiving_hours != null
                    ? `${factory.max_harvest_to_receiving_hours} giờ`
                    : "Chờ xác nhận"}
                </strong>
              </span>
            </div>

            {factory ? (
              <div className="flex flex-wrap gap-1.5">
                {factory.process_types.map((proc) => (
                  <span
                    key={proc}
                    className="rounded-sm border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold text-heading"
                  >
                    {PROCESS_LABELS[proc] ?? proc}
                  </span>
                ))}
                {factory.accepted_cultivars.map((cult) => (
                  <span
                    key={cult}
                    className="rounded-sm border border-accent-border bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-ink"
                  >
                    {CULTIVAR_LABELS[cult]}
                  </span>
                ))}
                {factory.receiving_windows.map((win, idx) => (
                  <span
                    key={`${win.day_range}-${win.start}-${idx}`}
                    className="rounded-sm border border-border-subtle bg-card px-2 py-0.5 font-mono text-[10px] text-muted-foreground tabular-nums"
                  >
                    {win.day_range} {win.start}–{win.end}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <Button asChild variant="outline" className="h-9 shrink-0 gap-1.5 text-xs">
            <Link href="/onboarding?mode=edit">
              <Pencil className="size-3.5" aria-hidden="true" />
              <span>Sửa hồ sơ xưởng</span>
            </Link>
          </Button>
        </section>
      ) : null}

      <p className="max-w-[70ch] text-sm text-muted-foreground">
        Hiển thị trực tiếp các lô nguyên liệu thật do HTX khai báo trên
        PostgreSQL. Khối lượng giữ chỗ được khóa giao dịch an toàn bằng{" "}
        <code className="font-mono text-xs text-heading">SELECT FOR UPDATE</code>.
      </p>

      <dl
        aria-label="Chỉ số thu mua nhà máy"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Lô còn khả dụng
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-status-ok tabular-nums">
            <CountingNumber number={stats.availableLotsCount} initiallyStable />{" "}
            lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            Trên tổng {allItems.length} lô thật
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Tổng khối lượng khả dụng
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-heading tabular-nums">
            {formatKg(stats.availableTotalKg)}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Sẵn sàng giữ chỗ
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Đã giữ chỗ
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-primary tabular-nums">
            {formatKg(stats.reservedKg)}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Khóa giao dịch PostgreSQL
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Dây chuyền xưởng
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-heading tabular-nums">
            {stats.processCount}
          </dd>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {factory?.process_types
              .map((p) => PROCESS_LABELS[p] ?? p)
              .join(" · ") || "Chưa cấu hình"}
          </p>
        </div>
      </dl>

      <section
        aria-label="Danh sách lô nguyên liệu từ HTX"
        className="overflow-hidden rounded-lg border border-border bg-card"
      >
        <div className="flex flex-col gap-3 border-b border-border-subtle bg-surface-subtle p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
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
                className={cn(
                  "min-h-9 rounded-md border px-3 text-xs font-bold transition-colors",
                  cultivarFilter === opt.value
                    ? "border-sidebar bg-sidebar text-white"
                    : "border-border bg-card text-heading hover:bg-accent-soft",
                )}
              >
                {opt.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() =>
                setAvailabilityFilter((prev) =>
                  prev === "available" ? "all" : "available",
                )
              }
              className={cn(
                "min-h-9 rounded-md border px-3 text-xs font-bold transition-colors",
                availabilityFilter === "available"
                  ? "border-primary bg-accent-soft text-accent-ink"
                  : "border-border bg-card text-muted-foreground hover:bg-surface-subtle",
              )}
            >
              {availabilityFilter === "available"
                ? "Đang lọc: Còn khả dụng"
                : "Hiển thị cả lô đã hết"}
            </button>
          </div>

          <div className="w-full lg:w-72">
            <Label htmlFor="factory-search" className="sr-only">
              Tìm mã lô, HTX hoặc tỉnh
            </Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="factory-search"
                type="search"
                placeholder="Tìm mã lô, HTX, tỉnh…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-10 bg-card pl-9 text-sm"
              />
            </div>
          </div>
        </div>

        {lotsQuery.isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : lotsQuery.isError ? (
          <div
            role="alert"
            className="flex items-center gap-2 p-6 text-sm text-status-err"
          >
            <AlertTriangle className="size-4" aria-hidden="true" />
            <span>
              Không thể tải dữ liệu lô từ backend:{" "}
              {lotsQuery.error instanceof Error ? lotsQuery.error.message : ""}
            </span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            {allItems.length === 0
              ? "Hiện chưa có lô xoài nào được HTX khai báo trong hệ thống."
              : "Không tìm thấy lô phù hợp với bộ lọc hiện tại."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[820px]">
              <TableCaption className="sr-only">
                Bảng danh sách lô thật từ HTX và giữ chỗ cho nhà máy chế biến.
              </TableCaption>
              <TableHeader>
                <TableRow className="border-b border-border bg-surface-subtle hover:bg-surface-subtle">
                  <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                    Mã lô &amp; HTX / Vùng
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                    Giống xoài
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                    Ngày thu hoạch
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-right text-[11px] font-bold uppercase text-muted-foreground">
                    Số sọt
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-right text-[11px] font-bold uppercase text-muted-foreground">
                    Khả dụng / Khai báo
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                    Trạng thái
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-right text-[11px] font-bold uppercase text-muted-foreground">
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
                      className="border-b border-border-subtle bg-card hover:bg-surface-subtle"
                    >
                      <TableCell className="px-4 py-3">
                        <span className="block font-mono text-[13px] font-bold text-heading tabular-nums">
                          {lot.lot_code}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {lot.farm_name}, {lot.province}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm font-semibold text-foreground">
                        {CULTIVAR_LABELS[lot.cultivar]}
                      </TableCell>
                      <TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground tabular-nums">
                        {formatDateVi(lot.harvest_date)}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right font-mono text-sm tabular-nums">
                        {lot.crates_total} sọt
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right font-mono text-sm tabular-nums">
                        <span className="font-bold text-status-ok">
                          {formatKg(lot.available_weight_kg)}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          / {formatKg(lot.declared_weight_kg)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <LotStatusBadge status={lot.status} />
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          size="sm"
                          disabled={disabledReserve}
                          onClick={() => setReserveTarget(lot)}
                          className="min-h-9 gap-1.5 rounded-md bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
                        >
                          <PackagePlus className="size-3.5" aria-hidden="true" />
                          <span>Giữ chỗ</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <ReserveLotDialog
        lot={reserveTarget}
        onClose={() => setReserveTarget(null)}
      />
    </div>
  );
}
