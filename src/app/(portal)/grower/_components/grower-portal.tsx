"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Search } from "lucide-react";
import { CountingNumber } from "@/components/animate-ui/primitives/texts/counting-number";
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
import { extractBrix } from "@/components/lot-freshness";
import { formatBrix, formatDateVi, formatKg } from "@/lib/format";
import { canRoleCreateLot } from "@/lib/roles";
import { useCurrentUser } from "@/app/(auth)/_queries";
import { CULTIVAR_LABELS } from "@/app/(portal)/grower/_schemas";
import { useGrowerLots } from "@/app/(portal)/grower/_queries";
import { GrowerCreateLotDialog } from "@/app/(portal)/grower/_components/create-lot-dialog";
import { GrowerLotSheet } from "@/app/(portal)/grower/_components/grower-lot-sheet";

export function GrowerPortal() {
  const [search, setSearch] = useState("");
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const { data: user } = useCurrentUser();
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
    const signedCount = items.filter(
      (lot) => lot.latest_grading_card?.status === "signed",
    ).length;
    const totalCrates = items.reduce((sum, lot) => sum + lot.crates_total, 0);
    return {
      totalLots: items.length,
      totalDeclaredKg,
      totalAvailableKg,
      signedCount,
      totalCrates,
    };
  }, [items]);

  const canCreate = canRoleCreateLot(user?.role);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-[66ch] text-sm text-muted-foreground">
          Khai báo sản lượng thu hoạch, theo dõi kết quả kiểm định °Brix từ đội
          QA và nắm chính xác số kg đã được nhà máy giữ chỗ.
        </p>
        <GrowerCreateLotDialog disabled={!canCreate} />
      </div>

      <dl
        aria-label="Chỉ số cổng nhà vườn"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Tổng số lô
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-heading tabular-nums">
            <CountingNumber number={stats.totalLots} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {stats.totalCrates} sọt nhựa đã khai báo
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Khối lượng khai báo
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-heading tabular-nums">
            {formatKg(stats.totalDeclaredKg)}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Xoài Keo &amp; Đài Loan
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Còn khả dụng
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-status-ok tabular-nums">
            {formatKg(stats.totalAvailableKg)}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Chờ nhà máy đặt mua
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Đã có phiếu ký số
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-primary tabular-nums">
            <CountingNumber number={stats.signedCount} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Niêm phong SHA-256
          </p>
        </div>
      </dl>

      <section
        aria-label="Danh sách lô nhà vườn"
        className="overflow-hidden rounded-lg border border-border bg-card"
      >
        <div className="flex flex-col gap-3 border-b border-border-subtle bg-surface-subtle px-4 py-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-heading text-base font-extrabold text-heading">
            Nhật ký lô đã khai báo
          </h2>
          <div className="w-full space-y-1 sm:w-72">
            <Label htmlFor="grower-search" className="sr-only">
              Tìm mã lô hoặc tên vườn
            </Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="grower-search"
                type="search"
                placeholder="Tìm mã lô, tên HTX…"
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
            <Skeleton className="h-12 w-full" />
          </div>
        ) : lotsQuery.isError ? (
          <div
            role="alert"
            className="flex items-center gap-2 p-6 text-sm font-medium text-status-err"
          >
            <AlertTriangle className="size-4" aria-hidden="true" />
            <span>
              Không thể tải danh sách lô:{" "}
              {lotsQuery.error instanceof Error ? lotsQuery.error.message : ""}
            </span>
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Chưa có lô xoài nào. Bấm{" "}
            <strong className="text-heading">Khai báo lô mới</strong> để bắt đầu.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[780px]">
              <TableCaption className="sr-only">
                Bảng theo dõi lô xoài của nhà vườn gồm khối lượng, số sọt, độ
                ngọt °Brix và trạng thái kiểm định QA.
              </TableCaption>
              <TableHeader>
                <TableRow className="border-b border-border bg-surface-subtle hover:bg-surface-subtle">
                  <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                    Mã lô &amp; Vườn
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                    Giống · Ngày hái
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-right text-[11px] font-bold uppercase text-muted-foreground">
                    Sọt nhựa
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-right text-[11px] font-bold uppercase text-muted-foreground">
                    Khả dụng / Khai báo
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-right text-[11px] font-bold uppercase text-muted-foreground">
                    Độ ngọt °Brix
                  </TableHead>
                  <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                    Trạng thái QA
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((lot) => (
                  <TableRow
                    key={lot.id}
                    onClick={() => setSelectedLotId(lot.id)}
                    className="cursor-pointer border-b border-border-subtle hover:bg-surface-subtle"
                  >
                    <TableCell className="px-4 py-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLotId(lot.id);
                        }}
                        className="text-left focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <span className="block font-mono text-[13px] font-bold text-heading tabular-nums">
                          {lot.lot_code}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {lot.farm_name}, {lot.province}
                        </span>
                      </button>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <span className="block text-sm font-semibold text-foreground">
                        {CULTIVAR_LABELS[lot.cultivar]}
                      </span>
                      <span className="block font-mono text-xs text-muted-foreground tabular-nums">
                        {formatDateVi(lot.harvest_date)}
                      </span>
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
                    <TableCell className="px-4 py-3 text-right font-mono text-sm font-semibold tabular-nums">
                      {formatBrix(extractBrix(lot))}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <LotStatusBadge status={lot.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <GrowerLotSheet
        lotId={selectedLotId}
        onClose={() => setSelectedLotId(null)}
      />
    </div>
  );
}
