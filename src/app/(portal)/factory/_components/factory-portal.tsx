"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, PackagePlus } from "lucide-react";
import { CountingNumber } from "@/components/animate-ui/primitives/texts/counting-number";
import {
  Tabs,
  TabsContent,
  TabsContents,
  TabsList,
  TabsTrigger,
} from "@/components/animate-ui/components/radix/tabs";
import { Button } from "@/components/ui/button";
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
  extractFirmness,
  findFactoryLineSpec,
  getShortSpecLabel,
  type FactoryLineKey,
} from "@/components/lot-freshness";
import { formatBrix, formatFirmness, formatKg } from "@/lib/format";
import { canRoleReserveLot } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/app/(auth)/_queries";
import {
  CULTIVAR_LABELS,
  type LotRead,
} from "@/app/(portal)/factory/_schemas";
import { useFactoryLots } from "@/app/(portal)/factory/_queries";
import { ReserveLotDialog } from "@/app/(portal)/factory/_components/reserve-lot-dialog";

const PROCESSOR_SPECS: Array<{
  key: FactoryLineKey;
  label: string;
  version: string;
  criteria: string;
}> = [
  {
    key: "puree",
    label: "Puree",
    version: "PureeSpec v1.2",
    criteria: "Tối thiểu 12,5 °Brix · không thối mềm · cỡ mẫu Wilson n ≥ 48.",
  },
  {
    key: "juice",
    label: "Nước ép",
    version: "JuiceSpec v1.0",
    criteria: "Tối thiểu 12,0 °Brix · chấp nhận vết sẹo vỏ khô < 20%.",
  },
  {
    key: "drying",
    label: "Sấy dẻo",
    version: "DryingSpec v1.1",
    criteria: "Tối thiểu 13,5 °Brix · cần đo độ cứng Penetrometer trước khi chốt.",
  },
];

export function FactoryPortal() {
  const [activeLine, setActiveLine] = useState<FactoryLineKey>("puree");
  const [reserveTarget, setReserveTarget] = useState<LotRead | null>(null);
  const { data: user } = useCurrentUser();
  const lotsQuery = useFactoryLots();

  const items = useMemo(
    () => lotsQuery.data?.items ?? [],
    [lotsQuery.data?.items],
  );
  const canReserve = canRoleReserveLot(user?.role);

  const stats = useMemo(() => {
    const eligibleForLine = items.filter(
      (lot) => findFactoryLineSpec(lot, activeLine)?.status === "eligible",
    );
    const availableTotalKg = items.reduce(
      (sum, lot) => sum + lot.available_weight_kg,
      0,
    );
    const eligibleKg = eligibleForLine.reduce(
      (sum, lot) => sum + lot.available_weight_kg,
      0,
    );
    const reservedKg = items.reduce(
      (sum, lot) =>
        sum + Math.max(0, lot.declared_weight_kg - lot.available_weight_kg),
      0,
    );
    return {
      totalLots: items.length,
      eligibleCount: eligibleForLine.length,
      eligibleKg,
      availableTotalKg,
      reservedKg,
    };
  }, [items, activeLine]);

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-[70ch] text-sm text-muted-foreground">
        Chuyển đổi tiêu chuẩn từng dây chuyền để xem lô đạt chuẩn và thực hiện
        giữ chỗ kg an toàn chống bán trùng bằng khoá giao dịch PostgreSQL.
      </p>

      <dl
        aria-label="Chỉ số thu mua nhà máy"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Lô đạt dây chuyền đang xem
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-status-ok tabular-nums">
            <CountingNumber number={stats.eligibleCount} initiallyStable /> lô
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {formatKg(stats.eligibleKg)} khả dụng
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Tổng khả dụng toàn kho
          </dt>
          <dd className="mt-1 font-mono text-[26px] font-bold leading-tight text-heading tabular-nums">
            {formatKg(stats.availableTotalKg)}
          </dd>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            Trên {stats.totalLots} lô đang mở
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <dt className="text-xs font-semibold text-muted-foreground">
            Đã giữ chỗ / phân bổ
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
            Dây chuyền đang chọn
          </dt>
          <dd className="mt-1 font-heading text-xl font-extrabold text-heading">
            {PROCESSOR_SPECS.find((s) => s.key === activeLine)?.label}
          </dd>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
            {PROCESSOR_SPECS.find((s) => s.key === activeLine)?.version}
          </p>
        </div>
      </dl>

      <Tabs
        value={activeLine}
        onValueChange={(value) => setActiveLine(value as FactoryLineKey)}
        className="w-full gap-3"
      >
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="h-auto w-fit rounded-md border border-border bg-surface-subtle p-1">
            {PROCESSOR_SPECS.map((spec) => (
              <TabsTrigger
                key={spec.key}
                value={spec.key}
                className="min-h-9 rounded-sm px-4 text-sm font-bold text-muted-foreground data-[state=active]:bg-sidebar data-[state=active]:text-white"
              >
                {spec.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <p className="text-xs text-muted-foreground">
            {PROCESSOR_SPECS.find((s) => s.key === activeLine)?.criteria}
          </p>
        </div>

        <TabsContents>
          {PROCESSOR_SPECS.map((spec) => (
            <TabsContent
              key={spec.key}
              value={spec.key}
              initial={false}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-lg border border-border bg-card"
            >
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
                  <span>Không thể tải dữ liệu lô từ backend.</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="min-w-[840px]">
                    <TableCaption className="sr-only">
                      Bảng đánh giá tương thích và giữ chỗ khối lượng cho dây
                      chuyền {spec.label}.
                    </TableCaption>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-surface-subtle hover:bg-surface-subtle">
                        <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                          Mã lô &amp; Vùng
                        </TableHead>
                        <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                          Giống · °Brix / Độ cứng
                        </TableHead>
                        <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                          Đánh giá {spec.label}
                        </TableHead>
                        <TableHead scope="col" className="px-4 py-2.5 text-[11px] font-bold uppercase text-muted-foreground">
                          Độ tươi còn
                        </TableHead>
                        <TableHead scope="col" className="px-4 py-2.5 text-right text-[11px] font-bold uppercase text-muted-foreground">
                          Khả dụng
                        </TableHead>
                        <TableHead scope="col" className="px-4 py-2.5 text-right text-[11px] font-bold uppercase text-muted-foreground">
                          Thao tác
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((lot) => {
                        const evalSpec = findFactoryLineSpec(lot, spec.key);
                        const lowSample = Boolean(
                          lot.latest_grading_card?.low_sample_power,
                        );
                        const freshness = computeFreshnessWindow(lot);
                        const disabledReserve =
                          !canReserve || lot.available_weight_kg <= 0;

                        return (
                          <TableRow
                            key={lot.id}
                            className={cn(
                              "border-b border-border-subtle",
                              freshness.tone === "urgent"
                                ? "bg-row-urgent"
                                : "bg-card",
                            )}
                          >
                            <TableCell className="px-4 py-3">
                              <span className="block font-mono text-[13px] font-bold text-heading tabular-nums">
                                {lot.lot_code}
                              </span>
                              <span className="block text-xs text-muted-foreground">
                                {lot.farm_name}, {lot.province}
                              </span>
                            </TableCell>
                            <TableCell className="px-4 py-3">
                              <span className="block text-sm font-semibold text-foreground">
                                {CULTIVAR_LABELS[lot.cultivar]}
                              </span>
                              <span className="block font-mono text-xs text-muted-foreground tabular-nums">
                                {formatBrix(extractBrix(lot))} ·{" "}
                                {formatFirmness(extractFirmness(lot))}
                              </span>
                            </TableCell>
                            <TableCell className="px-4 py-3">
                              {evalSpec ? (
                                <SpecStatusBadge
                                  status={evalSpec.status}
                                  label={getShortSpecLabel(
                                    evalSpec,
                                    spec.key,
                                    lowSample,
                                  )}
                                />
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  Chờ phiếu
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="px-4 py-3 font-mono text-xs font-bold tabular-nums">
                              <span
                                className={
                                  freshness.tone === "urgent"
                                    ? "text-status-err"
                                    : freshness.tone === "info"
                                      ? "text-accent-ink"
                                      : "text-status-ok"
                                }
                              >
                                {freshness.label}
                              </span>
                            </TableCell>
                            <TableCell className="px-4 py-3 text-right font-mono text-sm font-bold text-heading tabular-nums">
                              {formatKg(lot.available_weight_kg)}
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
                                <span>Giữ chỗ kg</span>
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          ))}
        </TabsContents>
      </Tabs>

      <ReserveLotDialog
        lot={reserveTarget}
        onClose={() => setReserveTarget(null)}
      />
    </div>
  );
}
