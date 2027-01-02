"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FilePlus2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { describeApiError } from "@/lib/api-error";
import { useCurrentUser } from "@/app/(auth)/_queries";
import {
  draftCardFormSchema,
  type DraftCardFormValues,
} from "@/app/(portal)/qa/_schemas";
import {
  useCreateQADraftCard,
  useQAFactoryOptions,
} from "@/app/(portal)/qa/_queries";

/** Lựa chọn "không gắn xưởng" của admin; Select không nhận giá trị rỗng. */
const NO_FACTORY = "none";

export function CreateDraftCardForm({
  lotId,
  cratesTotal,
  defaultFactoryId,
  onCreated,
}: {
  lotId: string;
  cratesTotal: number;
  /** Xưởng của đề nghị đang chờ kiểm, khi mở phiếu từ danh sách đó. */
  defaultFactoryId?: string | null;
  onCreated?: () => void;
}) {
  const draftMutation = useCreateQADraftCard();
  const minCrates = Math.max(3, Math.ceil(0.1 * cratesTotal));

  const { data: user } = useCurrentUser();
  const isAdmin = user?.role === "admin";
  const factoriesQuery = useQAFactoryOptions();
  const factories = factoriesQuery.data ?? [];
  const [chosenFactory, setChosenFactory] = useState(defaultFactoryId ?? "");
  const [factoryError, setFactoryError] = useState(false);
  // KCS một xưởng không phải chọn; admin thì phải chọn chủ động.
  const factoryId =
    chosenFactory ||
    (!isAdmin && factories.length === 1 ? (factories[0]?.id ?? "") : "");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DraftCardFormValues>({
    resolver: zodResolver(draftCardFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      color_stage: "",
      brix_device_id: "",
      firmness_device_id: "",
      notes: "",
    },
  });

  async function onSubmit(values: DraftCardFormValues) {
    if (!isAdmin && factories.length > 1 && !factoryId) {
      setFactoryError(true);
      return;
    }
    const lowPower =
      values.fruits_inspected < 48 || values.crates_sampled < minCrates;

    try {
      await draftMutation.mutateAsync({
        lotId,
        payload: {
          factory_id:
            factoryId && factoryId !== NO_FACTORY ? factoryId : undefined,
          crates_sampled: values.crates_sampled,
          fruits_inspected: values.fruits_inspected,
          visual_assessment: {
            source_type: "qa",
            defect_rate_pct: values.defect_rate_pct,
            color_stage: values.color_stage,
            notes: values.notes || null,
          },
          physical_measurements: [
            {
              metric: "Độ ngọt (°Brix)",
              value: values.brix,
              unit: "°Brix",
              source_type: "instrument",
              device_id: values.brix_device_id?.trim() || null,
              sample_count: values.fruits_inspected,
            },
            {
              metric: "Độ cứng thịt quả",
              value: values.firmness,
              unit: "kg/cm²",
              source_type: "instrument",
              device_id: values.firmness_device_id?.trim() || null,
              sample_count: Math.min(20, values.fruits_inspected),
            },
          ],
          factory_spec_evaluation: [
            {
              line: "Puree",
              status: lowPower
                ? "awaiting_measurement"
                : values.brix >= 12.5
                  ? "eligible"
                  : "ineligible",
              reason: lowPower
                ? "Thiếu mẫu kiểm định Wilson n ≥ 48."
                : values.brix >= 12.5
                  ? "Đạt chuẩn độ ngọt Puree ≥ 12.5 °Brix."
                  : "Dưới Brix chuẩn Puree.",
            },
            {
              line: "Nước ép",
              status: lowPower
                ? "awaiting_measurement"
                : values.brix >= 12.0
                  ? "eligible"
                  : "ineligible",
              reason: lowPower
                ? "Thiếu mẫu kiểm định."
                : values.brix >= 12.0
                  ? "Đạt chuẩn dây chuyền Nước ép."
                  : "Dưới Brix chuẩn Nước ép.",
            },
            {
              line: "Sấy dẻo",
              status: lowPower
                ? "ineligible"
                : values.brix >= 13.5 && values.firmness >= 5.0
                  ? "eligible"
                  : "ineligible",
              reason: lowPower
                ? "Thiếu mẫu kiểm định."
                : values.brix >= 13.5 && values.firmness >= 5.0
                  ? "Đạt chuẩn độ ngọt & độ cứng Sấy dẻo."
                  : "Chưa đạt độ ngọt hoặc độ cứng sấy dẻo.",
            },
          ],
        },
      });
      onCreated?.();
    } catch {
      // Lỗi đã hiển thị qua toast
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-3 rounded-lg border border-border bg-surface-subtle p-3.5"
    >
      <p className="font-heading text-[13px] font-semibold text-heading">
        Lập phiếu kiểm định mới
      </p>

      {factoriesQuery.isError ? (
        <p role="alert" className="text-[11px] font-medium text-destructive">
          Không tải được danh sách xưởng: {describeApiError(factoriesQuery.error)}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => void factoriesQuery.refetch()}
          >
            Thử lại
          </button>
        </p>
      ) : factories.length > 0 ? (
        <div className="space-y-1">
          <Label htmlFor="draft-factory" className="text-xs">
            Phiếu của xưởng
          </Label>
          <Select
            value={factoryId}
            onValueChange={(value) => {
              setChosenFactory(value);
              setFactoryError(false);
            }}
          >
            <SelectTrigger
              id="draft-factory"
              className="h-8.5 w-full rounded-md bg-card text-[13px]"
              aria-invalid={factoryError}
              aria-describedby={factoryError ? "draft-factory-err" : undefined}
            >
              <SelectValue placeholder="Chọn xưởng" />
            </SelectTrigger>
            <SelectContent>
              {isAdmin ? (
                <SelectItem value={NO_FACTORY}>
                  Không gắn xưởng (không tính cho chào lô)
                </SelectItem>
              ) : null}
              {factories.map((factory) => (
                <SelectItem key={factory.id} value={factory.id}>
                  {factory.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {factoryError ? (
            <p
              id="draft-factory-err"
              role="alert"
              className="text-[11px] font-medium text-destructive"
            >
              Chọn xưởng cho phiếu.
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="draft-crates" className="text-xs">
            Số sọt lấy mẫu (gợi ý ≥ {minCrates})
          </Label>
          <Input
            id="draft-crates"
            type="number"
            placeholder={`≥ ${minCrates}`}
            className="h-8.5 rounded-md bg-card text-[13px] tabular-nums"
            aria-invalid={Boolean(errors.crates_sampled)}
            aria-describedby={
              errors.crates_sampled ? "draft-crates-err" : undefined
            }
            {...register("crates_sampled", { valueAsNumber: true })}
          />
          {errors.crates_sampled ? (
            <p
              id="draft-crates-err"
              role="alert"
              className="text-[11px] font-medium text-destructive"
            >
              {errors.crates_sampled.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="draft-fruits" className="text-xs">
            Số quả kiểm (chuẩn ≥ 48)
          </Label>
          <Input
            id="draft-fruits"
            type="number"
            placeholder="≥ 48"
            className="h-8.5 rounded-md bg-card text-[13px] tabular-nums"
            aria-invalid={Boolean(errors.fruits_inspected)}
            aria-describedby={
              errors.fruits_inspected ? "draft-fruits-err" : undefined
            }
            {...register("fruits_inspected", { valueAsNumber: true })}
          />
          {errors.fruits_inspected ? (
            <p
              id="draft-fruits-err"
              role="alert"
              className="text-[11px] font-medium text-destructive"
            >
              {errors.fruits_inspected.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="draft-brix" className="text-xs">
            Độ ngọt (°Brix)
          </Label>
          <Input
            id="draft-brix"
            type="number"
            step="0.1"
            placeholder="VD: 13.5"
            className="h-8.5 rounded-md bg-card text-[13px] tabular-nums"
            aria-invalid={Boolean(errors.brix)}
            aria-describedby={errors.brix ? "draft-brix-err" : undefined}
            {...register("brix", { valueAsNumber: true })}
          />
          {errors.brix ? (
            <p
              id="draft-brix-err"
              role="alert"
              className="text-[11px] font-medium text-destructive"
            >
              {errors.brix.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="draft-firmness" className="text-xs">
            Độ cứng (kg/cm²)
          </Label>
          <Input
            id="draft-firmness"
            type="number"
            step="0.1"
            placeholder="VD: 4.5"
            className="h-8.5 rounded-md bg-card text-[13px] tabular-nums"
            aria-invalid={Boolean(errors.firmness)}
            aria-describedby={
              errors.firmness ? "draft-firmness-err" : undefined
            }
            {...register("firmness", { valueAsNumber: true })}
          />
          {errors.firmness ? (
            <p
              id="draft-firmness-err"
              role="alert"
              className="text-[11px] font-medium text-destructive"
            >
              {errors.firmness.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="draft-defect" className="text-xs">
            Tỷ lệ lỗi vỏ (%)
          </Label>
          <Input
            id="draft-defect"
            type="number"
            step="0.1"
            placeholder="VD: 12"
            className="h-8.5 rounded-md bg-card text-[13px] tabular-nums"
            aria-invalid={Boolean(errors.defect_rate_pct)}
            aria-describedby={
              errors.defect_rate_pct ? "draft-defect-err" : undefined
            }
            {...register("defect_rate_pct", { valueAsNumber: true })}
          />
          {errors.defect_rate_pct ? (
            <p
              id="draft-defect-err"
              role="alert"
              className="text-[11px] font-medium text-destructive"
            >
              {errors.defect_rate_pct.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="draft-color" className="text-xs">
            Màu sắc cảm quan
          </Label>
          <Input
            id="draft-color"
            placeholder="VD: Vàng xanh đều"
            className="h-8.5 rounded-md bg-card text-[13px]"
            aria-invalid={Boolean(errors.color_stage)}
            aria-describedby={
              errors.color_stage ? "draft-color-err" : undefined
            }
            {...register("color_stage")}
          />
          {errors.color_stage ? (
            <p
              id="draft-color-err"
              role="alert"
              className="text-[11px] font-medium text-destructive"
            >
              {errors.color_stage.message}
            </p>
          ) : null}
        </div>
        <div className="space-y-1">
          <Label htmlFor="draft-brix-device" className="text-xs">
            Mã khúc xạ kế (tùy chọn)
          </Label>
          <Input
            id="draft-brix-device"
            placeholder="Nhập mã thiết bị thực tế"
            className="h-8.5 rounded-md bg-card font-mono text-xs"
            {...register("brix_device_id")}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="draft-firmness-device" className="text-xs">
            Mã máy đo độ cứng (tùy chọn)
          </Label>
          <Input
            id="draft-firmness-device"
            placeholder="Nhập mã thiết bị thực tế"
            className="h-8.5 rounded-md bg-card font-mono text-xs"
            {...register("firmness_device_id")}
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="draft-notes" className="text-xs">
          Ghi chú QA
        </Label>
        <Input
          id="draft-notes"
          placeholder="Nhận định bổ sung khi lấy mẫu…"
          className="h-8.5 rounded-md bg-card text-[13px]"
          aria-invalid={Boolean(errors.notes)}
          aria-describedby={errors.notes ? "draft-notes-err" : undefined}
          {...register("notes")}
        />
        {errors.notes ? (
          <p
            id="draft-notes-err"
            role="alert"
            className="text-[11px] font-medium text-destructive"
          >
            {errors.notes.message}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={draftMutation.isPending || factoriesQuery.isLoading}
        className="h-9 w-full gap-1.5 rounded-md bg-primary text-xs font-medium text-primary-foreground hover:bg-primary-hover"
      >
        {draftMutation.isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Đang tạo phiếu nháp…</span>
          </>
        ) : (
          <>
            <FilePlus2 className="size-4" aria-hidden="true" />
            <span>Tạo phiếu nháp mới</span>
          </>
        )}
      </Button>
    </form>
  );
}
