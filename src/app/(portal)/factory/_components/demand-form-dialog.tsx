"use client";

import { useEffect, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";
import { InlineAlert } from "@/components/inline-alert";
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
import { describeApiError, isStaleResourceError } from "@/lib/api-error";
import { ApiProblemError } from "@/lib/fetch-client";
import {
  CULTIVAR_LABELS,
  cultivarSchema,
  RIPENESS_LABELS,
  ripenessSchema,
} from "@/lib/lot-contract";
import { todayVn } from "@/lib/vn-time";
import {
  demandFormSchema,
  PROCESS_TYPE_LABELS,
  processTypeSchema,
  toCreateDemandPayload,
  toDemandFormValues,
  toRepostFormValues,
  toUpdateDemandPayload,
  type DemandFormValues,
  type DemandRead,
} from "@/app/(portal)/factory/_schemas";
import {
  useCreateDemand,
  useDemandFactoryOptions,
  useUpdateDemand,
} from "@/app/(portal)/factory/_queries";

/** Lỗi 409 mà người dùng sửa lại được ngay trong form, nên không đóng hộp thoại. */
const FIXABLE_CODES = ["DEMAND_HAS_CONFIRMED_LOTS", "QUANTITY_BELOW_CONFIRMED"];

const CONTROL_CLASS = "h-9 w-full rounded-md text-[13px]";

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function invalidProps(id: string, error?: string) {
  return {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-err` : undefined,
  };
}

export function DemandFormDialog({
  open,
  demand,
  repostFrom,
  onClose,
}: {
  open: boolean;
  /** `null` là đăng nhu cầu mới. */
  demand: DemandRead | null;
  /** Nhu cầu cũ dùng để điền sẵn khi đăng mới. */
  repostFrom: DemandRead | null;
  onClose: () => void;
}) {
  const createMutation = useCreateDemand();
  const updateMutation = useUpdateDemand();
  const factoriesQuery = useDemandFactoryOptions(open);
  const factories = factoriesQuery.data ?? [];
  // Chỉ một xưởng thì chọn sẵn, hiện tên thay vì bắt người dùng chọn.
  const onlyFactory = factories.length === 1 ? factories[0] : undefined;
  const isPending = createMutation.isPending || updateMutation.isPending;
  const submitError = demand ? updateMutation.error : createMutation.error;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DemandFormValues>({
    resolver: zodResolver(
      demandFormSchema({
        original: demand,
        requireFactory: !demand,
      }),
    ),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: toDemandFormValues(null),
  });

  const { reset: resetCreate } = createMutation;
  const { reset: resetUpdate } = updateMutation;
  useEffect(() => {
    if (!open) return;
    reset(
      repostFrom ? toRepostFormValues(repostFrom) : toDemandFormValues(demand),
    );
    resetCreate();
    resetUpdate();
  }, [open, demand, repostFrom, reset, resetCreate, resetUpdate]);

  const selectedFactoryId = useWatch({ control, name: "factory_id" });
  const onlyFactoryId = onlyFactory?.id;
  useEffect(() => {
    if (open && !demand && onlyFactoryId) setValue("factory_id", onlyFactoryId);
  }, [open, demand, repostFrom, onlyFactoryId, setValue]);

  // Không xác định được xưởng thì hiện đủ lựa chọn và để API kiểm tra.
  const factory = factories.find(
    (item) => item.id === (demand?.factory_id ?? selectedFactoryId),
  );
  const cultivarOptions = cultivarSchema.options.filter(
    (option) =>
      !factory ||
      option === demand?.cultivar ||
      factory.accepted_cultivars.includes(option),
  );
  const processOptions = processTypeSchema.options.filter(
    (option) =>
      !factory ||
      option === demand?.process_type ||
      factory.process_types.includes(option),
  );

  async function onSubmit(values: DemandFormValues) {
    try {
      if (demand) {
        const payload = toUpdateDemandPayload(demand, values);
        if (Object.keys(payload).length > 0) {
          await updateMutation.mutateAsync({ demandId: demand.id, payload });
        }
      } else {
        await createMutation.mutateAsync(toCreateDemandPayload(values));
      }
      onClose();
    } catch (error) {
      // Lỗi đã hiển thị qua toast; nhu cầu đã đóng thì không còn sửa được.
      const fixable =
        error instanceof ApiProblemError &&
        FIXABLE_CODES.includes(error.code ?? "");
      if (demand && isStaleResourceError(error) && !fixable) onClose();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-5 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-heading">
            {demand ? `Sửa nhu cầu ${demand.demand_code}` : "Đăng nhu cầu thu mua"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Nhà vườn sẽ thấy giá, ngày nhận và yêu cầu chất lượng đúng như xưởng
            nhập. Giờ tính theo giờ Việt Nam.
            {demand
              ? " Đổi giống, dây chuyền, giá, ngày nhận, độ chín hoặc ngưỡng chất lượng sẽ tự huỷ các đề nghị đang chờ; đã có lô chốt thì không đổi được."
              : ""}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
          {!demand ? (
            <Field
              id="demand-factory"
              label="Xưởng nhận"
              error={
                errors.factory_id?.message ??
                (factoriesQuery.isError
                  ? describeApiError(factoriesQuery.error)
                  : undefined)
              }
            >
              <Controller
                control={control}
                name="factory_id"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    disabled={Boolean(onlyFactory)}
                    onValueChange={(value) => {
                      field.onChange(value);
                      // Giống và dây chuyền phụ thuộc xưởng, chọn lại từ đầu.
                      setValue("cultivar", "" as DemandFormValues["cultivar"]);
                      setValue(
                        "process_type",
                        "" as DemandFormValues["process_type"],
                      );
                    }}
                  >
                    <SelectTrigger
                      {...invalidProps("demand-factory", errors.factory_id?.message)}
                      className={CONTROL_CLASS}
                    >
                      <SelectValue
                        placeholder={
                          factoriesQuery.isLoading ? "Đang tải…" : "Chọn xưởng"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {factories.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name} · {item.province}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          ) : null}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field
              id="demand-cultivar"
              label="Giống xoài"
              error={errors.cultivar?.message}
            >
              <Controller
                control={control}
                name="cultivar"
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger
                      {...invalidProps("demand-cultivar", errors.cultivar?.message)}
                      className={CONTROL_CLASS}
                    >
                      <SelectValue placeholder="Chọn giống" />
                    </SelectTrigger>
                    <SelectContent>
                      {cultivarOptions.map((option) => (
                        <SelectItem key={option} value={option}>
                          {CULTIVAR_LABELS[option]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field
              id="demand-process"
              label="Dây chuyền chế biến"
              error={errors.process_type?.message}
            >
              <Controller
                control={control}
                name="process_type"
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger
                      {...invalidProps("demand-process", errors.process_type?.message)}
                      className={CONTROL_CLASS}
                    >
                      <SelectValue placeholder="Chọn dây chuyền" />
                    </SelectTrigger>
                    <SelectContent>
                      {processOptions.map((option) => (
                        <SelectItem key={option} value={option}>
                          {PROCESS_TYPE_LABELS[option]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <Field
              id="demand-quantity"
              label="Khối lượng cần (kg)"
              error={errors.quantity_kg?.message}
            >
              <Input
                {...invalidProps("demand-quantity", errors.quantity_kg?.message)}
                type="number"
                inputMode="decimal"
                className={CONTROL_CLASS}
                {...register("quantity_kg")}
              />
            </Field>
            <Field
              id="demand-tolerance"
              label="Dung sai khối lượng (%)"
              error={errors.quantity_tolerance_pct?.message}
            >
              <Input
                {...invalidProps(
                  "demand-tolerance",
                  errors.quantity_tolerance_pct?.message,
                )}
                type="number"
                inputMode="decimal"
                className={CONTROL_CLASS}
                {...register("quantity_tolerance_pct")}
              />
            </Field>

            <Field
              id="demand-price"
              label="Giá mua cố định (đ/kg)"
              error={errors.price_vnd_kg?.message}
            >
              <Input
                {...invalidProps("demand-price", errors.price_vnd_kg?.message)}
                type="number"
                inputMode="numeric"
                className={CONTROL_CLASS}
                {...register("price_vnd_kg")}
              />
            </Field>
            <Field
              id="demand-date"
              label="Ngày nhận"
              error={errors.receiving_date?.message}
            >
              <Input
                {...invalidProps("demand-date", errors.receiving_date?.message)}
                type="date"
                min={open ? todayVn() : undefined}
                className={CONTROL_CLASS}
                {...register("receiving_date")}
              />
            </Field>

            <Field
              id="demand-window-start"
              label="Nhận từ giờ (tuỳ chọn)"
              error={errors.window_start?.message}
            >
              <Input
                {...invalidProps(
                  "demand-window-start",
                  errors.window_start?.message,
                )}
                type="time"
                className={CONTROL_CLASS}
                {...register("window_start")}
              />
            </Field>
            <Field
              id="demand-window-end"
              label="Đến giờ (tuỳ chọn)"
              error={errors.window_end?.message}
            >
              <Input
                {...invalidProps("demand-window-end", errors.window_end?.message)}
                type="time"
                className={CONTROL_CLASS}
                {...register("window_end")}
              />
            </Field>
          </div>

          <Field
            id="demand-respond-by"
            label="Hạn nhà vườn trả lời (tuỳ chọn)"
            error={errors.respond_by?.message}
          >
            <Input
              {...invalidProps("demand-respond-by", errors.respond_by?.message)}
              type="datetime-local"
              className={CONTROL_CLASS}
              {...register("respond_by")}
            />
          </Field>

          <fieldset
            className="space-y-1.5"
            aria-describedby={
              errors.accepted_ripeness ? "demand-ripeness-err" : undefined
            }
          >
            <legend className="text-xs font-medium">Độ chín chấp nhận</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
              {ripenessSchema.options.map((option) => (
                <label
                  key={option}
                  className="flex min-h-8 items-center gap-2 text-[13px]"
                >
                  <input
                    type="checkbox"
                    value={option}
                    className="size-4 accent-primary"
                    {...register("accepted_ripeness")}
                  />
                  {RIPENESS_LABELS[option]}
                </label>
              ))}
            </div>
            {errors.accepted_ripeness ? (
              <p
                id="demand-ripeness-err"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.accepted_ripeness.message}
              </p>
            ) : null}
          </fieldset>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field
              id="demand-brix"
              label="°Brix tối thiểu (tuỳ chọn)"
              error={errors.min_brix?.message}
            >
              <Input
                {...invalidProps("demand-brix", errors.min_brix?.message)}
                type="number"
                inputMode="decimal"
                step="0.1"
                placeholder="Để trống: không yêu cầu"
                className={CONTROL_CLASS}
                {...register("min_brix")}
              />
            </Field>
            <Field
              id="demand-defect"
              label="Tỷ lệ lỗi tối đa % (tuỳ chọn)"
              error={errors.max_defect_pct?.message}
            >
              <Input
                {...invalidProps("demand-defect", errors.max_defect_pct?.message)}
                type="number"
                inputMode="decimal"
                placeholder="Để trống: không yêu cầu"
                className={CONTROL_CLASS}
                {...register("max_defect_pct")}
              />
            </Field>
          </div>

          <Field
            id="demand-notes"
            label="Ghi chú cho nhà vườn (tuỳ chọn)"
            error={errors.notes?.message}
          >
            <textarea
              {...invalidProps("demand-notes", errors.notes?.message)}
              rows={2}
              className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              {...register("notes")}
            />
          </Field>

          {submitError ? (
            <InlineAlert
              tone="err"
              title={demand ? "Không thể lưu thay đổi" : "Không thể đăng nhu cầu"}
            >
              {describeApiError(submitError)}
            </InlineAlert>
          ) : null}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-md px-4 text-[13px]"
              onClick={onClose}
              disabled={isPending}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="h-9 min-w-32 gap-1.5 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Đang lưu…</span>
                </>
              ) : (
                <span>{demand ? "Lưu thay đổi" : "Đăng nhu cầu"}</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
