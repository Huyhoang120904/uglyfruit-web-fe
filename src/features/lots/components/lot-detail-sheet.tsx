"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Fingerprint,
  FlaskConical,
  Loader2,
  MapPin,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  GradingCardStatusBadge,
  LotStatusBadge,
  SourceTypeBadge,
  SpecStatusBadge,
} from "@/features/lots/components/status-badges";
import { useLotDetail, useSignGradingCard } from "@/features/lots/hooks";
import {
  CULTIVAR_LABELS,
  type GradingCardRead,
} from "@/features/lots/types";
import {
  formatDateTimeVi,
  formatDateVi,
  formatKg,
  formatShortHash,
} from "@/lib/format";
import { useOpsUIStore } from "@/store/ops-ui-provider";

function CardDetails({
  card,
  cratesTotal,
  lotId,
}: {
  card: GradingCardRead;
  cratesTotal: number;
  lotId: string;
}) {
  const [reviewerName, setReviewerName] = useState("Nguyễn Minh Tâm");
  const [reviewerError, setReviewerError] = useState<string | null>(null);
  const signMutation = useSignGradingCard();

  const minCratesRequired = Math.max(3, Math.ceil(0.1 * cratesTotal));
  const sampleRatio = Math.min(100, Math.round((card.fruits_inspected / 48) * 100));

  function validateReviewerName(value: string): boolean {
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setReviewerError("Vui lòng nhập họ tên QA ký xác nhận (tối thiểu 2 ký tự).");
      return false;
    }
    setReviewerError(null);
    return true;
  }

  async function handleSign() {
    if (!validateReviewerName(reviewerName)) {
      return;
    }
    try {
      await signMutation.mutateAsync({
        lotId,
        revision: card.revision,
        payload: { reviewer_name: reviewerName.trim() },
      });
    } catch {
      // Lỗi đã được hiển thị qua toast của useSignGradingCard
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <GradingCardStatusBadge status={card.status} revision={card.revision} />
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          Cập nhật {formatDateTimeVi(card.created_at)}
        </span>
      </div>

      <section aria-label="Cỡ mẫu kiểm định" className="space-y-2 rounded-lg border border-border bg-surface-subtle p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-heading">
            Độ tin cậy lấy mẫu (Wilson n ≥ 48)
          </span>
          <span className="font-mono text-xs font-bold tabular-nums text-foreground">
            n={card.fruits_inspected}/60 quả · {card.crates_sampled}/{minCratesRequired} sọt
          </span>
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-border-subtle"
          role="progressbar"
          aria-valuenow={sampleRatio}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tỷ lệ mẫu quả đã kiểm định"
        >
          <div
            className={
              card.low_sample_power
                ? "h-full rounded-full bg-status-err-bar transition-all"
                : "h-full rounded-full bg-status-ok transition-all"
            }
            style={{ width: `${sampleRatio}%` }}
          />
        </div>
        {card.low_sample_power ? (
          <p className="flex items-start gap-1.5 text-xs font-medium text-status-err">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              Cỡ mẫu thấp hơn ngưỡng khuyến nghị. Kết quả cần ghi chú rõ khi phân bổ nhà máy.
            </span>
          </p>
        ) : (
          <p className="flex items-start gap-1.5 text-xs font-medium text-status-ok">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>Đạt lực thống kê lấy mẫu cho phân loại lô công nghiệp.</span>
          </p>
        )}
      </section>

      {card.visual_assessment ? (() => {
        const defectPct =
          card.visual_assessment.surface_defect_pct ??
          card.visual_assessment.defect_rate_pct;
        const colorLabel =
          card.visual_assessment.color_index ??
          card.visual_assessment.color_stage;
        const noteText =
          card.visual_assessment.summary ?? card.visual_assessment.notes;

        return (
          <section aria-label="Đánh giá ngoại quan" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Đánh giá ngoại quan
              </h3>
              <SourceTypeBadge sourceType={card.visual_assessment.source_type ?? "ai_vision"} />
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border p-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Tỷ lệ lỗi vỏ</dt>
                <dd className="font-mono font-semibold tabular-nums text-foreground">
                  {defectPct !== null && defectPct !== undefined
                    ? `${defectPct.toLocaleString("vi-VN")}%`
                    : "Chưa có"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Phân hạng lô</dt>
                <dd className="font-semibold text-foreground">
                  {card.visual_assessment.uniformity_grade ?? "Đang đánh giá"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">Màu sắc & nhận định</dt>
                <dd className="mt-0.5 text-foreground">
                  {colorLabel ? `${colorLabel}. ` : ""}
                  {noteText ?? "Không có ghi chú thêm."}
                </dd>
              </div>
            </dl>
          </section>
        );
      })() : null}

      <section aria-label="Thông số đo vật lý" className="space-y-2.5">
        <div className="flex items-center gap-1.5">
          <FlaskConical className="size-4 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">
            Đo lường vật lý (°Brix & độ cứng)
          </h3>
        </div>
        {card.physical_measurements.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
            Chưa có phép đo thiết bị nào cho phiên bản phiếu này.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {card.physical_measurements.map((item, idx) => (
              <li
                key={`${item.metric}-${idx}`}
                className="flex items-start justify-between gap-3 p-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {item.metric}
                    </span>
                    <SourceTypeBadge sourceType={item.source_type ?? "instrument"} />
                  </div>
                  {item.device_id ? (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {item.device_id}
                    </p>
                  ) : null}
                </div>
                <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-foreground">
                  {item.value.toLocaleString("vi-VN")} {item.unit}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Đánh giá tiêu chuẩn nhà máy" className="space-y-2.5">
        <h3 className="text-sm font-semibold text-foreground">
          Tương thích tiêu chuẩn nhà máy
        </h3>
        {card.factory_spec_evaluation.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
            Chưa có kết quả đối chiếu tiêu chuẩn nhà máy.
          </p>
        ) : (
          <ul className="space-y-2">
            {card.factory_spec_evaluation.map((spec, idx) => (
              <li
                key={spec.factory_code ?? `${spec.line}-${idx}`}
                className="space-y-1.5 rounded-lg border border-border p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {spec.factory_name ?? `Dây chuyền ${spec.line}`}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {spec.factory_code ?? spec.line}
                      {spec.min_brix ? ` · Min ${spec.min_brix} °Brix` : ""}
                    </p>
                  </div>
                  <SpecStatusBadge status={spec.status} />
                </div>
                {spec.reason ? (
                  <p className="text-xs text-muted-foreground">{spec.reason}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Separator />

      {card.status === "draft" ? (
        <section aria-label="Ký xác nhận phiếu phân loại" className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="qa-reviewer-name">Người kiểm định QA ký số</Label>
            <Input
              id="qa-reviewer-name"
              value={reviewerName}
              onChange={(event) => {
                setReviewerName(event.target.value);
                if (reviewerError) setReviewerError(null);
              }}
              onBlur={() => validateReviewerName(reviewerName)}
              className="min-h-11"
              aria-invalid={Boolean(reviewerError)}
              aria-describedby={reviewerError ? "qa-reviewer-error" : undefined}
            />
            {reviewerError ? (
              <p
                id="qa-reviewer-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {reviewerError}
              </p>
            ) : null}
          </div>
          <Button
            className="min-h-11 w-full gap-2 font-semibold"
            onClick={() => void handleSign()}
            disabled={signMutation.isPending}
          >
            {signMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Đang niêm phong SHA-256…</span>
              </>
            ) : (
              <>
                <ShieldCheck className="size-4" aria-hidden="true" />
                <span>Ký xác nhận phiếu r{card.revision}</span>
              </>
            )}
          </Button>
        </section>
      ) : (
        <section
          aria-label="Niêm phong SHA-256"
          className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/50 p-3"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Fingerprint className="size-4 text-status-ok" aria-hidden="true" />
            <span>Niêm phong toàn vẹn SHA-256 (chỉ đọc)</span>
          </div>
          <p className="break-all font-mono text-xs text-foreground">
            {card.card_sha256 ?? "Chưa có mã băm"}
          </p>
          <p className="text-xs text-muted-foreground">
            Ký bởi <strong className="font-medium text-foreground">{card.reviewer_name ?? "—"}</strong>{" "}
            lúc {formatDateTimeVi(card.signed_at)}
          </p>
        </section>
      )}
    </div>
  );
}

export function LotDetailSheet() {
  const selectedLotId = useOpsUIStore((state) => state.selectedLotId);
  const setSelectedLotId = useOpsUIStore((state) => state.setSelectedLotId);
  const detailQuery = useLotDetail(selectedLotId);

  const lot = detailQuery.data?.data;
  const revisions =
    lot?.grading_cards && lot.grading_cards.length > 0
      ? lot.grading_cards
      : lot?.latest_grading_card
        ? [lot.latest_grading_card]
        : [];

  return (
    <Sheet
      open={Boolean(selectedLotId)}
      onOpenChange={(open) => {
        if (!open) setSelectedLotId(null);
      }}
    >
      <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-xl">
        <SheetHeader className="p-0 pb-4">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <SheetTitle className="font-mono text-lg font-semibold">
              {lot ? lot.lot_code : "Đang tải chi tiết lô…"}
            </SheetTitle>
            {lot ? <LotStatusBadge status={lot.status} /> : null}
          </div>
          <SheetDescription>
            {lot
              ? `${CULTIVAR_LABELS[lot.cultivar]} · ${lot.farm_name}, ${lot.province}`
              : "Phiếu phân loại số và lịch sử niêm phong SHA-256."}
          </SheetDescription>
        </SheetHeader>

        {detailQuery.isLoading ? (
          <div className="space-y-4 py-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : detailQuery.isError ? (
          <div
            role="alert"
            className="rounded-lg border border-status-err/30 bg-status-err-bg p-4 text-sm text-status-err"
          >
            Không thể tải chi tiết lô hàng.{" "}
            {detailQuery.error instanceof Error ? detailQuery.error.message : ""}
          </div>
        ) : lot ? (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-card p-3.5 text-sm sm:grid-cols-3">
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Scale className="size-3.5" aria-hidden="true" />
                  Khai báo
                </dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                  {formatKg(lot.declared_weight_kg)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Còn khả dụng</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                  {formatKg(lot.available_weight_kg)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Thu hoạch
                </dt>
                <dd className="mt-0.5 font-mono tabular-nums">
                  {formatDateVi(lot.harvest_date)}
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-3">
                <dt className="text-xs text-muted-foreground">Mã QR công khai (ULID)</dt>
                <dd className="mt-0.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-foreground">
                  <span>{lot.public_ulid}</span>
                  {lot.latest_grading_card?.card_sha256 ? (
                    <span className="text-muted-foreground">
                      SHA: {formatShortHash(lot.latest_grading_card.card_sha256)}
                    </span>
                  ) : null}
                </dd>
              </div>
            </dl>

            {lot.notes ? (
              <p className="rounded-lg bg-muted px-3.5 py-2.5 text-sm text-foreground">
                {lot.notes}
              </p>
            ) : null}

            {revisions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center">
                <p className="text-sm font-medium text-foreground">
                  Chưa có Phiếu phân loại số
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Lô đang chờ tải ảnh AI Vision hoặc chờ kiểm định viên QA lập phiếu nháp đầu tiên.
                </p>
              </div>
            ) : revisions.length === 1 && revisions[0] ? (
              <CardDetails
                card={revisions[0]}
                cratesTotal={lot.crates_total}
                lotId={lot.id}
              />
            ) : (
              <Tabs defaultValue={`rev-${revisions[0]?.revision ?? 1}`}>
                <TabsList className="w-full justify-start">
                  {revisions.map((rev) => (
                    <TabsTrigger
                      key={rev.id}
                      value={`rev-${rev.revision}`}
                      className="min-h-9 font-mono text-xs"
                    >
                      Phiếu r{rev.revision}
                      {rev.status === "superseded" ? " (cũ)" : ""}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {revisions.map((rev) => (
                  <TabsContent key={rev.id} value={`rev-${rev.revision}`} className="pt-4">
                    <CardDetails
                      card={rev}
                      cratesTotal={lot.crates_total}
                      lotId={lot.id}
                    />
                  </TabsContent>
                ))}
              </Tabs>
            )}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
