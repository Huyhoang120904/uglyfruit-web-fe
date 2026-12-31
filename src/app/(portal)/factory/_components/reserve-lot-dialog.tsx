"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { AlertCircle, CheckCircle2, Loader2, PackageCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  CULTIVAR_LABELS,
  reserveLotFormSchema,
  type LotRead,
  type ReserveLotFormValues,
} from "@/app/(portal)/factory/_schemas";
import { useReserveLotWeight } from "@/app/(portal)/factory/_queries";

export function ReserveLotDialog({
  lot,
  onClose,
}: {
  lot: LotRead | null;
  onClose: () => void;
}) {
  const reserveMutation = useReserveLotWeight();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ReserveLotFormValues>({
    resolver: zodResolver(reserveLotFormSchema),
    mode: "onBlur",
    defaultValues: {
      weight_kg: 100,
    },
  });

  const watchedWeight = useWatch({ control, name: "weight_kg" });
  const numericWeight =
    typeof watchedWeight === "number" && Number.isFinite(watchedWeight)
      ? watchedWeight
      : 0;
  const availableWeight = lot?.available_weight_kg ?? 0;
  const isWeightValid = numericWeight > 0 && numericWeight <= availableWeight;
  const exceedsAvailable = numericWeight > availableWeight;
  const remainingWeight = isWeightValid
    ? availableWeight - numericWeight
    : null;

  useEffect(() => {
    if (lot) {
      reset({
        weight_kg: lot.available_weight_kg,
      });
    }
  }, [lot, reset]);

  async function onSubmit(values: ReserveLotFormValues) {
    if (!lot) return;
    if (values.weight_kg > lot.available_weight_kg) {
      setError("weight_kg", {
        message: `Chỉ còn khả dụng ${formatKg(lot.available_weight_kg)}.`,
      });
      return;
    }

    try {
      await reserveMutation.mutateAsync({
        lotId: lot.id,
        weightKg: values.weight_kg,
      });
      onClose();
    } catch {
      // Lỗi đã hiển thị qua toast
    }
  }

  return (
    <Dialog open={Boolean(lot)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-xl border border-border bg-card p-5">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-heading">
            Giữ chỗ khối lượng từ lô
          </DialogTitle>
          <DialogDescription className="text-xs">
            {lot ? (
              <>
                Lô <span className="font-mono font-semibold text-heading">{lot.lot_code}</span>{" "}
                · còn khả dụng{" "}
                <span className="font-semibold text-status-ok tabular-nums">
                  {formatKg(lot.available_weight_kg)}
                </span>
                .
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="reserve-weight" className="text-xs">Khối lượng cần giữ chỗ (kg)</Label>
            <Input
              id="reserve-weight"
              type="number"
              inputMode="decimal"
              step="1"
              min="1"
              className="h-9 rounded-md text-[13px] tabular-nums"
              aria-invalid={Boolean(errors.weight_kg) || (Boolean(lot) && !isWeightValid)}
              aria-describedby={lot ? "reserve-weight-feedback" : undefined}
              {...register("weight_kg", { valueAsNumber: true })}
            />
            {lot ? (
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  Tối đa ≤ {formatKg(availableWeight)}
                </p>
                {errors.weight_kg ? (
                  <p
                    id="reserve-weight-feedback"
                    role="alert"
                    className="flex items-center gap-1.5 text-xs font-medium text-status-err"
                  >
                    <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.weight_kg.message}</span>
                  </p>
                ) : isWeightValid ? (
                  <p
                    id="reserve-weight-feedback"
                    role="status"
                    className="flex items-center gap-1.5 text-xs font-medium text-status-ok"
                  >
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">
                      Hợp lệ ({formatKg(numericWeight)} ≤ {formatKg(availableWeight)})
                    </span>
                  </p>
                ) : (
                  <p
                    id="reserve-weight-feedback"
                    role="status"
                    className="flex items-center gap-1.5 text-xs font-medium text-status-err"
                  >
                    <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">
                      {exceedsAvailable
                        ? `Vượt quá khả dụng (${formatKg(availableWeight)}).`
                        : "Khối lượng giữ chỗ phải lớn hơn 0 kg."}
                    </span>
                  </p>
                )}
              </div>
            ) : null}
          </div>

          {lot ? (
            <dl
              aria-label="Xem trước giữ chỗ"
              className="space-y-1.5 rounded-md border border-border-subtle bg-surface-subtle/60 px-3 py-2.5 text-xs"
            >
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Nguồn gốc · giống</dt>
                <dd className="min-w-0 text-right font-medium text-heading">
                  {lot.farm_name} · {CULTIVAR_LABELS[lot.cultivar]}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Khả dụng hiện tại</dt>
                <dd className="font-medium text-heading tabular-nums">
                  {formatKg(lot.available_weight_kg)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Giữ chỗ lần này</dt>
                <dd
                  className={cn(
                    "font-medium tabular-nums",
                    exceedsAvailable ? "text-status-err" : "text-status-warn",
                  )}
                >
                  {numericWeight > 0 ? `−${formatKg(numericWeight)}` : "—"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-border pt-1.5">
                <dt className="shrink-0 font-semibold text-heading">
                  Còn lại sau giữ chỗ
                </dt>
                <dd
                  className={cn(
                    "font-semibold tabular-nums",
                    remainingWeight === null
                      ? "text-status-err"
                      : "text-status-ok",
                  )}
                >
                  {remainingWeight !== null ? formatKg(remainingWeight) : "—"}
                </dd>
              </div>
            </dl>
          ) : null}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-md px-4 text-[13px]"
              onClick={onClose}
              disabled={reserveMutation.isPending}
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              disabled={reserveMutation.isPending}
              className="h-9 min-w-32 gap-1.5 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
            >
              {reserveMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Đang giữ chỗ…</span>
                </>
              ) : (
                <>
                  <PackageCheck className="size-4" aria-hidden="true" />
                  <span>Xác nhận giữ chỗ</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
