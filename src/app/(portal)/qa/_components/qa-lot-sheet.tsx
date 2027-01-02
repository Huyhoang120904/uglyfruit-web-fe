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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/animate-ui/components/radix/sheet";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/animate-ui/components/radix/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  GradingCardStatusBadge,
  LotStatusBadge,
  SourceTypeBadge,
  SpecStatusBadge,
} from "@/components/status-badges";
import {
  formatDateTimeVi,
  formatDateVi,
  formatKg,
  formatShortHash,
} from "@/lib/format";
import { canRoleGradeOrSign } from "@/lib/roles";
import { useCurrentUser } from "@/app/(auth)/_queries";
import {
  CULTIVAR_LABELS,
  type GradingCardRead,
} from "@/app/(portal)/qa/_schemas";
import { RIPENESS_LABELS } from "@/lib/lot-contract";
import { formatTimeVn } from "@/lib/vn-time";
import {
  useQALotDetail,
  useSignQAGradingCard,
} from "@/app/(portal)/qa/_queries";
import { CreateDraftCardForm } from "@/app/(portal)/qa/_components/create-draft-card-form";

function CardPanel({
  card,
  cratesTotal,
  lotId,
  canSign,
  defaultReviewer,
}: {
  card: GradingCardRead;
  cratesTotal: number;
  lotId: string;
  canSign: boolean;
  defaultReviewer: string;
}) {
  const [reviewerName, setReviewerName] = useState(defaultReviewer);
  const [reviewerError, setReviewerError] = useState<string | null>(null);
  const signMutation = useSignQAGradingCard();

  const minCratesRequired = Math.max(3, Math.ceil(0.1 * cratesTotal));
  const sampleRatio = Math.min(100, Math.round((card.fruits_inspected / 48) * 100));

  function validateReviewerName(value: string): boolean {
    if (value.trim().length < 2) {
      setReviewerError("Vui lòng nhập họ tên QA ký xác nhận (tối thiểu 2 ký tự).");
      return false;
    }
    setReviewerError(null);
    return true;
  }

  async function handleSign() {
    if (!validateReviewerName(reviewerName)) return;
    try {
      await signMutation.mutateAsync({
        lotId,
        revision: card.revision,
        reviewerName: reviewerName.trim(),
      });
    } catch {
      // Lỗi đã hiển thị qua toast
    }
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <GradingCardStatusBadge status={card.status} revision={card.revision} />
        <span className="text-xs text-muted-foreground tabular-nums">
          {card.drafted_by_role === "grower" ? "Vựa/HTX lập nháp · " : ""}
          Cập nhật {formatDateTimeVi(card.created_at)}
        </span>
      </div>

      <section
        aria-label="Cỡ mẫu kiểm định"
        className="space-y-1.5 rounded-lg border border-border bg-surface-subtle p-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-heading">
            Độ tin cậy lấy mẫu (Wilson n ≥ 48)
          </span>
          <span className="text-xs font-semibold tabular-nums">
            {card.fruits_inspected}/60 quả · {card.crates_sampled}/{minCratesRequired} sọt
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-border-subtle">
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
            <span>Cỡ mẫu thấp hơn ngưỡng khuyến nghị.</span>
          </p>
        ) : (
          <p className="flex items-start gap-1.5 text-xs font-medium text-status-ok">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>Đạt lực thống kê lấy mẫu cho phân loại công nghiệp.</span>
          </p>
        )}
      </section>

      <p className="text-xs">
        <span className="text-muted-foreground">Xưởng: </span>
        <span className="font-medium text-heading">
          {card.factory_name ?? "Chưa gắn xưởng (không tính cho chào lô)"}
        </span>
      </p>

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
          <section aria-label="Đánh giá ngoại quan" className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-heading">Đánh giá ngoại quan</h3>
              <SourceTypeBadge
                sourceType={card.visual_assessment.source_type ?? "ai_vision"}
              />
            </div>
            <dl className="grid grid-cols-2 gap-2 rounded-lg border border-border p-2.5 text-[13px]">
              <div>
                <dt className="text-xs text-muted-foreground">Tỷ lệ lỗi vỏ</dt>
                <dd className="font-semibold tabular-nums">
                  {defectPct !== null && defectPct !== undefined
                    ? `${defectPct.toLocaleString("vi-VN")}%`
                    : "Chưa có"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Phân hạng lô</dt>
                <dd className="font-semibold">
                  {card.visual_assessment.uniformity_grade ?? "Đang đánh giá"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">Màu sắc &amp; nhận định</dt>
                <dd className="mt-0.5 text-foreground">
                  {colorLabel ? `${colorLabel}. ` : ""}
                  {noteText ?? "Không có ghi chú thêm."}
                </dd>
              </div>
            </dl>
          </section>
        );
      })() : null}

      <section aria-label="Đo lường vật lý" className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <FlaskConical className="size-4 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-sm font-bold text-heading">
            Đo lường vật lý (°Brix &amp; độ cứng)
          </h3>
        </div>
        {card.physical_measurements.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-2.5 text-xs text-muted-foreground">
            Chưa có phép đo thiết bị nào.
          </p>
        ) : (
          <ul className="divide-y divide-border-subtle rounded-lg border border-border">
            {card.physical_measurements.map((item, idx) => (
              <li
                key={`${item.metric}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[13px] font-medium text-foreground">
                    {item.metric}
                  </span>
                  <SourceTypeBadge sourceType={item.source_type ?? "instrument"} />
                  {item.device_id ? (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {item.device_id}
                    </span>
                  ) : null}
                </div>
                <span className="shrink-0 text-[13px] font-semibold text-heading tabular-nums">
                  {item.value.toLocaleString("vi-VN")} {item.unit}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Tương thích xưởng" className="space-y-1.5">
        <h3 className="text-sm font-bold text-heading">
          Tương thích tiêu chuẩn nhà máy
        </h3>
        {card.factory_spec_evaluation.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-2.5 text-xs text-muted-foreground">
            Chưa có kết luận theo dây chuyền. Lập phiếu nháp mới nếu KCS cần ghi
            kết luận.
          </p>
        ) : null}
        <ul className="space-y-1.5">
          {card.factory_spec_evaluation.map((spec, idx) => (
            <li
              key={spec.factory_code ?? `${spec.line}-${idx}`}
              className="space-y-0.5 rounded-lg border border-border px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-heading">
                  {spec.factory_name ?? `Dây chuyền ${spec.line}`}
                </p>
                <SpecStatusBadge status={spec.status} />
              </div>
              {spec.reason ? (
                <p className="text-xs text-muted-foreground">{spec.reason}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <Separator />

      {card.status === "draft" && card.drafted_by_role === "grower" ? (
        <p className="rounded-lg border border-dashed border-border p-2.5 text-xs text-muted-foreground">
          Phiếu nháp của vựa chỉ để tham khảo, không ký được. KCS lập phiếu mới
          rồi ký phiếu đó.
        </p>
      ) : card.status === "draft" ? (
        <section aria-label="Ký xác nhận phiếu" className="space-y-2.5">
          <div className="space-y-1.5">
            <Label htmlFor="qa-reviewer-name">Người kiểm định QA ký số</Label>
            <Input
              id="qa-reviewer-name"
              placeholder="Nhập họ tên KCS ký xác nhận"
              value={reviewerName}
              onChange={(e) => {
                setReviewerName(e.target.value);
                if (reviewerError) setReviewerError(null);
              }}
              onBlur={() => validateReviewerName(reviewerName)}
              disabled={!canSign}
              className="h-9 w-full rounded-md bg-card text-[13px]"
              aria-invalid={Boolean(reviewerError)}
              aria-describedby={reviewerError ? "qa-reviewer-err" : undefined}
            />
            {reviewerError ? (
              <p id="qa-reviewer-err" role="alert" className="text-xs text-destructive">
                {reviewerError}
              </p>
            ) : null}
          </div>
          <Button
            onClick={() => void handleSign()}
            disabled={!canSign || signMutation.isPending}
            variant="confirm"
            className="h-9 w-full text-[13px]"
          >
            {signMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Đang ký xác nhận…</span>
              </>
            ) : (
              <>
                <ShieldCheck className="size-4" aria-hidden="true" />
                <span>
                  {canSign
                    ? `Ký xác nhận phiếu r${card.revision}`
                    : "Cần quyền Kiểm định QC/QA để ký"}
                </span>
              </>
            )}
          </Button>
        </section>
      ) : (
        <section className="space-y-1 rounded-lg border border-border bg-surface-subtle p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-heading">
            <Fingerprint className="size-4 text-status-ok" aria-hidden="true" />
            <span>Chữ ký xác thực SHA-256</span>
          </p>
          <p className="break-all font-mono text-xs text-foreground">
            {card.card_sha256 ?? "Chưa có mã băm"}
          </p>
          <p className="text-xs text-muted-foreground">
            Ký bởi <strong>{card.reviewer_name ?? "—"}</strong> lúc{" "}
            {formatDateTimeVi(card.signed_at)}
          </p>
        </section>
      )}
    </div>
  );
}

export function QALotSheet({
  lotId,
  defaultFactoryId,
  onClose,
}: {
  lotId: string | null;
  defaultFactoryId?: string | null;
  onClose: () => void;
}) {
  const [showDraftForm, setShowDraftForm] = useState(false);
  const { data: user } = useCurrentUser();
  const detailQuery = useQALotDetail(lotId);
  const lot = detailQuery.data;
  // Lô đã đóng hoặc huỷ chỉ còn để xem.
  const canGrade =
    canRoleGradeOrSign(user?.role) &&
    lot?.status !== "cancelled" &&
    lot?.status !== "closed";

  const revisions =
    lot?.grading_cards && lot.grading_cards.length > 0
      ? lot.grading_cards
      : lot?.latest_grading_card
        ? [lot.latest_grading_card]
        : [];

  const draftToggleButton = canGrade ? (
    <Button
      type="button"
      variant="outline"
      onClick={() => setShowDraftForm((prev) => !prev)}
      className="h-7 shrink-0 rounded-md px-2.5 text-xs font-medium text-heading"
    >
      {showDraftForm ? "Đóng biểu mẫu nháp" : "+ Lập phiếu nháp mới"}
    </Button>
  ) : null;

  return (
    <Sheet
      open={Boolean(lotId)}
      onOpenChange={(open) => {
        if (!open) {
          setShowDraftForm(false);
          onClose();
        }
      }}
    >
      <SheetContent className="w-full overflow-y-auto bg-card p-4 sm:max-w-lg sm:p-5">
        <SheetHeader className="p-0 pb-2.5">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <SheetTitle className="font-mono text-base font-semibold text-heading">
              {lot ? lot.lot_code : "Đang tải chi tiết lô…"}
            </SheetTitle>
            {lot ? <LotStatusBadge status={lot.status} /> : null}
          </div>
          <SheetDescription className="text-xs">
            {lot
              ? `${CULTIVAR_LABELS[lot.cultivar]} · ${lot.farm_name}, ${lot.province}`
              : "Phiếu phân loại số và lịch sử ký xác nhận."}
          </SheetDescription>
        </SheetHeader>

        {detailQuery.isLoading ? (
          <div className="space-y-4 py-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : detailQuery.isError ? (
          <div
            role="alert"
            className="rounded-lg border border-status-err-border bg-status-err-bg p-4 text-sm text-status-err"
          >
            Không thể tải chi tiết lô.
          </div>
        ) : lot ? (
          <div className="space-y-3.5">
            <dl className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-subtle p-2.5 text-[13px] sm:grid-cols-3">
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Scale className="size-3.5" aria-hidden="true" />
                  Khai báo
                </dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {formatKg(lot.declared_weight_kg)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Còn khả dụng</dt>
                <dd className="mt-0.5 font-semibold text-status-ok tabular-nums">
                  {formatKg(lot.available_weight_kg)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Thu hoạch
                </dt>
                <dd className="mt-0.5 tabular-nums">
                  {formatDateVi(lot.harvest_date)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Độ chín</dt>
                <dd className="mt-0.5">
                  {lot.ripeness ? RIPENESS_LABELS[lot.ripeness] : "Chưa khai"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Giờ cắt (giờ VN)</dt>
                <dd className="mt-0.5 tabular-nums">
                  {lot.harvested_at ? formatTimeVn(lot.harvested_at) : "Chưa khai"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Số sọt</dt>
                <dd className="mt-0.5 tabular-nums">{lot.crates_total} sọt</dd>
              </div>
              <div className="col-span-2 border-t border-border-subtle pt-1.5 sm:col-span-3">
                <dt className="text-[11px] text-muted-foreground">QR ULID</dt>
                <dd className="mt-0.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px]">
                  <span>{lot.public_ulid}</span>
                  {lot.latest_grading_card?.card_sha256 ? (
                    <span className="text-muted-foreground">
                      SHA: {formatShortHash(lot.latest_grading_card.card_sha256)}
                    </span>
                  ) : null}
                </dd>
              </div>
            </dl>

            {revisions.length === 0 ? (
              <div className="space-y-3">
                {draftToggleButton ? (
                  <div className="flex justify-end">{draftToggleButton}</div>
                ) : null}
                {showDraftForm && canGrade ? (
                  <CreateDraftCardForm
                    lotId={lot.id}
                    cratesTotal={lot.crates_total}
                    defaultFactoryId={defaultFactoryId}
                    onCreated={() => setShowDraftForm(false)}
                  />
                ) : null}
                <p className="rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
                  Chưa có Phiếu phân loại số nào cho lô này.
                </p>
              </div>
            ) : revisions.length === 1 && revisions[0] ? (
              <div className="space-y-3">
                {draftToggleButton ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex h-7 items-center rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground">
                      r{revisions[0].revision} (Mới nhất)
                    </span>
                    {draftToggleButton}
                  </div>
                ) : null}
                {showDraftForm && canGrade ? (
                  <CreateDraftCardForm
                    lotId={lot.id}
                    cratesTotal={lot.crates_total}
                    defaultFactoryId={defaultFactoryId}
                    onCreated={() => setShowDraftForm(false)}
                  />
                ) : null}
                <CardPanel
                  card={revisions[0]}
                  cratesTotal={lot.crates_total}
                  lotId={lot.id}
                  canSign={canGrade}
                  defaultReviewer={user?.full_name ?? ""}
                />
              </div>
            ) : (
              <Tabs
                defaultValue={`rev-${revisions[0]?.revision ?? 1}`}
                className="gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <TabsList className="w-fit rounded-md border border-border bg-surface-subtle p-0.5">
                    {revisions.map((rev, idx) => (
                      <TabsTrigger
                        key={rev.id}
                        value={`rev-${rev.revision}`}
                        className="h-7 rounded-[5px] px-2.5 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                      >
                        r{rev.revision}
                        {idx === 0
                          ? " (Mới nhất)"
                          : rev.status === "superseded"
                            ? " (cũ)"
                            : ""}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {draftToggleButton}
                </div>
                {showDraftForm && canGrade ? (
                  <CreateDraftCardForm
                    lotId={lot.id}
                    cratesTotal={lot.crates_total}
                    defaultFactoryId={defaultFactoryId}
                    onCreated={() => setShowDraftForm(false)}
                  />
                ) : null}
                {revisions.map((rev) => (
                  <TabsContent
                    key={rev.id}
                    value={`rev-${rev.revision}`}
                    initial={false}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="pt-0"
                  >
                    <CardPanel
                      card={rev}
                      cratesTotal={lot.crates_total}
                      lotId={lot.id}
                      canSign={canGrade}
                      defaultReviewer={user?.full_name ?? ""}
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
