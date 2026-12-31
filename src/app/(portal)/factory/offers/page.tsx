"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Lock,
  QrCode,
  RotateCcw,
  XCircle,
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
import { formatKg, formatVnd } from "@/lib/format";
import {
  MOCK_GROWER_OFFERS,
  type MockGrowerOffer,
  type OfferStatus,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type OfferFilter = "all" | "pending" | "accepted" | "declined";

const OFFER_STATUS_META: Record<
  OfferStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  pending: {
    label: "Chờ chốt",
    dotClass: "bg-status-warn",
    badgeClass: "border-status-warn-border bg-status-warn-bg text-status-warn",
  },
  accepted: {
    label: "Đã chấp nhận",
    dotClass: "bg-status-ok",
    badgeClass: "border-status-ok-border bg-status-ok-bg text-status-ok",
  },
  declined: {
    label: "Đã thu hồi",
    dotClass: "bg-status-err-bar",
    badgeClass: "border-status-err-border bg-status-err-bg text-status-err",
  },
  expired: {
    label: "Hết hạn TTL",
    dotClass: "bg-muted-foreground",
    badgeClass: "border-border-subtle bg-surface-subtle text-muted-foreground",
  },
};

export default function FactoryOffersPage() {
  const [offers, setOffers] = useState<MockGrowerOffer[]>(MOCK_GROWER_OFFERS);
  const [filter, setFilter] = useState<OfferFilter>("all");

  const stats = useMemo(() => {
    const pending = offers.filter((o) => o.status === "pending");
    const accepted = offers.filter((o) => o.status === "accepted");
    const declined = offers.filter((o) => o.status === "declined");
    const openValueVnd = pending.reduce((sum, o) => sum + o.grossValueVnd, 0);
    return {
      pendingCount: pending.length,
      acceptedCount: accepted.length,
      declinedCount: declined.length,
      openValueVnd,
    };
  }, [offers]);

  const visibleOffers = useMemo(() => {
    if (filter === "all") return offers;
    return offers.filter((o) => o.status === filter);
  }, [offers, filter]);

  function updateStatus(offer: MockGrowerOffer, next: OfferStatus) {
    setOffers((prev) =>
      prev.map((item) =>
        item.id === offer.id ? { ...item, status: next } : item,
      ),
    );
    if (next === "accepted") {
      toast.success(`Đã chấp nhận chào giá ${offer.demandCode}`, {
        description: `Nguyên lô ${offer.lotCode} (${formatKg(offer.weightKg)}) · sẵn sàng ghép chuyến.`,
      });
    } else if (next === "declined") {
      toast.info(`Đã thu hồi chào giá ${offer.demandCode}`, {
        description: `Lô ${offer.lotCode} được giải phóng khỏi hàng chờ.`,
      });
    } else {
      toast.info(`Đã mở lại chào giá ${offer.demandCode}`);
    }
  }

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-semibold text-heading">
            Chào giá nguyên lô (
            <code className="font-mono text-sm">whole_lot</code>)
          </h2>
          <p className="text-xs text-muted-foreground">
            Theo dõi thời hạn hiệu lực TTL, chấp nhận hoặc thu hồi báo giá trước
            giờ cắt sổ KCS 16:00.
          </p>
        </div>
        <span className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md border border-border-subtle bg-card px-2.5 text-xs font-medium text-muted-foreground">
          <Lock className="size-3.5 text-status-ok" aria-hidden="true" />
          <span>Tier 2 · Giá riêng tư</span>
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle sm:grid-cols-4">
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Chờ chốt
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-status-warn tabular-nums">
            {stats.pendingCount} báo giá
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Đã chấp nhận
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-status-ok tabular-nums">
            {stats.acceptedCount} báo giá
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Đã thu hồi
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-heading tabular-nums">
            {stats.declinedCount} báo giá
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Giá trị đang mở
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-heading tabular-nums">
            {formatVnd(stats.openValueVnd)}
          </dd>
        </div>
      </dl>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-2.5">
          <div
            role="group"
            aria-label="Lọc trạng thái chào giá"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-surface-subtle p-0.5"
          >
            {(
              [
                { value: "all", label: "Tất cả" },
                { value: "pending", label: "Chờ chốt" },
                { value: "accepted", label: "Đã chấp nhận" },
                { value: "declined", label: "Đã thu hồi" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
                className={cn(
                  "h-7 rounded-[5px] px-2.5 text-xs font-medium transition-colors",
                  filter === item.value
                    ? "bg-card text-heading shadow-xs"
                    : "text-muted-foreground hover:text-heading",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-[11.5px] text-muted-foreground tabular-nums">
            Hiển thị {visibleOffers.length} / {offers.length} báo giá
          </span>
        </div>

        {visibleOffers.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Không có báo giá nào trong trạng thái này.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[820px]">
              <TableHeader>
                <TableRow className="border-b border-border-subtle bg-surface-subtle/60 hover:bg-surface-subtle/60">
                  <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Nhu cầu · Lô
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Sản phẩm &amp; Ngày nhận
                  </TableHead>
                  <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    Khối lượng
                  </TableHead>
                  <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    Giá trị nguyên lô
                  </TableHead>
                  <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    Cước ghép / Tiết kiệm
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    TTL &amp; Trạng thái
                  </TableHead>
                  <TableHead className="px-4 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    Thao tác
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleOffers.map((offer) => {
                  const meta = OFFER_STATUS_META[offer.status];
                  return (
                    <TableRow
                      key={offer.id}
                      className="border-b border-border-subtle bg-card hover:bg-surface-subtle/40"
                    >
                      <TableCell className="px-4 py-3">
                        <span className="block font-mono text-xs font-semibold text-heading tabular-nums">
                          {offer.demandCode}
                        </span>
                        <Link
                          href={`/trace/${offer.lotCode}`}
                          className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-status-ok hover:underline"
                        >
                          <QrCode className="size-3" aria-hidden="true" />
                          <span>{offer.lotCode}</span>
                        </Link>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-xs">
                        <span className="block font-medium text-heading">
                          {offer.productLine}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          Nhận {offer.receivingDate} · Cắt → nhận:{" "}
                          {offer.maxHarvestToReceivingHours === null
                            ? "Chờ xác nhận"
                            : `${offer.maxHarvestToReceivingHours} giờ`}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-right text-xs tabular-nums">
                        <span className="block font-semibold text-heading">
                          {formatKg(offer.weightKg)}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          {offer.crates} sọt · điểm {offer.score}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-right text-xs font-semibold text-heading tabular-nums">
                        {formatVnd(offer.grossValueVnd)}
                      </TableCell>
                      <TableCell className="px-3 py-3 text-right text-xs tabular-nums">
                        <span className="block text-heading">
                          {formatVnd(offer.sharedFreightVnd)}
                        </span>
                        <span className="block text-[11px] font-medium text-status-ok">
                          Tiết kiệm {formatVnd(offer.freightSavingVnd)}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3 text-xs">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            meta.badgeClass,
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "size-1.5 rounded-full",
                              meta.dotClass,
                            )}
                          />
                          {meta.label}
                        </span>
                        <span className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                          <Clock className="size-3" aria-hidden="true" />
                          <span>TTL {offer.ttlLabel}</span>
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {offer.status === "pending" ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => updateStatus(offer, "accepted")}
                                className="h-7 gap-1 rounded-md bg-primary px-2.5 text-[11.5px] font-medium text-primary-foreground hover:bg-primary-hover"
                              >
                                <CheckCircle2
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                <span>Chấp nhận</span>
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => updateStatus(offer, "declined")}
                                className="h-7 gap-1 rounded-md px-2.5 text-[11.5px] text-status-err hover:bg-status-err-bg"
                              >
                                <XCircle
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                <span>Thu hồi</span>
                              </Button>
                            </>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(offer, "pending")}
                              className="h-7 gap-1 rounded-md px-2.5 text-[11.5px]"
                            >
                              <RotateCcw
                                className="size-3"
                                aria-hidden="true"
                              />
                              <span>Khôi phục</span>
                            </Button>
                          )}
                        </div>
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
  );
}
