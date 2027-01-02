"use client";

import { useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Loader2, ShieldCheck } from "lucide-react";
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
  lotFormSchema,
  CULTIVAR_LABELS,
  RIPENESS_LABELS,
  type CreateLotFormValues,
  type Cultivar,
  type LotRead,
  type Ripeness,
  type UpdateLotPayload,
} from "@/app/(portal)/grower/_schemas";
import {
  useCreateGrowerLot,
  useUpdateGrowerLot,
} from "@/app/(portal)/grower/_queries";
import { formatTimeVn, todayVn, vnIso } from "@/lib/vn-time";

function cutInstant(values: CreateLotFormValues): string | null {
  return values.cut_time && values.harvest_date <= todayVn()
    ? vnIso(values.harvest_date, values.cut_time)
    : null;
}

/** Chỉ các trường đã đổi, vì sửa bất kỳ trường nào ngoài ghi chú đều phải duyệt lại. */
function toLotChanges(
  lot: LotRead,
  values: CreateLotFormValues,
  provinceCode: string | null,
): UpdateLotPayload {
  const changes: UpdateLotPayload = {};
  if (values.cultivar !== lot.cultivar) changes.cultivar = values.cultivar;
  if (values.farm_name !== lot.farm_name) changes.farm_name = values.farm_name;
  if (values.province !== lot.province) {
    changes.province = values.province;
    if (provinceCode) changes.province_code = provinceCode;
  }
  if (values.harvest_date !== lot.harvest_date) {
    changes.harvest_date = values.harvest_date;
  }
  if (values.ripeness && values.ripeness !== lot.ripeness) {
    changes.ripeness = values.ripeness;
  }
  if (values.declared_weight_kg !== lot.declared_weight_kg) {
    changes.declared_weight_kg = values.declared_weight_kg;
  }
  if (values.crates_total !== lot.crates_total) {
    changes.crates_total = values.crates_total;
  }
  if ((values.notes || null) !== (lot.notes || null)) {
    changes.notes = values.notes || null;
  }

  // So theo phút, vì ô nhập không giữ giây.
  const cutAt = cutInstant(values);
  const before = lot.harvested_at
    ? vnIso(lot.harvest_date, formatTimeVn(lot.harvested_at))
    : null;
  if (cutAt !== before) changes.harvested_at = cutAt;
  return changes;
}

export function GrowerLotFormDialog({
  lot,
  trigger,
  defaultFarmName = "",
  defaultProvince = "",
}: {
  /** Có lô là sửa lô đó, không có là khai báo lô mới. */
  lot?: LotRead;
  trigger: ReactNode;
  defaultFarmName?: string;
  defaultProvince?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draftId, setDraftId] = useState("");
  const [provinceCode, setProvinceCode] = useState<string | null>(null);
  const createMutation = useCreateGrowerLot();
  const updateMutation = useUpdateGrowerLot();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateLotFormValues>({
    resolver: zodResolver(lotFormSchema(lot)),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      cultivar: "xoai_keo",
      farm_name: defaultFarmName,
      province: defaultProvince,
      harvest_date: "",
      cut_time: "",
      notes: "",
    },
  });

  const provinceValue = useWatch({ control, name: "province" }) ?? "";
  const harvestDate = useWatch({ control, name: "harvest_date" });
  const isFutureHarvest = open && harvestDate > todayVn();
  const cutTimeError = isFutureHarvest ? undefined : errors.cut_time?.message;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setDraftId(crypto.randomUUID());
      setProvinceCode(null);
      reset({
        cultivar: lot?.cultivar ?? "xoai_keo",
        farm_name: lot?.farm_name ?? defaultFarmName,
        province: lot?.province ?? defaultProvince,
        harvest_date: lot?.harvest_date ?? todayVn(),
        cut_time: lot?.harvested_at ? formatTimeVn(lot.harvested_at) : "",
        ripeness: (lot?.ripeness ?? undefined) as Ripeness,
        declared_weight_kg: lot?.declared_weight_kg as number,
        crates_total: lot?.crates_total as number,
        notes: lot?.notes ?? "",
      });
    }
  }

  async function onSubmit(values: CreateLotFormValues) {
    try {
      if (lot) {
        const payload = toLotChanges(lot, values, provinceCode);
        if (Object.keys(payload).length > 0) {
          await updateMutation.mutateAsync({ lotId: lot.id, payload });
        }
      } else {
        await createMutation.mutateAsync({
          cultivar: values.cultivar,
          farm_name: values.farm_name,
          province: values.province,
          harvest_date: values.harvest_date,
          ripeness: values.ripeness,
          declared_weight_kg: values.declared_weight_kg,
          crates_total: values.crates_total,
          notes: values.notes,
          harvested_at: cutInstant(values) ?? undefined,
          province_code: provinceCode || undefined,
          draft_id: draftId,
        });
      }
      setOpen(false);
    } catch {
      // Lỗi đã hiển thị qua toast
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-5 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-heading">
            {lot ? `Sửa lô ${lot.lot_code}` : "Khai báo lô xoài thu hoạch"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {lot
              ? "Sửa thông tin nào ngoài ghi chú thì phiếu kiểm định hiện có hết hiệu lực, KCS phải duyệt lại và các lời mời, lời chào đang chờ tự huỷ. Mã lô giữ nguyên."
              : "Nhập thông tin giống xoài, ngày thu hoạch và khối lượng để gửi yêu cầu kiểm định chất lượng."}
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
              <Label htmlFor="grower-ripeness" className="text-xs">Độ chín</Label>
              <Controller
                control={control}
                name="ripeness"
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(value) => field.onChange(value as Ripeness)}
                  >
                    <SelectTrigger
                      id="grower-ripeness"
                      className="h-9 w-full rounded-md text-[13px]"
                      aria-invalid={Boolean(errors.ripeness)}
                      aria-describedby={
                        errors.ripeness ? "grower-ripeness-err" : undefined
                      }
                    >
                      <SelectValue placeholder="Chọn độ chín" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="soft_ripe">
                        {RIPENESS_LABELS.soft_ripe}
                      </SelectItem>
                      <SelectItem value="firm">{RIPENESS_LABELS.firm}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.ripeness ? (
                <p id="grower-ripeness-err" role="alert" className="text-xs text-destructive">
                  {errors.ripeness.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label htmlFor="grower-cut-time" className="text-xs">Giờ cắt (giờ Việt Nam)</Label>
              <Input
                id="grower-cut-time"
                type="time"
                disabled={isFutureHarvest}
                className="h-9 rounded-md text-[13px] tabular-nums"
                aria-invalid={Boolean(cutTimeError)}
                aria-describedby={
                  cutTimeError
                    ? "grower-cut-time-err"
                    : isFutureHarvest
                      ? "grower-cut-time-hint"
                      : undefined
                }
                {...register("cut_time")}
              />
              {cutTimeError ? (
                <p id="grower-cut-time-err" role="alert" className="text-xs text-destructive">
                  {cutTimeError}
                </p>
              ) : isFutureHarvest ? (
                <p id="grower-cut-time-hint" className="text-xs text-muted-foreground">
                  Chưa tới ngày cắt nên chưa nhập giờ.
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

          {lot ? null : (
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
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-md px-4 text-[13px]"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              className="h-9 min-w-32 gap-1.5 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Đang gửi…</span>
                </>
              ) : (
                <span>{lot ? "Lưu thay đổi" : "Lưu lô đầu vào"}</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
