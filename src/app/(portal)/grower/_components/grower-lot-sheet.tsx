"use client";

import { Fingerprint, MapPin, Scale } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/animate-ui/components/radix/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  GradingCardStatusBadge,
  LotStatusBadge,
  SpecStatusBadge,
} from "@/components/status-badges";
import { formatDateTimeVi, formatDateVi, formatKg } from "@/lib/format";
import { formatTimeVn } from "@/lib/vn-time";
import {
  CULTIVAR_LABELS,
  RIPENESS_LABELS,
} from "@/app/(portal)/grower/_schemas";
import { useGrowerLotDetail } from "@/app/(portal)/grower/_queries";
import { LotActions } from "@/app/(portal)/grower/_components/lot-actions";

export function GrowerLotDetailContent({ lotId }: { lotId: string }) {
  const detailQuery = useGrowerLotDetail(lotId);
  const lot = detailQuery.data;
  const card = lot?.latest_grading_card;

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-2.5 py-1">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </div>
    );
  }

  if (!lot) {
    return (
      <p className="rounded-lg border border-dashed border-border p-3.5 text-xs text-muted-foreground">
        Chưa tải được thông tin lô hàng.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2.5 rounded-lg border border-border bg-surface-subtle p-3 text-[13px]">
        <div>
          <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Scale className="size-3" aria-hidden="true" />
            Khai báo
          </dt>
          <dd className="mt-0.5 font-semibold text-heading tabular-nums">
            {formatKg(lot.declared_weight_kg)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Còn khả dụng</dt>
          <dd className="mt-0.5 font-semibold text-status-ok tabular-nums">
            {formatKg(lot.available_weight_kg)}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <MapPin className="size-3" aria-hidden="true" />
            Thu hoạch
          </dt>
          <dd className="mt-0.5 text-xs tabular-nums">
            {formatDateVi(lot.harvest_date)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Số sọt nhựa</dt>
          <dd className="mt-0.5 text-xs tabular-nums">{lot.crates_total} sọt</dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Độ chín</dt>
          <dd className="mt-0.5 text-xs">
            {lot.ripeness ? RIPENESS_LABELS[lot.ripeness] : "Chưa khai"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Giờ cắt (giờ VN)
          </dt>
          <dd className="mt-0.5 text-xs tabular-nums">
            {lot.harvested_at ? formatTimeVn(lot.harvested_at) : "Chưa khai"}
          </dd>
        </div>
      </dl>

      <LotActions lot={lot} />

      {lot.notes ? (
        <p className="rounded-lg bg-surface-subtle px-3 py-2 text-xs text-foreground">
          {lot.notes}
        </p>
      ) : null}

      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-[13px] font-semibold text-heading">
            Kết quả Phiếu phân loại số
          </h3>
          {card ? (
            <GradingCardStatusBadge
              status={card.status}
              revision={card.revision}
            />
          ) : null}
        </div>

        {!card ? (
          <p className="rounded-lg border border-dashed border-border p-3.5 text-xs text-muted-foreground">
            {lot.status === "cancelled"
              ? "Lô đã huỷ."
              : lot.grading_cards?.length
                ? "Thông tin lô đã thay đổi nên phiếu cũ hết hiệu lực, đang chờ KCS duyệt lại."
                : "Lô đang chờ kiểm định viên QA lập phiếu phân loại."}
          </p>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs text-muted-foreground tabular-nums">
              {card.drafted_by_role === "grower" ? "Vựa/HTX lập nháp. " : ""}
              {card.factory_name ? `Xưởng kiểm: ${card.factory_name}. ` : ""}
              Mẫu đã kiểm: {card.fruits_inspected}/60 quả ({card.crates_sampled}{" "}
              sọt)
            </p>

            <div className="flex flex-wrap gap-1.5">
              {card.factory_spec_evaluation.map((spec, idx) => (
                <SpecStatusBadge
                  key={`${spec.line}-${idx}`}
                  status={spec.status}
                  label={`${spec.line}: ${
                    spec.status === "eligible"
                      ? "Đạt"
                      : spec.status === "awaiting_measurement"
                        ? "Chờ đo"
                        : "Không đạt"
                  }`}
                />
              ))}
            </div>

            {card.card_sha256 ? (
              <div className="space-y-1 rounded-lg border border-border bg-surface-subtle p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-heading">
                  <Fingerprint
                    className="size-3.5 text-status-ok"
                    aria-hidden="true"
                  />
                  <span>Chữ ký xác thực SHA-256</span>
                </p>
                <p className="break-all font-mono text-[11px] text-foreground">
                  {card.card_sha256}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Ký bởi {card.reviewer_name ?? "QA"} lúc{" "}
                  {formatDateTimeVi(card.signed_at)}
                </p>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}

export function GrowerLotSheet({
  lotId,
  onClose,
}: {
  lotId: string | null;
  onClose: () => void;
}) {
  const detailQuery = useGrowerLotDetail(lotId);
  const lot = detailQuery.data;

  return (
    <Sheet open={Boolean(lotId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto bg-card p-5 sm:max-w-md">
        <SheetHeader className="p-0 pb-3">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <SheetTitle className="font-mono text-base font-semibold text-heading">
              {lot ? lot.lot_code : "Đang tải lô…"}
            </SheetTitle>
            {lot ? <LotStatusBadge status={lot.status} /> : null}
          </div>
          <SheetDescription className="text-xs">
            {lot
              ? `${CULTIVAR_LABELS[lot.cultivar]} · ${lot.farm_name}, ${lot.province}`
              : "Thông tin tiến độ kiểm định và phân bổ."}
          </SheetDescription>
        </SheetHeader>

        {lotId ? <GrowerLotDetailContent lotId={lotId} /> : null}
      </SheetContent>
    </Sheet>
  );
}
