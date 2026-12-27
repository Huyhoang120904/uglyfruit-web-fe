"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clock,
  Factory,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  boolToTriState,
  factoryOnboardingFormSchema,
  parseOptionalPositiveNumber,
  triStateToBool,
  type FactoryOnboardingFormValues,
  type OnboardingStatus,
} from "@/app/(onboarding)/_schemas";
import { useCompleteFactoryOnboarding } from "@/app/(onboarding)/_queries";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 0, title: "Pháp nhân", sub: "Tổ chức nhà máy", Icon: Building2 },
  { id: 1, title: "Xưởng & Dây chuyền", sub: "Vị trí & giống", Icon: Factory },
  { id: 2, title: "Ca nhận & Sọt", sub: "Điều khoản TBC", Icon: Clock },
] as const;

const PROCESS_OPTIONS = [
  { value: "puree", label: "Puree" },
  { value: "juice", label: "Nước ép" },
  { value: "dried", label: "Sấy dẻo" },
  { value: "frozen", label: "Cấp đông" },
  { value: "fresh_cut", label: "Cắt tươi" },
] as const;

const CULTIVAR_OPTIONS = [
  { value: "xoai_keo", label: "Xoài Keo" },
  { value: "xoai_dai_loan", label: "Xoài Đài Loan" },
] as const;

export function FactoryWizard({ status }: { status: OnboardingStatus }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const mutation = useCompleteFactoryOnboarding();

  const org = status.organization;
  const factory = status.factory;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<FactoryOnboardingFormValues>({
    resolver: zodResolver(factoryOnboardingFormSchema),
    mode: "onBlur",
    defaultValues: {
      user_phone: status.user.phone ?? "",
      org_name: org?.name ?? "",
      tax_code: org?.tax_code ?? "",
      establishment_code:
        org?.establishment_code ?? factory?.establishment_code ?? "",
      org_contact_phone: org?.contact_phone ?? status.user.phone ?? "",
      org_address_detail: org?.address_detail ?? "",
      province: factory?.province ?? org?.province ?? "",
      commune: factory?.commune ?? org?.commune ?? "",
      factory_name: factory?.name ?? "",
      district: factory?.district ?? "",
      factory_address_detail: factory?.address_detail ?? "",
      geo_lat: factory ? String(factory.geo_lat) : "",
      geo_lng: factory ? String(factory.geo_lng) : "",
      process_types: factory?.process_types ?? [],
      accepted_cultivars: factory?.accepted_cultivars ?? [],
      receiving_windows: factory?.receiving_windows ?? [],
      crate_exchange_supported: boolToTriState(factory?.crate_exchange_supported),
      crate_exchange_terms: factory?.crate_exchange_terms ?? "",
      accepts_per_lot_receiving: boolToTriState(
        factory?.accepts_per_lot_receiving,
      ),
      // Strictly blank by default per MVP-2026-12-26.md — never default to 36h!
      max_harvest_to_receiving_hours:
        factory?.max_harvest_to_receiving_hours != null
          ? String(factory.max_harvest_to_receiving_hours)
          : "",
      contact_name: factory?.contact_name ?? status.user.full_name,
      contact_phone: factory?.contact_phone ?? status.user.phone ?? "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "receiving_windows",
  });
  const selectedProcesses = useWatch({ control, name: "process_types" }) ?? [];
  const selectedCultivars =
    useWatch({ control, name: "accepted_cultivars" }) ?? [];

  function toggleProcess(
    value: FactoryOnboardingFormValues["process_types"][number],
  ) {
    const next = selectedProcesses.includes(value)
      ? selectedProcesses.filter((item) => item !== value)
      : [...selectedProcesses, value];
    setValue("process_types", next, { shouldValidate: true });
  }

  function toggleCultivar(
    value: FactoryOnboardingFormValues["accepted_cultivars"][number],
  ) {
    const next = selectedCultivars.includes(value)
      ? selectedCultivars.filter((item) => item !== value)
      : [...selectedCultivars, value];
    setValue("accepted_cultivars", next, { shouldValidate: true });
  }

  async function nextStep() {
    const fieldsByStep: Record<number, (keyof FactoryOnboardingFormValues)[]> = {
      0: ["org_name", "province"],
      1: [
        "factory_name",
        "geo_lat",
        "geo_lng",
        "process_types",
        "accepted_cultivars",
      ],
    };
    const ok = await trigger(fieldsByStep[step] ?? []);
    if (ok) setStep((prev) => Math.min(prev + 1, 2));
  }

  async function onSubmit(values: FactoryOnboardingFormValues) {
    const maxHours = parseOptionalPositiveNumber(
      values.max_harvest_to_receiving_hours,
    );
    try {
      await mutation.mutateAsync({
        user_phone: values.user_phone || null,
        org_name: values.org_name,
        tax_code: values.tax_code || null,
        establishment_code: values.establishment_code || null,
        org_contact_phone: values.org_contact_phone || null,
        org_address_detail: values.org_address_detail || null,
        province: values.province,
        commune: values.commune || null,
        factory_name: values.factory_name,
        district: values.district || null,
        factory_commune: values.commune || null,
        factory_address_detail: values.factory_address_detail || null,
        geo_lat: Number(values.geo_lat),
        geo_lng: Number(values.geo_lng),
        process_types: values.process_types,
        accepted_cultivars: values.accepted_cultivars,
        receiving_windows: values.receiving_windows,
        crate_exchange_supported: triStateToBool(
          values.crate_exchange_supported,
        ),
        crate_exchange_terms: values.crate_exchange_terms || null,
        accepts_per_lot_receiving: triStateToBool(
          values.accepts_per_lot_receiving,
        ),
        max_harvest_to_receiving_hours: maxHours,
        contact_name: values.contact_name || null,
        contact_phone: values.contact_phone || null,
      });
      router.replace("/factory");
      router.refresh();
    } catch {
      // toast handles error
    }
  }

  return (
    <div className="space-y-4">
      <ol className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Tiến độ thiết lập">
        {STEPS.map((s) => {
          const done = step > s.id;
          const active = step === s.id;
          const Icon = s.Icon;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setStep(s.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors",
                  active
                    ? "border-primary bg-accent-soft text-accent-ink"
                    : done
                      ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                      : "border-border bg-card text-muted-foreground hover:bg-surface-subtle",
                )}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                  {done ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold sm:text-sm">
                    {s.title}
                  </span>
                  <span className="hidden truncate font-mono text-[10px] sm:block">
                    {s.sub}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-6 rounded-lg border border-border bg-card p-5 sm:p-7"
      >
        {step === 0 ? (
          <div className="space-y-4">
            <div className="border-b border-border-subtle pb-3">
              <h2 className="font-heading text-lg font-extrabold text-heading">
                1. Pháp nhân nhà máy chế biến
              </h2>
              <p className="text-xs text-muted-foreground">
                KCS của nhà máy sẽ được phân quyền theo đúng tổ chức này để
                duyệt từ xa và nghiệm thu cổng xưởng.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="f-org-name">Tên pháp nhân nhà máy *</Label>
                <Input
                  id="f-org-name"
                  placeholder="VD: Công ty Chế Biến Puree Sài Gòn"
                  className="min-h-11"
                  {...register("org_name")}
                />
                {errors.org_name ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.org_name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-tax">Mã số thuế</Label>
                <Input
                  id="f-tax"
                  className="min-h-11 font-mono tabular-nums"
                  {...register("tax_code")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-est">Mã cơ sở (TT 17/2021)</Label>
                <Input
                  id="f-est"
                  className="min-h-11 font-mono"
                  {...register("establishment_code")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-province">Tỉnh / Thành phố *</Label>
                <Input
                  id="f-province"
                  className="min-h-11"
                  {...register("province")}
                />
                {errors.province ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.province.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-commune">Phường / Xã</Label>
                <Input
                  id="f-commune"
                  className="min-h-11"
                  {...register("commune")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-phone">SĐT liên hệ bộ phận thu mua</Label>
                <Input
                  id="f-phone"
                  className="min-h-11 font-mono tabular-nums"
                  {...register("user_phone")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-addr">Địa chỉ trụ sở</Label>
                <Input
                  id="f-addr"
                  className="min-h-11"
                  {...register("org_address_detail")}
                />
              </div>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            <div className="border-b border-border-subtle pb-3">
              <h2 className="font-heading text-lg font-extrabold text-heading">
                2. Xưởng tiếp nhận, tọa độ &amp; dây chuyền
              </h2>
              <p className="text-xs text-muted-foreground">
                Nhập tọa độ thực tế (WGS84) của cổng nhận hàng vào bảng{" "}
                <code className="font-mono">factories</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="f-name">Tên xưởng / cổng nhận hàng *</Label>
                <Input
                  id="f-name"
                  placeholder="VD: Xưởng Puree & Sấy Dẻo Dĩ An"
                  className="min-h-11"
                  {...register("factory_name")}
                />
                {errors.factory_name ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.factory_name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-lat">Vĩ độ (WGS84) *</Label>
                <Input
                  id="f-lat"
                  placeholder="VD: 10.903500"
                  className="min-h-11 font-mono tabular-nums"
                  {...register("geo_lat")}
                />
                {errors.geo_lat ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.geo_lat.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-lng">Kinh độ (WGS84) *</Label>
                <Input
                  id="f-lng"
                  placeholder="VD: 106.766200"
                  className="min-h-11 font-mono tabular-nums"
                  {...register("geo_lng")}
                />
                {errors.geo_lng ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.geo_lng.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label>Dây chuyền chế biến tiếp nhận *</Label>
                <div className="flex flex-wrap gap-2">
                  {PROCESS_OPTIONS.map((opt) => {
                    const active = selectedProcesses.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleProcess(opt.value)}
                        className={cn(
                          "min-h-10 rounded-md border px-3.5 text-sm font-semibold transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-heading hover:bg-accent-soft",
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {errors.process_types ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.process_types.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label>Giống xoài tiếp nhận *</Label>
                <div className="flex flex-wrap gap-2">
                  {CULTIVAR_OPTIONS.map((opt) => {
                    const active = selectedCultivars.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleCultivar(opt.value)}
                        className={cn(
                          "min-h-10 rounded-md border px-3.5 text-sm font-semibold transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-heading hover:bg-accent-soft",
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {errors.accepted_cultivars ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.accepted_cultivars.message}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <div className="border-b border-border-subtle pb-3">
              <h2 className="font-heading text-lg font-extrabold text-heading">
                3. Khung giờ nhận hàng &amp; điều kiện đối soát
              </h2>
              <p className="text-xs text-muted-foreground">
                Theo quyết định 26/12/2026: <strong>không mặc định</strong> giới
                hạn giờ cắt→nhận nếu xưởng chưa chốt chính thức.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label>Ca nhận hàng tại cổng xưởng</Label>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    append({
                      day_range: "T2-T6",
                      start: "13:30",
                      end: "17:00",
                      note: "",
                    })
                  }
                  className="h-9 gap-1 text-xs"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>Thêm ca nhận</span>
                </Button>
              </div>
              {fields.length === 0 ? (
                <p className="rounded-md border border-dashed border-border bg-surface-subtle p-3 text-xs text-muted-foreground">
                  Chưa khai báo ca nhận hàng. Bấm <strong>Thêm ca nhận</strong>{" "}
                  nếu xưởng đã có khung giờ cố định, hoặc để trống nếu chờ xác
                  nhận.
                </p>
              ) : null}
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 gap-2 rounded-md border border-border-subtle bg-surface-subtle p-3 sm:grid-cols-12 sm:items-end"
                >
                  <div className="sm:col-span-3">
                    <Label className="text-[11px]">Ngày</Label>
                    <Input
                      className="h-10 bg-card text-xs"
                      placeholder="T2-T7"
                      {...register(`receiving_windows.${index}.day_range`)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-[11px]">Bắt đầu</Label>
                    <Input
                      className="h-10 bg-card font-mono text-xs tabular-nums"
                      placeholder="07:00"
                      {...register(`receiving_windows.${index}.start`)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-[11px]">Kết thúc</Label>
                    <Input
                      className="h-10 bg-card font-mono text-xs tabular-nums"
                      placeholder="11:30"
                      {...register(`receiving_windows.${index}.end`)}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Label className="text-[11px]">Ghi chú</Label>
                    <Input
                      className="h-10 bg-card text-xs"
                      placeholder="Ca sáng / nghỉ trưa..."
                      {...register(`receiving_windows.${index}.note`)}
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      aria-label="Xóa ca nhận"
                      className="h-10 w-10 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="f-crate">Chính sách đổi sọt nhựa</Label>
                <select
                  id="f-crate"
                  className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  {...register("crate_exchange_supported")}
                >
                  <option value="unknown">Chờ xác nhận</option>
                  <option value="yes">Có hỗ trợ đổi 1-1 / trả rỗng</option>
                  <option value="no">Không đổi sọt tại cổng</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-perlot">
                  Nhận riêng từng lô trên xe ghép?
                </Label>
                <select
                  id="f-perlot"
                  className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  {...register("accepts_per_lot_receiving")}
                >
                  <option value="unknown">Chờ xác nhận (khảo sát 29/12)</option>
                  <option value="yes">Có — nghiệm thu tách từng lô</option>
                  <option value="no">Không — chỉ nhận chung cả xe</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="f-max-hours">
                  Thời gian tối đa từ cắt tới nhận (giờ){" "}
                  <span className="font-normal text-muted-foreground">
                    — để trống nếu chưa chốt
                  </span>
                </Label>
                <Input
                  id="f-max-hours"
                  type="number"
                  step="0.5"
                  placeholder="Chờ xác nhận (không tự mặc định 36h)"
                  className="min-h-11 font-mono tabular-nums"
                  {...register("max_harvest_to_receiving_hours")}
                />
                {errors.max_harvest_to_receiving_hours ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.max_harvest_to_receiving_hours.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="f-crate-terms">Ghi chú đổi sọt / cổng cân</Label>
                <Input
                  id="f-crate-terms"
                  placeholder="VD: Đổi sọt nhựa đen cùng kích thước, cân tại cổng B..."
                  className="min-h-11"
                  {...register("crate_exchange_terms")}
                />
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setStep((prev) => Math.max(prev - 1, 0))}
            disabled={step === 0}
            className="min-h-11 gap-1.5"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Bước trước</span>
          </Button>

          {step < 2 ? (
            <Button
              type="button"
              onClick={() => void nextStep()}
              className="min-h-11 gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              <span>Tiếp theo</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="min-h-11 gap-2 bg-primary px-5 font-bold text-primary-foreground hover:bg-primary-hover"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Đang lưu hồ sơ…</span>
                </>
              ) : (
                <>
                  <Check className="size-4" aria-hidden="true" />
                  <span>Hoàn tất &amp; vào Cổng Nhà máy</span>
                </>
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
