"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateLot } from "@/features/lots/hooks";
import {
  createLotFormSchema,
  CULTIVAR_LABELS,
  type CreateLotFormValues,
  type Cultivar,
} from "@/features/lots/types";

function todayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function CreateLotDialog({ triggerLabel = "Tạo lô mới" }: { triggerLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());
  const createLotMutation = useCreateLot();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateLotFormValues>({
    resolver: zodResolver(createLotFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      cultivar: "xoai_keo",
      farm_name: "",
      province: "Đồng Nai",
      harvest_date: todayIsoDate(),
      declared_weight_kg: 500,
      crates_total: 25,
      notes: "",
    },
  });

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setDraftId(crypto.randomUUID());
    }
  }

  async function onSubmit(values: CreateLotFormValues) {
    try {
      await createLotMutation.mutateAsync({
        ...values,
        draft_id: draftId,
      });
      reset({
        cultivar: "xoai_keo",
        farm_name: "",
        province: "Đồng Nai",
        harvest_date: todayIsoDate(),
        declared_weight_kg: 500,
        crates_total: 25,
        notes: "",
      });
      setDraftId(crypto.randomUUID());
      setOpen(false);
    } catch {
      // Lỗi đã được hiển thị qua toast của useCreateLot
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="min-h-11 gap-2 px-4 font-semibold">
          <Plus className="size-4" aria-hidden="true" />
          <span>{triggerLabel}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">
            Khai báo lô xoài đầu vào
          </DialogTitle>
          <DialogDescription>
            Khóa chống tạo trùng tự động (idempotent{" "}
            <span className="font-mono text-xs">draft_id</span>) giúp an toàn
            khi mạng yếu hoặc gửi lại.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lot-cultivar">Giống xoài</Label>
              <Controller
                control={control}
                name="cultivar"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value as Cultivar)}
                  >
                    <SelectTrigger
                      id="lot-cultivar"
                      className="min-h-11 w-full"
                      aria-invalid={Boolean(errors.cultivar)}
                      aria-describedby={
                        errors.cultivar ? "lot-cultivar-error" : undefined
                      }
                    >
                      <SelectValue placeholder="Chọn giống xoài" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="xoai_keo">
                        {CULTIVAR_LABELS.xoai_keo}
                      </SelectItem>
                      <SelectItem value="xoai_dai_loan">
                        {CULTIVAR_LABELS.xoai_dai_loan}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.cultivar ? (
                <p
                  id="lot-cultivar-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.cultivar.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lot-harvest-date">Ngày thu hoạch</Label>
              <Input
                id="lot-harvest-date"
                type="date"
                className="min-h-11 tabular-nums"
                aria-invalid={Boolean(errors.harvest_date)}
                aria-describedby={
                  errors.harvest_date ? "lot-harvest-date-error" : undefined
                }
                {...register("harvest_date")}
              />
              {errors.harvest_date ? (
                <p
                  id="lot-harvest-date-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.harvest_date.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lot-farm-name">Nhà vườn / Hợp tác xã</Label>
              <Input
                id="lot-farm-name"
                placeholder="Ví dụ: HTX Xoài Suối Lớn"
                className="min-h-11"
                aria-invalid={Boolean(errors.farm_name)}
                aria-describedby={
                  errors.farm_name ? "lot-farm-name-error" : undefined
                }
                {...register("farm_name")}
              />
              {errors.farm_name ? (
                <p
                  id="lot-farm-name-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.farm_name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lot-province">Tỉnh / vùng trồng</Label>
              <Input
                id="lot-province"
                placeholder="Ví dụ: Đồng Nai, Tiền Giang"
                className="min-h-11"
                aria-invalid={Boolean(errors.province)}
                aria-describedby={
                  errors.province ? "lot-province-error" : undefined
                }
                {...register("province")}
              />
              {errors.province ? (
                <p
                  id="lot-province-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.province.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lot-weight">Khối lượng khai báo (kg)</Label>
              <Input
                id="lot-weight"
                type="number"
                inputMode="decimal"
                step="1"
                min="1"
                className="min-h-11 font-mono tabular-nums"
                aria-invalid={Boolean(errors.declared_weight_kg)}
                aria-describedby={
                  errors.declared_weight_kg ? "lot-weight-error" : undefined
                }
                {...register("declared_weight_kg", { valueAsNumber: true })}
              />
              {errors.declared_weight_kg ? (
                <p
                  id="lot-weight-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.declared_weight_kg.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lot-crates">Tổng số sọt</Label>
              <Input
                id="lot-crates"
                type="number"
                inputMode="numeric"
                step="1"
                min="1"
                className="min-h-11 font-mono tabular-nums"
                aria-invalid={Boolean(errors.crates_total)}
                aria-describedby={
                  errors.crates_total ? "lot-crates-error" : undefined
                }
                {...register("crates_total", { valueAsNumber: true })}
              />
              {errors.crates_total ? (
                <p
                  id="lot-crates-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.crates_total.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lot-notes">Ghi chú hiện trường (tuỳ chọn)</Label>
            <textarea
              id="lot-notes"
              rows={3}
              placeholder="Tình trạng vỏ, độ chín cảm quan, lưu ý vận chuyển…"
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-invalid={Boolean(errors.notes)}
              aria-describedby={errors.notes ? "lot-notes-error" : undefined}
              {...register("notes")}
            />
            {errors.notes ? (
              <p
                id="lot-notes-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.notes.message}
              </p>
            ) : null}
          </div>

          <p className="rounded-md bg-muted px-3 py-2 font-mono text-[11px] text-muted-foreground">
            draft_id: {draftId}
          </p>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setOpen(false)}
              disabled={createLotMutation.isPending}
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              className="min-h-11 min-w-32 gap-2"
              disabled={createLotMutation.isPending}
            >
              {createLotMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Đang lưu…</span>
                </>
              ) : (
                <span>Lưu lô đầu vào</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
