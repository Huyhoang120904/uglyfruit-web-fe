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
import { CULTIVAR_LABELS } from "@/app/(portal)/grower/_schemas";
import { useGrowerLotDetail } from "@/app/(portal)/grower/_queries";

export function GrowerLotSheet({
  lotId,
  onClose,
}: {
  lotId: string | null;
  onClose: () => void;
}) {
  const detailQuery = useGrowerLotDetail(lotId);
  const lot = detailQuery.data;
  const card = lot?.latest_grading_card;

  return (
    <Sheet open={Boolean(lotId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto bg-card p-6 sm:max-w-lg">
        <SheetHeader className="p-0 pb-4">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <SheetTitle className="font-mono text-lg font-bold text-heading">
              {lot ? lot.lot_code : "Đang tải lô…"}
            </SheetTitle>
            {lot ? <LotStatusBadge status={lot.status} /> : null}
          </div>
          <SheetDescription>
            {lot
              ? `${CULTIVAR_LABELS[lot.cultivar]} · ${lot.farm_name}, ${lot.province}`
              : "Thông tin tiến độ kiểm định và phân bổ."}
          </SheetDescription>
        </SheetHeader>

        {detailQuery.isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : lot ? (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-subtle p-4 text-sm">
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Scale className="size-3.5" aria-hidden="true" />
                  Khai báo
                </dt>
                <dd className="mt-1 font-mono font-bold text-heading tabular-nums">
                  {formatKg(lot.declared_weight_kg)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Còn khả dụng</dt>
                <dd className="mt-1 font-mono font-bold text-status-ok tabular-nums">
                  {formatKg(lot.available_weight_kg)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Thu hoạch
                </dt>
                <dd className="mt-1 font-mono tabular-nums">
                  {formatDateVi(lot.harvest_date)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Số sọt nhựa</dt>
                <dd className="mt-1 font-mono tabular-nums">
                  {lot.crates_total} sọt
                </dd>
              </div>
            </dl>

            {lot.notes ? (
              <p className="rounded-md bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground">
                {lot.notes}
              </p>
            ) : null}

            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-bold text-heading">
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
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                  Lô đang chờ kiểm định viên QA lập phiếu phân loại.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="font-mono text-xs text-muted-foreground tabular-nums">
                    Mẫu đã kiểm: n={card.fruits_inspected}/60 quả ({card.crates_sampled} sọt)
                  </p>

                  <div className="flex flex-wrap gap-2">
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
                    <div className="space-y-1 rounded-md border border-border bg-surface-subtle p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-heading">
                        <Fingerprint className="size-3.5 text-status-ok" aria-hidden="true" />
                        <span>Niêm phong SHA-256</span>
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
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
