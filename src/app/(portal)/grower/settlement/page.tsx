"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Info,
  Package,
  ReceiptText,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatVnd } from "@/lib/format";
import {
  MOCK_CRATE_LEDGER,
  MOCK_FEES,
  MOCK_GROWER_TRIPS,
  type MockCrateEntry,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

const CRATE_STATUS_META: Record<
  MockCrateEntry["status"],
  { label: string; className: string }
> = {
  ok: {
    label: "Đã đủ",
    className: "border-status-ok-border bg-status-ok-bg text-status-ok",
  },
  in_transit: {
    label: "Đang theo xe",
    className: "border-status-info-border bg-status-info-bg text-status-info",
  },
  overdue: {
    label: "Quá hạn đối soát",
    className: "border-status-warn-border bg-status-warn-bg text-status-warn",
  },
};

export default function GrowerSettlementPage() {
  const [crateLedger, setCrateLedger] =
    useState<MockCrateEntry[]>(MOCK_CRATE_LEDGER);
  const [paidTrips, setPaidTrips] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    const outstanding = crateLedger.reduce((sum, r) => sum + r.balance, 0);
    const overdue = crateLedger
      .filter((r) => r.status === "overdue")
      .reduce((sum, r) => sum + r.balance, 0);
    const pendingFreightCount = MOCK_GROWER_TRIPS.filter(
      (t) => t.paymentStatus === "pending_transfer" && !paidTrips[t.id],
    ).length;
    const verifiedFeeCount = MOCK_FEES.filter((f) => f.baselineDocReady).length;
    return { outstanding, overdue, pendingFreightCount, verifiedFeeCount };
  }, [crateLedger, paidTrips]);

  function handleConfirmCrateReturn(entry: MockCrateEntry) {
    setCrateLedger((prev) =>
      prev.map((row) =>
        row.id === entry.id
          ? {
              ...row,
              returned: row.issued,
              balance: 0,
              status: "ok",
              note: "HTX đã xác nhận nhận đủ sọt hoàn trả.",
            }
          : row,
      ),
    );
    toast.success(`Đã đối soát sọt chuyến ${entry.tripCode}`, {
      description: `Hoàn trả đủ ${entry.issued} sọt từ ${entry.counterparty}.`,
    });
  }

  function handleConfirmFreight(tripId: string, tripCode: string) {
    setPaidTrips((prev) => ({ ...prev, [tripId]: true }));
    toast.success(`Đã đánh dấu thanh toán cước ${tripCode}`, {
      description:
        "Thanh toán trực tiếp HTX → nhà xe (không giữ tiền hộ qua nền tảng).",
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <MockPreviewBanner />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border-subtle bg-border-subtle sm:grid-cols-4">
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Sọt đang luân chuyển
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {stats.outstanding} sọt
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Sọt quá hạn đối soát
          </dt>
          <dd
            className={cn(
              "mt-1 font-heading text-xl font-semibold tabular-nums",
              stats.overdue > 0 ? "text-status-warn" : "text-status-ok",
            )}
          >
            {stats.overdue} sọt
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Cước nhà xe chờ xác nhận
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {stats.pendingFreightCount} chuyến
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Chứng từ baseline phí
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {stats.verifiedFeeCount}/{MOCK_FEES.length} lô
          </dd>
        </div>
      </dl>

      <section
        aria-label="Sổ đối soát sọt nhựa luân chuyển"
        className="overflow-hidden rounded-xl border border-border-subtle bg-card"
      >
        <div className="flex flex-col gap-1 border-b border-border-subtle px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-2 font-heading text-sm font-semibold text-heading">
            <Package className="size-4 text-muted-foreground" aria-hidden="true" />
            Sổ sọt nhựa luân chuyển
          </h2>
          <span className="text-[11.5px] text-muted-foreground">
            Theo dõi giao – hoàn trả 1:1 theo từng chuyến gom
          </span>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[680px]">
            <TableHeader>
              <TableRow className="border-b border-border-subtle bg-surface-subtle/75 hover:bg-surface-subtle/75">
                <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                  Ngày / Chuyến
                </TableHead>
                <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                  Đơn vị vận chuyển
                </TableHead>
                <TableHead className="px-4 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                  Xuất
                </TableHead>
                <TableHead className="px-4 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                  Trả
                </TableHead>
                <TableHead className="px-4 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                  Còn nợ
                </TableHead>
                <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                  Trạng thái
                </TableHead>
                <TableHead className="px-4 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                  Thao tác
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {crateLedger.map((entry) => {
                const statusMeta = CRATE_STATUS_META[entry.status];
                return (
                  <TableRow
                    key={entry.id}
                    className="border-b border-border-subtle"
                  >
                    <TableCell className="px-4 py-3">
                      <span className="block font-mono text-xs font-semibold text-heading tabular-nums">
                        {entry.tripCode}
                      </span>
                      <span className="block text-[11px] text-muted-foreground tabular-nums">
                        {entry.date}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <span className="block text-xs font-medium text-foreground">
                        {entry.counterparty}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {entry.note}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right text-xs tabular-nums">
                      {entry.issued}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right text-xs tabular-nums">
                      {entry.returned}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "px-4 py-3 text-right text-xs font-semibold tabular-nums",
                        entry.balance > 0
                          ? entry.status === "overdue"
                            ? "text-status-warn"
                            : "text-heading"
                          : "text-status-ok",
                      )}
                    >
                      {entry.balance}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                          statusMeta.className,
                        )}
                      >
                        {statusMeta.label}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      {entry.balance > 0 ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleConfirmCrateReturn(entry)}
                          className="h-7 rounded-md px-2.5 text-[11.5px]"
                        >
                          Xác nhận nhận sọt
                        </Button>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          Hoàn tất
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section
          aria-label="Xác nhận cước vận chuyển trực tiếp"
          className="rounded-xl border border-border-subtle bg-card p-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3">
            <h2 className="flex items-center gap-2 font-heading text-sm font-semibold text-heading">
              <Truck className="size-4 text-muted-foreground" aria-hidden="true" />
              Cước vận chuyển trả trực tiếp nhà xe
            </h2>
          </div>

          <ul className="divide-y divide-border-subtle border-t border-border-subtle">
            {MOCK_GROWER_TRIPS.map((trip) => {
              const isPaid =
                trip.paymentStatus === "paid" || Boolean(paidTrips[trip.id]);
              const isBlocked = trip.paymentStatus === "blocked";

              return (
                <li
                  key={trip.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-heading tabular-nums">
                        {trip.tripCode}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {trip.vehicleLabel}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-heading tabular-nums">
                      {formatVnd(trip.sharedFreightVnd)}
                    </p>
                  </div>

                  <div>
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-status-ok-border bg-status-ok-bg px-2.5 py-0.5 text-[11px] font-medium text-status-ok">
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        Đã xác nhận trả cước
                      </span>
                    ) : isBlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-status-err-border bg-status-err-bg px-2.5 py-0.5 text-[11px] font-medium text-status-err">
                        <Clock className="size-3" aria-hidden="true" />
                        Khóa do vượt tải sọt
                      </span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          handleConfirmFreight(trip.id, trip.tripCode)
                        }
                        className="h-8 rounded-md bg-primary px-3 text-xs text-primary-foreground hover:bg-primary-hover"
                      >
                        Xác nhận đã chuyển VietQR
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-label="Minh bạch phí dịch vụ nền tảng"
          className="rounded-xl border border-border-subtle bg-card p-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3">
            <h2 className="flex items-center gap-2 font-heading text-sm font-semibold text-heading">
              <ReceiptText
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              Phí dịch vụ nền tảng (25%–30% phần tiết kiệm)
            </h2>
          </div>

          <ul className="divide-y divide-border-subtle border-t border-border-subtle">
            {MOCK_FEES.map((fee) => (
              <li key={fee.id} className="space-y-1.5 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-heading tabular-nums">
                      {fee.lotCode}
                    </span>
                    <span className="text-muted-foreground">
                      {fee.coopName}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                      fee.baselineDocReady
                        ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                        : "border-status-warn-border bg-status-warn-bg text-status-warn",
                    )}
                  >
                    {fee.baselineDocReady
                      ? `Đã đối soát (${fee.feeRatePct}%)`
                      : "Chờ chứng từ baseline"}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11.5px] tabular-nums">
                  <div>
                    <span className="text-muted-foreground">Solo baseline: </span>
                    <span className="font-medium text-foreground">
                      {fee.soloBaselineVnd !== null
                        ? formatVnd(fee.soloBaselineVnd)
                        : "Chờ chứng từ"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Tiết kiệm: </span>
                    <span className="font-medium text-status-ok">
                      {fee.savingVnd !== null
                        ? formatVnd(fee.savingVnd)
                        : "—"}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground">Phí: </span>
                    <span className="font-semibold text-heading">
                      {fee.platformFeeVnd !== null
                        ? formatVnd(fee.platformFeeVnd)
                        : "Chờ chứng từ"}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-2 flex items-start gap-2 rounded-md border border-border-subtle bg-surface-subtle/60 px-3 py-2 text-[11.5px] text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              Phí nền tảng chỉ tính 25%–30% trên khoản tiết kiệm đã xác minh
              giữa cước đi lẻ gốc và cước ghép 2T. Khi thiếu chứng từ baseline,
              hệ thống giữ trạng thái{" "}
              <strong className="font-medium text-foreground">
                Chờ chứng từ baseline
              </strong>{" "}
              và chưa xuất hóa đơn phí.
            </span>
          </p>
        </section>
      </div>
    </div>
  );
}
