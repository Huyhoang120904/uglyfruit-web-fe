"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Loader2, Plus, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/animate-ui/components/radix/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VnAddressFields } from "@/components/location/vn-address-fields";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createLotFormSchema,
  CULTIVAR_LABELS,
  type CreateLotFormValues,
  type Cultivar,
} from "@/app/(portal)/grower/_schemas";
import { useCreateGrowerLot } from "@/app/(portal)/grower/_queries";

function todayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function GrowerCreateLotDialog({
  disabled = false,
  defaultFarmName = "",
  defaultProvince = "",
}: {
  disabled?: boolean;
  defaultFarmName?: string;
  defaultProvince?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draftId, setDraftId] = useState("");
  const [provinceCode, setProvinceCode] = useState<string | null>(null);
  const createMutation = useCreateGrowerLot();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateLotFormValues>({
    resolver: zodResolver(createLotFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      cultivar: "xoai_keo",
      farm_name: defaultFarmName,
      province: defaultProvince,
      harvest_date: "",
      notes: "",
    },
  });

  const provinceValue = useWatch({ control, name: "province" }) ?? "";

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setDraftId(crypto.randomUUID());
      setProvinceCode(null);
      reset({
        cultivar: "xoai_keo",
        farm_name: defaultFarmName,
        province: defaultProvince,
        harvest_date: todayIsoDate(),
        declared_weight_kg: undefined as unknown as number,
        crates_total: undefined as unknown as number,
        notes: "",
      });
    }
  }

  async function onSubmit(values: CreateLotFormValues) {
    const activeDraftId = draftId || crypto.randomUUID();
    try {
      await createMutation.mutateAsync({
        ...values,
        province_code: provinceCode || undefined,
        draft_id: activeDraftId,
      });
      reset({
        cultivar: "xoai_keo",
        farm_name: defaultFarmName,
        province: defaultProvince,
        harvest_date: todayIsoDate(),
        declared_weight_kg: undefined as unknown as number,
        crates_total: undefined as unknown as number,
        notes: "",
      });
      setDraftId(crypto.randomUUID());
      setOpen(false);
    } catch {
      // Lỗi đã hiển thị qua toast
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          disabled={disabled}
          className="h-8.5 gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Khai báo lô mới</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg rounded-xl border border-border bg-card p-5 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-heading">
            Khai báo lô xoài thu hoạch
          </DialogTitle>
          <DialogDescription className="text-xs">
            Nhập thông tin giống xoài, ngày thu hoạch và khối lượng để gửi yêu
            cầu kiểm định chất lượng.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="grower-cultivar" className="text-xs">Giống xoài</Label>
              <Controller
                control={control}
                name="cultivar"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value as Cultivar)}
                  >
                    <SelectTrigger id="grower-cultivar" className="h-9 w-full rounded-md text-[13px]">
                      <SelectValue placeholder="Chọn giống" />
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
            </div>

            <div className="space-y-1">
              <Label htmlFor="grower-date" className="text-xs">Ngày thu hoạch</Label>
              <Input
                id="grower-date"
                type="date"
                className="h-9 rounded-md text-[13px] tabular-nums"
                aria-invalid={Boolean(errors.harvest_date)}
                aria-describedby={
                  errors.harvest_date ? "grower-date-err" : undefined
                }
                {...register("harvest_date")}
              />
              {errors.harvest_date ? (
                <p id="grower-date-err" role="alert" className="text-xs text-destructive">
                  {errors.harvest_date.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="grower-farm" className="text-xs">Nhà vườn / HTX / Điểm gom</Label>
              <Input
                id="grower-farm"
                placeholder="Nhập tên nhà vườn hoặc HTX"
                className="h-9 rounded-md text-[13px]"
                aria-invalid={Boolean(errors.farm_name)}
                aria-describedby={
                  errors.farm_name ? "grower-farm-err" : undefined
                }
                {...register("farm_name")}
              />
              {errors.farm_name ? (
                <p id="grower-farm-err" role="alert" className="text-xs text-destructive">
                  {errors.farm_name.message}
                </p>
              ) : null}
            </div>

            <VnAddressFields
              provinceId="grower-province"
              provinceLabel="Tỉnh / vùng trồng"
              provinceValue={provinceValue}
              showWard={false}
              provinceError={errors.province?.message}
              onProvinceChange={(name, code) => {
                setProvinceCode(code);
                setValue("province", name, {
                  shouldValidate: true,
                  shouldDirty: true,
                });
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="grower-weight" className="text-xs">Khối lượng khai báo (kg)</Label>
              <Input
                id="grower-weight"
                type="number"
                inputMode="decimal"
                placeholder="Nhập số kg thực tế"
                className="h-9 rounded-md text-[13px] tabular-nums"
                aria-invalid={Boolean(errors.declared_weight_kg)}
                aria-describedby={
                  errors.declared_weight_kg ? "grower-weight-err" : undefined
                }
                {...register("declared_weight_kg", { valueAsNumber: true })}
              />
              {errors.declared_weight_kg ? (
                <p id="grower-weight-err" role="alert" className="text-xs text-destructive">
                  {errors.declared_weight_kg.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label htmlFor="grower-crates" className="text-xs">Tổng số sọt nhựa</Label>
              <Input
                id="grower-crates"
                type="number"
                inputMode="numeric"
                placeholder="Nhập số sọt thực tế"
                className="h-9 rounded-md text-[13px] tabular-nums"
                aria-invalid={Boolean(errors.crates_total)}
                aria-describedby={
                  errors.crates_total ? "grower-crates-err" : undefined
                }
                {...register("crates_total", { valueAsNumber: true })}
              />
              {errors.crates_total ? (
                <p id="grower-crates-err" role="alert" className="text-xs text-destructive">
                  {errors.crates_total.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="grower-notes" className="text-xs">Ghi chú hiện trường (tuỳ chọn)</Label>
            <textarea
              id="grower-notes"
              rows={2}
              placeholder="Thời điểm hái, tình trạng vỏ, lưu ý vận chuyển…"
              className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              {...register("notes")}
            />
          </div>

          <div className="flex items-center gap-2 rounded-md border border-border-subtle bg-surface-subtle/75 px-3 py-2 text-[11.5px] text-muted-foreground">
            <ShieldCheck
              className="size-3.5 shrink-0 text-status-ok"
              aria-hidden="true"
            />
            <span className="truncate">
              Chống tạo trùng lặp (idempotent) ·{" "}
              <span
                title={draftId || undefined}
                className="font-mono text-[11px] text-heading"
              >
                draft_id:{" "}
                {draftId ? `${draftId.slice(0, 8)}…${draftId.slice(-4)}` : "—"}
              </span>
            </span>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-md px-4 text-[13px]"
              onClick={() => setOpen(false)}
              disabled={createMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              className="h-9 min-w-32 gap-1.5 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Đang gửi…</span>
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
