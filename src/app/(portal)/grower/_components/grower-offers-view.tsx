"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Clock,
  Lock,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatKg, formatVnd } from "@/lib/format";
import {
  MOCK_GROWER_OFFERS,
  MOCK_HARVEST_SCHEDULES,
  MOCK_REF_PRICES,
  type MockGrowerOffer,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type LocalOfferStatus = MockGrowerOffer["status"] | "superseded";

interface LocalOfferState {
  status: LocalOfferStatus;
  declineReason?: string;
}

const DECLINE_REASONS = [
  "Giá thu mua nguyên lô chưa phù hợp",
  "Phí tăng bo / cước ghép cao hơn dự kiến",
  "Đã chốt bán cho đầu mối khác",
  "Không kịp chuẩn bị hàng cho ca nhận",
  "Lý do khác",
] as const;

const OFFER_STEPS = [
  { key: "kcs", label: "KCS đã duyệt" },
  { key: "confirm", label: "Chờ HTX chốt" },
  { key: "dispatch", label: "Xếp xe 2T" },
  { key: "gate", label: "Cổng xưởng" },
] as const;

function OfferStepper({ status }: { status: LocalOfferStatus }) {
  const trackPct =
    status === "accepted" ? 66.66 : status === "pending" ? 33.33 : 0;

  return (
    <div className="relative py-2">
      <div
        aria-hidden="true"
        className="absolute top-[19px] right-[12.5%] left-[12.5%] h-[2px] bg-border-subtle"
      >
        <div
          className={cn(
            "h-full transition-all duration-300",
            status === "declined" || status === "superseded"
              ? "bg-muted-foreground/30"
              : "bg-status-ok",
          )}
          style={{ width: `${trackPct}%` }}
        />
      </div>

      <ol className="relative grid grid-cols-4 gap-1">
        {OFFER_STEPS.map((step, idx) => {
          const isDone =
            status === "accepted"
              ? idx < 2
              : status === "pending"
                ? idx < 1
                : idx === 0;
          const isCurrent =
            (status === "accepted" && idx === 2) ||
            (status === "pending" && idx === 1);
          const isDimmed = status === "declined" || status === "superseded";

          return (
            <li key={step.key} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  "flex size-[22px] items-center justify-center rounded-full border-2 transition-colors",
                  isDone && !isDimmed
                    ? "border-status-ok bg-status-ok text-white"
                    : isCurrent && !isDimmed
                      ? "border-status-ok bg-card text-status-ok"
                      : "border-border bg-card text-muted-foreground",
                )}
              >
                {isDone && !isDimmed ? (
                  <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                ) : isCurrent && !isDimmed ? (
                  <span
                    className="size-2 rounded-full bg-status-ok"
                    aria-hidden="true"
                  />
                ) : null}
              </span>
              <span
                className={cn(
                  "text-center text-xs",
                  isCurrent && !isDimmed
                    ? "font-semibold text-status-warn"
                    : isDone && !isDimmed
                      ? "font-semibold text-status-ok"
                      : "text-muted-foreground",
                )}
              >
                {status === "accepted" && idx === 1 ? "HTX đã chốt" : step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function OfferStatus({ status }: { status: LocalOfferStatus }) {
  const meta = {
    accepted: { label: "Đã chốt", text: "text-status-ok", dot: "bg-status-ok" },
    declined: {
      label: "Đã từ chối",
      text: "text-status-err",
      dot: "bg-status-err-bar",
    },
  }[status as string] ?? {
    label: "Đã đóng",
    text: "text-muted-foreground",
    dot: "bg-muted-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium",
        meta.text,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", meta.dot)}
      />
      {meta.label}
    </span>
  );
}

export function GrowerOffersView() {
  const [offerStates, setOfferStates] = useState<Record<string, LocalOfferState>>(
    () =>
      Object.fromEntries(
        MOCK_GROWER_OFFERS.map((offer) => [offer.id, { status: offer.status }]),
      ),
  );
  const [declineTarget, setDeclineTarget] = useState<MockGrowerOffer | null>(
    null,
  );
  const [selectedReason, setSelectedReason] = useState<string>(
    DECLINE_REASONS[0],
  );
  const [customNote, setCustomNote] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const pendingCount = MOCK_GROWER_OFFERS.filter(
    (offer) => (offerStates[offer.id]?.status ?? offer.status) === "pending",
  ).length;
  const hasResponded = pendingCount < MOCK_GROWER_OFFERS.length;

  function handleAccept(chosen: MockGrowerOffer) {
    setOfferStates((prev) => {
      const next: Record<string, LocalOfferState> = { ...prev };
      for (const offer of MOCK_GROWER_OFFERS) {
        const current = prev[offer.id]?.status ?? offer.status;
        if (offer.id === chosen.id) {
          next[offer.id] = { status: "accepted" };
        } else if (current === "pending") {
          next[offer.id] = { status: "superseded" };
        }
      }
      return next;
    });
    toast.success(`Đã chốt nguyên lô ${chosen.demandCode}`, {
      description: `${chosen.lotCode} đã khóa cho ${chosen.factoryName}. Các đề nghị cạnh tranh tự động chuyển sang trạng thái đã thay thế.`,
    });
  }

  function openDeclineDialog(offer: MockGrowerOffer) {
    setDeclineTarget(offer);
    setSelectedReason(DECLINE_REASONS[0]);
    setCustomNote("");
  }

  function confirmDecline() {
    if (!declineTarget) return;
    const reasonText =
      selectedReason === "Lý do khác" && customNote.trim()
        ? customNote.trim()
        : selectedReason;

    setOfferStates((prev) => ({
      ...prev,
      [declineTarget.id]: {
        status: "declined",
        declineReason: reasonText,
      },
    }));
    toast(`Đã từ chối đề nghị ${declineTarget.demandCode}`, {
      description: `Lý do: ${reasonText}`,
    });
    setDeclineTarget(null);
  }

  function resetSimulation() {
    setExpandedId(null);
    setOfferStates(
      Object.fromEntries(
        MOCK_GROWER_OFFERS.map((offer) => [offer.id, { status: offer.status }]),
      ),
    );
    toast.success("Đã khôi phục trạng thái mô phỏng ban đầu");
  }

  const allRefMin = Math.min(...MOCK_REF_PRICES.map((r) => r.minVndPerKg));
  const allRefMax = Math.max(...MOCK_REF_PRICES.map((r) => r.maxVndPerKg));
  const refSpan = Math.max(1, allRefMax - allRefMin);

  return (
    <div
      data-full-bleed
      className="-mx-4 -my-4 flex flex-1 flex-col sm:-mx-5 lg:-mx-6 xl:flex-row"
    >
      <section
        aria-labelledby="offers-heading"
        className="flex min-w-0 flex-1 flex-col gap-4.5 p-4 sm:p-5 lg:p-7"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2
              id="offers-heading"
              className="font-heading text-lg font-semibold tracking-[-0.01em] text-heading"
            >
              Đề nghị thu mua nguyên lô cho LOT-DN-04
            </h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              540 kg, 27 sọt Xoài Keo, KCS đã duyệt. Chấp nhận một đề nghị thì
              các đề nghị còn lại tự đóng.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-3.5" aria-hidden="true" />
              Giá riêng tư
            </span>
            {hasResponded ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetSimulation}
              >
                Đặt lại mô phỏng
              </Button>
            ) : (
              <span>{pendingCount} đề nghị đang mở</span>
            )}
          </div>
        </div>

        {MOCK_GROWER_OFFERS.map((offer, index) => {
          const state = offerStates[offer.id] ?? { status: offer.status };
          const isPending = state.status === "pending";
          const isAccepted = state.status === "accepted";
          const isInactive =
            state.status === "declined" || state.status === "superseded";
          const isHighlighted = isAccepted || (isPending && index === 0);
          const isOpen =
            isAccepted || (isPending && (index === 0 || expandedId === offer.id));
          const pricePerKg = Math.round(offer.grossValueVnd / offer.weightKg);
          const strongMatch = offer.score >= 85;

          return (
            <article
              key={offer.id}
              className={cn(
                "rounded-xl border bg-card px-4 sm:px-6",
                isHighlighted ? "border-status-ok-border" : "border-border",
              )}
            >
              <div className="flex items-start gap-3.5 py-5">
                <span
                  title="Điểm phù hợp trên 100"
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-md font-heading text-base font-semibold tabular-nums",
                    isInactive
                      ? "bg-surface-subtle text-muted-foreground"
                      : strongMatch
                        ? "bg-status-ok-bg text-status-ok"
                        : "bg-surface-subtle text-status-warn",
                  )}
                >
                  <span className="sr-only">Điểm phù hợp </span>
                  {offer.score}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading text-base font-semibold text-heading">
                    {offer.factoryName}
                    <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
                      {offer.demandCode}
                    </span>
                  </h3>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    {offer.productLine} · Nhận ngày {offer.receivingDate}
                  </p>
                </div>
                {isPending ? (
                  <span
                    className={cn(
                      "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md px-2 font-mono text-xs font-medium",
                      index === 0
                        ? "bg-status-warn-bg text-status-warn"
                        : "bg-surface-subtle text-muted-foreground",
                    )}
                  >
                    <Clock className="size-3.5" aria-hidden="true" />
                    <span className="sr-only">Còn </span>
                    {offer.ttlLabel}
                  </span>
                ) : (
                  <OfferStatus status={state.status} />
                )}
              </div>

              {isOpen ? (
                <div className="pb-5">
                  <OfferStepper status={state.status} />
                </div>
              ) : null}

              <dl className="grid grid-cols-1 gap-4 border-t border-border py-4.5 sm:grid-cols-3">
                <div>
                  <dt className="text-[13px] text-muted-foreground">
                    Giá trị nguyên lô
                  </dt>
                  <dd className="mt-0.5 font-mono text-xl font-semibold text-heading">
                    {formatVnd(offer.grossValueVnd)}
                  </dd>
                  <dd className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {formatVnd(pricePerKg)}/kg × {formatKg(offer.weightKg)}
                  </dd>
                </div>
                <div className="sm:border-l sm:border-border sm:pl-6">
                  <dt className="text-[13px] text-muted-foreground">
                    Cước ghép xe 2T (ước tính)
                  </dt>
                  <dd className="mt-0.5 font-mono text-xl font-semibold text-heading">
                    {formatVnd(offer.sharedFreightVnd)}
                  </dd>
                  <dd className="mt-0.5 text-xs text-muted-foreground">
                    Chạy riêng:{" "}
                    <span className="font-mono">
                      {formatVnd(offer.soloFreightVnd)}
                    </span>
                  </dd>
                </div>
                <div className="sm:border-l sm:border-border sm:pl-6">
                  <dt className="text-[13px] text-muted-foreground">
                    Tiết kiệm nhờ ghép
                  </dt>
                  <dd className="mt-0.5 font-mono text-xl font-semibold text-status-ok">
                    {formatVnd(offer.freightSavingVnd)}
                  </dd>
                  <dd className="mt-0.5 text-xs text-muted-foreground">
                    {offer.feederFeeVnd > 0 ? (
                      <span className="text-status-err">
                        Phí tăng bo: {formatVnd(offer.feederFeeVnd)}
                      </span>
                    ) : (
                      <>
                        Đổi sọt:{" "}
                        {offer.crateExchangeAvailable === null
                          ? "Chờ xác nhận"
                          : offer.crateExchangeAvailable
                            ? "Có hỗ trợ"
                            : "Tự thu hồi"}
                      </>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-4">
                <p className="text-[13px] text-muted-foreground">
                  {isAccepted
                    ? "Đã chốt, sẵn sàng xếp chuyến xe 2T."
                    : state.status === "declined"
                      ? `Lý do từ chối: ${state.declineReason ?? "Không có ghi chú"}`
                      : state.status === "superseded"
                        ? "Tự đóng vì HTX đã chốt đề nghị khác."
                        : `Hạn từ lúc cắt đến lúc nhận: ${
                            offer.maxHarvestToReceivingHours === null
                              ? "Chờ xác nhận"
                              : `${offer.maxHarvestToReceivingHours} giờ`
                          }`}
                </p>
                {isPending && isOpen ? (
                  <div className="flex items-center gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openDeclineDialog(offer)}
                    >
                      Từ chối
                    </Button>
                    <Button type="button" onClick={() => handleAccept(offer)}>
                      Chấp nhận nguyên lô
                    </Button>
                  </div>
                ) : isPending ? (
                  <Button
                    type="button"
                    variant="ghost"
                    aria-expanded={false}
                    onClick={() => setExpandedId(offer.id)}
                  >
                    Xem chi tiết
                  </Button>
                ) : isAccepted ? (
                  <div className="flex items-center gap-2.5">
                    <Button asChild variant="outline">
                      <Link href={`/trace/${offer.lotCode}`}>Truy xuất QR</Link>
                    </Button>
                    <Button asChild>
                      <Link href="/grower/trips">
                        <Truck className="size-4" aria-hidden="true" />
                        Xem chuyến xe
                      </Link>
                    </Button>
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
        <p className="text-xs text-muted-foreground">
          Dữ liệu mẫu, thao tác ở đây chưa lưu vào hệ thống.
        </p>
      </section>

      <aside
        aria-label="Lịch thu hoạch và giá tham chiếu"
        className="w-full shrink-0 border-t border-border bg-card px-5.5 py-5 xl:w-[320px] xl:border-t-0 xl:border-l"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
          <h2 className="font-heading text-sm font-semibold text-heading">
            Lịch thu hoạch dự kiến
          </h2>
          <Link
            href="/grower/calendar"
            className="text-[13px] font-medium text-status-ok underline-offset-4 hover:underline"
          >
            Xem lịch
          </Link>
        </div>
        <ul className="divide-y divide-border border-b border-border">
          {MOCK_HARVEST_SCHEDULES.map((item) => {
            const isUrgent =
              item.status === "ready" && item.ripeness === "Chín mềm";
            return (
              <li key={item.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12.5px] font-semibold text-heading">
                    {item.expectedDate}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs",
                      isUrgent ? "text-status-err" : "text-muted-foreground",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full",
                        isUrgent ? "bg-status-err-bar" : "bg-muted-foreground",
                      )}
                    />
                    {isUrgent ? "Chín gấp" : item.ripeness}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-heading">
                  {item.cultivar} · khoảng {formatKg(item.estimatedKg)} (
                  {item.estimatedCrates} sọt)
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.commune}, {item.province}
                </p>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between gap-2 pt-6">
          <h2 className="font-heading text-sm font-semibold text-heading">
            Giá tham chiếu tuần
          </h2>
          <span className="text-xs text-muted-foreground">đ/kg</span>
        </div>
        <ul className="mt-3 space-y-4.5">
          {MOCK_REF_PRICES.map((ref) => {
            const leftPct = ((ref.minVndPerKg - allRefMin) / refSpan) * 100;
            const widthPct = Math.max(
              8,
              ((ref.maxVndPerKg - ref.minVndPerKg) / refSpan) * 100,
            );
            const midPrice = Math.round((ref.minVndPerKg + ref.maxVndPerKg) / 2);
            return (
              <li key={ref.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-medium text-heading">
                    {ref.cultivar}
                  </span>
                  <span
                    title="Mức giữa khoảng giá"
                    className="font-mono text-[13px] font-semibold text-status-ok"
                  >
                    {midPrice.toLocaleString("vi-VN")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {ref.grade}, {ref.region}
                </p>
                <div className="relative mt-2 h-1 rounded-full bg-border">
                  <div
                    className="absolute top-0 h-full rounded-full bg-primary"
                    style={{
                      left: `${Math.min(leftPct, 92)}%`,
                      width: `${Math.min(100 - Math.min(leftPct, 92), widthPct)}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between font-mono text-xs text-muted-foreground">
                  <span>{ref.minVndPerKg.toLocaleString("vi-VN")}</span>
                  <span>{ref.maxVndPerKg.toLocaleString("vi-VN")}</span>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-xs text-muted-foreground">
          Giá chỉ để tham khảo. Giá chốt nằm trong từng đề nghị.
        </p>
      </aside>

      <Dialog
        open={Boolean(declineTarget)}
        onOpenChange={(open) => !open && setDeclineTarget(null)}
      >
        <DialogContent className="max-w-md rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold text-heading">
              Từ chối đề nghị{" "}
              <span className="font-mono">{declineTarget?.demandCode}</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Chọn lý do để hệ thống phản hồi lại nhà máy và giải phóng lô hàng
              cho các đề nghị phù hợp khác.
            </DialogDescription>
          </DialogHeader>

          <fieldset className="space-y-2 py-1">
            <legend className="sr-only">Chọn lý do từ chối</legend>
            {DECLINE_REASONS.map((reason) => {
              const checked = selectedReason === reason;
              return (
                <label
                  key={reason}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-[13px] transition-colors",
                    checked
                      ? "border-primary bg-surface-subtle font-medium text-heading"
                      : "border-border-subtle bg-card text-foreground hover:bg-surface-subtle/60",
                  )}
                >
                  <input
                    type="radio"
                    name="decline-reason"
                    value={reason}
                    checked={checked}
                    onChange={() => setSelectedReason(reason)}
                    className="size-3.5 accent-primary"
                  />
                  <span>{reason}</span>
                </label>
              );
            })}
          </fieldset>

          {selectedReason === "Lý do khác" ? (
            <textarea
              rows={2}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Nhập lý do cụ thể…"
              className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          ) : null}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeclineTarget(null)}
              className="h-9 rounded-md px-4 text-[13px]"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmDecline}
              className="h-9 rounded-md px-4 text-[13px]"
            >
              Xác nhận từ chối
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
