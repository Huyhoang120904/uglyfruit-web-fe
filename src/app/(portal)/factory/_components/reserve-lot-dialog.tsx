"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, PackageCheck } from "lucide-react";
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
import {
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

  useEffect(() => {
    if (lot) {
      reset({
        weight_kg: Math.min(200, Math.max(1, lot.available_weight_kg)),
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
      <DialogContent className="max-w-md rounded-lg border border-border bg-card">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-bold text-heading">
            Giữ chỗ khối lượng từ lô
          </DialogTitle>
          <DialogDescription>
            {lot ? (
              <>
                Lô <span className="font-mono font-bold text-heading">{lot.lot_code}</span>{" "}
                · còn khả dụng{" "}
                <span className="font-mono font-bold text-status-ok tabular-nums">
                  {formatKg(lot.available_weight_kg)}
                </span>{" "}
                (xử lý bằng <span className="font-mono text-xs">SELECT FOR UPDATE</span>).
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reserve-weight">Khối lượng cần giữ chỗ (kg)</Label>
            <Input
              id="reserve-weight"
              type="number"
              inputMode="decimal"
              step="1"
              min="1"
              className="min-h-11 font-mono tabular-nums"
              aria-invalid={Boolean(errors.weight_kg)}
              aria-describedby={errors.weight_kg ? "reserve-weight-err" : undefined}
              {...register("weight_kg", { valueAsNumber: true })}
            />
            {errors.weight_kg ? (
              <p
                id="reserve-weight-err"
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {errors.weight_kg.message}
              </p>
            ) : null}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={onClose}
              disabled={reserveMutation.isPending}
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              disabled={reserveMutation.isPending}
              className="min-h-11 min-w-36 gap-2 bg-primary font-bold text-primary-foreground hover:bg-primary-hover"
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
