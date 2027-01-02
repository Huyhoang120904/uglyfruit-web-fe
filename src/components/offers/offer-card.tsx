"use client";

import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";
import { useOfferAction } from "@/components/offers/offer-queries";
import { QualitySummary } from "@/components/offers/quality-summary";
import { StatusDot } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { PROCESS_TYPE_LABELS } from "@/lib/demand-contract";
import { formatKg, formatVnd } from "@/lib/format";
import { CULTIVAR_LABELS, RIPENESS_LABELS } from "@/lib/lot-contract";
import {
  describeClosedReason,
  describeOfferState,
  type OfferAction,
  type OfferAudience,
  type OfferRead,
} from "@/lib/offer-contract";
import { formatDateOnly, formatDateTimeVn } from "@/lib/vn-time";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-[13px] text-foreground tabular-nums">
        {children}
      </dd>
    </div>
  );
}

function actionLabel(action: OfferAction, offer: OfferRead): string {
  switch (action) {
    case "accept":
      return "Nhận lời mời";
    case "confirm":
      return "Chốt nguyên lô";
    case "decline":
      return "Từ chối";
    case "withdraw":
      return offer.status === "invited" ? "Thu hồi lời mời" : "Rút lời chào";
  }
}

type ConfirmableAction = Exclude<OfferAction, "accept">;

function confirmCopy(
  action: ConfirmableAction,
  offer: OfferRead,
): { title: string; description: string; confirm: string } {
  const lot = offer.lot.lot_code;
  const demand = offer.demand.demand_code;
  switch (action) {
    case "confirm":
      return {
        title: `Chốt nguyên lô ${lot}?`,
        description: `Xưởng lấy toàn bộ lô, ${formatKg(offer.weight_kg)} với giá ${formatVnd(offer.unit_price_vnd_kg)}/kg, tổng ${formatVnd(offer.total_value_vnd)}. Các đề nghị khác của lô này sẽ tự huỷ. Không thể hoàn tác.`,
        confirm: "Chốt nguyên lô",
      };
    case "decline":
      return {
        title: `Từ chối lô ${lot}?`,
        description:
          offer.status === "invited"
            ? `Lời mời của ${offer.demand.factory_name} cho nhu cầu ${demand} sẽ đóng lại.`
            : `Lời chào của ${offer.lot.farm_name} cho nhu cầu ${demand} sẽ đóng lại.`,
        confirm: "Từ chối",
      };
    case "withdraw":
      return offer.status === "invited"
        ? {
            title: `Thu hồi lời mời lô ${lot}?`,
            description: `Nhà vườn sẽ không còn trả lời được lời mời cho nhu cầu ${demand}.`,
            confirm: "Thu hồi lời mời",
          }
        : {
            title: `Rút lời chào lô ${lot}?`,
            description: `${offer.demand.factory_name} sẽ không còn chốt được lô này cho nhu cầu ${demand}.`,
            confirm: "Rút lời chào",
          };
  }
}

export function OfferCard({
  offer,
  audience,
}: {
  offer: OfferRead;
  audience: OfferAudience;
}) {
  const mutation = useOfferAction();
  const [dialog, setDialog] = useState<{
    open: boolean;
    action: ConfirmableAction;
  }>({ open: false, action: "decline" });

  const { demand, lot } = offer;
  const isGrower = audience === "grower";
  const state = describeOfferState(offer.status, offer.quality.status, audience);
  const closedReason = describeClosedReason(offer.closed_reason);
  const copy = confirmCopy(dialog.action, offer);

  function closeDialog() {
    setDialog((current) => ({ ...current, open: false }));
  }

  function handleAction(action: OfferAction) {
    if (action === "accept") {
      mutation.mutate({ offerId: offer.id, action });
    } else {
      setDialog({ open: true, action });
    }
  }

  return (
    <article
      aria-label={`Lô ${lot.lot_code} cho nhu cầu ${demand.demand_code}`}
      className="flex w-full min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-2.5">
        <div className="min-w-0">
          <h3 className="font-heading text-sm font-semibold break-words text-heading">
            {isGrower ? demand.factory_name : lot.farm_name}
          </h3>
          <p className="text-[11.5px] text-muted-foreground">
            {isGrower ? demand.factory_province : lot.province} ·{" "}
            {offer.initiated_by === "factory" ? "Xưởng mời" : "Nhà vườn chào"}
          </p>
        </div>
        <StatusDot tone={state.tone}>{state.text}</StatusDot>
      </header>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-3">
        <Fact label="Lô">
          <span className="font-mono">{lot.lot_code}</span>
          <span className="block text-xs text-muted-foreground">
            {CULTIVAR_LABELS[lot.cultivar]}
            {lot.ripeness ? ` · ${RIPENESS_LABELS[lot.ripeness]}` : ""}
          </span>
        </Fact>
        <Fact label="Khối lượng nguyên lô">
          <span className="font-semibold text-heading">
            {formatKg(offer.weight_kg)}
          </span>
          <span className="block text-xs text-muted-foreground">
            {lot.crates_total} sọt
          </span>
        </Fact>
        <Fact label="Thành tiền">
          <span className="font-semibold text-heading">
            {formatVnd(offer.total_value_vnd)}
          </span>
          <span className="block text-xs text-muted-foreground">
            {formatVnd(offer.unit_price_vnd_kg)}/kg
          </span>
        </Fact>
        <Fact label={isGrower ? "Nhu cầu" : "Xưởng · Nhu cầu"}>
          {isGrower ? null : (
            <span className="block">{demand.factory_name}</span>
          )}
          <span className="font-mono">{demand.demand_code}</span>
          <span className="block text-xs text-muted-foreground">
            {PROCESS_TYPE_LABELS[demand.process_type]}
          </span>
        </Fact>
        <Fact label="Ngày nhận">
          {formatDateOnly(demand.receiving_date)}
          <span className="block text-xs text-muted-foreground">
            {demand.window_start && demand.window_end
              ? `${demand.window_start.slice(0, 5)}–${demand.window_end.slice(0, 5)}`
              : "Chờ xưởng xác nhận giờ"}
          </span>
        </Fact>
        <Fact label="Khoảng cách">
          {offer.distance_km === null
            ? "Chưa có vị trí"
            : `${offer.distance_km.toLocaleString("vi-VN")} km`}
        </Fact>
        <Fact label="Thu hoạch">{formatDateOnly(lot.harvest_date)}</Fact>
        {offer.status === "invited" && demand.respond_by ? (
          <Fact label="Hạn trả lời">
            {formatDateTimeVn(demand.respond_by)}
          </Fact>
        ) : null}
        {offer.confirmed_at ? (
          <Fact label="Chốt lúc">{formatDateTimeVn(offer.confirmed_at)}</Fact>
        ) : null}
      </dl>

      <QualitySummary
        quality={offer.quality}
        blocksConfirm={
          audience === "factory" &&
          offer.status === "offered" &&
          offer.quality.status !== "pass"
        }
      />

      {closedReason ? (
        <p className="text-xs text-muted-foreground">{closedReason}</p>
      ) : null}

      {offer.allowed_actions.length > 0 ? (
        <div className="mt-auto flex flex-wrap justify-end gap-2">
          {offer.allowed_actions.map((action) => (
            <Button
              key={action}
              type="button"
              variant={
                action === "accept" || action === "confirm"
                  ? "default"
                  : "outline"
              }
              // Xếp nút chính sau cùng, bất kể thứ tự máy chủ trả về.
              className={
                action === "accept" || action === "confirm" ? "order-last" : ""
              }
              disabled={mutation.isPending}
              aria-label={`${actionLabel(action, offer)}: lô ${lot.lot_code}, nhu cầu ${demand.demand_code}`}
              onClick={() => handleAction(action)}
            >
              {mutation.isPending && mutation.variables?.action === action ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {actionLabel(action, offer)}
            </Button>
          ))}
        </div>
      ) : null}

      <Dialog open={dialog.open} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-w-md rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold text-heading">
              {copy.title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {copy.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-md px-4 text-[13px]"
              onClick={closeDialog}
              disabled={mutation.isPending}
            >
              Quay lại
            </Button>
            <Button
              type="button"
              variant={dialog.action === "confirm" ? "default" : "destructive"}
              className="h-9 min-w-32 gap-1.5 rounded-md px-4 text-[13px] font-medium"
              disabled={mutation.isPending}
              // Thành công hay thất bại đều đóng hộp thoại; lỗi hiện qua toast.
              onClick={() =>
                mutation.mutate(
                  { offerId: offer.id, action: dialog.action },
                  { onSettled: closeDialog },
                )
              }
            >
              {mutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{copy.confirm}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}
