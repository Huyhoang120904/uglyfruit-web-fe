"use client";

import { useState } from "react";
import { DemandPager } from "@/components/demand-card";
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import { useAllOpenOffers } from "@/components/offers/offer-queries";
import { QualitySummary } from "@/components/offers/quality-summary";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeApiError } from "@/lib/api-error";
import { formatKg } from "@/lib/format";
import { CULTIVAR_LABELS } from "@/lib/lot-contract";
import { formatDateOnly } from "@/lib/vn-time";

const PAGE_SIZE = 5;

/** Đề nghị đang mở còn thiếu kết luận KCS của xưởng nhận. */
export function AwaitingQualityOffers({
  onOpenLot,
}: {
  onOpenLot: (lotId: string, factoryId: string) => void;
}) {
  const offersQuery = useAllOpenOffers();
  const [page, setPage] = useState(1);
  const offers = offersQuery.data?.filter(
    (offer) => offer.quality.status === "awaiting",
  );
  // Ký xong thì danh sách ngắn lại: không đứng ở trang đã hết dữ liệu.
  const pageCount = Math.max(1, Math.ceil((offers?.length ?? 0) / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);

  return (
    <section
      aria-labelledby="awaiting-quality-heading"
      className="rounded-xl border border-border bg-card"
    >
      <div className="border-b border-border-subtle px-4 py-2.5">
        <h2
          id="awaiting-quality-heading"
          className="font-heading text-sm font-semibold text-heading"
        >
          Lô chờ kiểm cho chào giá
          {offers ? ` (${offers.length})` : ""}
        </h2>
        <p className="text-xs text-muted-foreground">
          Xưởng chỉ chốt được lô khi có phiếu KCS đã ký của chính xưởng đó.
        </p>
      </div>

      {offersQuery.isLoading ? (
        <div aria-busy="true" className="space-y-2 p-4">
          <Skeleton className="h-16 w-full" />
        </div>
      ) : !offers ? (
        <InlineAlert
          tone="err"
          title="Không thể tải đề nghị đang chờ kiểm"
          className="m-4"
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => void offersQuery.refetch()}
            >
              Thử lại
            </Button>
          }
        >
          {describeApiError(offersQuery.error)}
        </InlineAlert>
      ) : offers.length === 0 ? (
        <EmptyState title="Không có lô nào đang chờ KCS kiểm">
          Khi có lời mời hoặc lời chào thiếu kết luận, lô sẽ hiện ở đây.
        </EmptyState>
      ) : (
        <div className="space-y-2 p-4">
          <ul className="space-y-2">
            {offers
              .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
              .map((offer) => (
                <li
                  key={offer.id}
                  className="space-y-2 rounded-lg border border-border p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 text-xs text-muted-foreground tabular-nums">
                      <p className="font-mono text-[13px] font-semibold text-heading">
                        {offer.lot.lot_code}
                      </p>
                      <p>
                        {offer.lot.farm_name} ·{" "}
                        {CULTIVAR_LABELS[offer.lot.cultivar]} ·{" "}
                        {formatKg(offer.weight_kg)}
                      </p>
                      <p>
                        {offer.demand.factory_name} ·{" "}
                        <span className="font-mono">
                          {offer.demand.demand_code}
                        </span>{" "}
                        · nhận {formatDateOnly(offer.demand.receiving_date)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      aria-label={`Mở phiếu lô ${offer.lot.lot_code} cho ${offer.demand.factory_name}`}
                      onClick={() =>
                        onOpenLot(offer.lot.id, offer.demand.factory_id)
                      }
                    >
                      Mở phiếu lô
                    </Button>
                  </div>
                  <QualitySummary quality={offer.quality} />
                </li>
              ))}
          </ul>
          <DemandPager
            label="Phân trang lô chờ kiểm"
            page={currentPage}
            pageSize={PAGE_SIZE}
            total={offers.length}
            onPageChange={setPage}
          />
        </div>
      )}
    </section>
  );
}
