"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Loader2,
  MapPin,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CurrentLocationButton } from "@/components/location/current-location-button";
import {
  isCoordsInVietnam,
  type ReverseGeocodeResult,
} from "@/components/location/location-api";
import { VnAddressFields } from "@/components/location/vn-address-fields";
import {
  boolToTriState,
  growerOnboardingFormSchema,
  parseOptionalPositiveNumber,
  triStateToBool,
  type GrowerOnboardingFormValues,
  type OnboardingStatus,
} from "@/app/(onboarding)/_schemas";
import { useCompleteGrowerOnboarding } from "@/app/(onboarding)/_queries";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 0, title: "Tổ chức", sub: "Pháp nhân / HTX", Icon: Building2 },
  { id: 1, title: "Điểm gom & Tọa độ", sub: "Vị trí & tọa độ", Icon: MapPin },
  { id: 2, title: "Đường vào xe tải", sub: "Đường vào xe tải", Icon: Truck },
] as const;

export function GrowerWizard({
  status,
  mode = "onboarding",
}: {
  status: OnboardingStatus;
  mode?: "onboarding" | "edit";
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [provinceCode, setProvinceCode] = useState<string | null>(null);
  const [wardCode, setWardCode] = useState<string | null>(null);
  const [locatedSummary, setLocatedSummary] = useState<string | null>(null);
  const mutation = useCompleteGrowerOnboarding();

  const org = status.organization;
  const cp = status.collection_point;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<GrowerOnboardingFormValues>({
    resolver: zodResolver(growerOnboardingFormSchema),
    mode: "onBlur",
    defaultValues: {
      user_phone: status.user.phone ?? "",
      org_name: org?.name ?? "",
      org_type:
        org?.org_type === "cooperative" ? "cooperative" : "collection_point",
      tax_code: org?.tax_code ?? "",
      establishment_code: org?.establishment_code ?? cp?.establishment_code ?? "",
      org_contact_phone: org?.contact_phone ?? status.user.phone ?? "",
      org_address_detail: org?.address_detail ?? "",
      province: cp?.province ?? org?.province ?? "",
      commune: cp?.commune ?? org?.commune ?? "",
      point_name: cp?.name ?? "",
      point_type: cp?.point_type ?? "vua",
      district: cp?.district ?? "",
      point_address_detail: cp?.address_detail ?? "",
      geo_lat: cp ? String(cp.geo_lat) : "",
      geo_lng: cp ? String(cp.geo_lng) : "",
      contact_name: cp?.contact_name ?? status.user.full_name,
      contact_phone: cp?.contact_phone ?? status.user.phone ?? "",
      truck_2t_accessible: boolToTriState(cp?.truck_2t_accessible),
      max_truck_tonnage:
        cp?.max_truck_tonnage != null ? String(cp.max_truck_tonnage) : "",
      narrow_alley_flag: cp?.narrow_alley_flag ?? false,
      feeder_transfer_required: cp?.feeder_transfer_required ?? false,
      estimated_feeder_cost_vnd:
        cp?.estimated_feeder_cost_vnd != null
          ? String(cp.estimated_feeder_cost_vnd)
          : "",
      loading_notes: cp?.loading_notes ?? "",
    },
  });

  const feederRequired = useWatch({ control, name: "feeder_transfer_required" });
  const provinceValue = useWatch({ control, name: "province" }) ?? "";
  const communeValue = useWatch({ control, name: "commune" }) ?? "";
  const geoLatValue = useWatch({ control, name: "geo_lat" }) ?? "";
  const geoLngValue = useWatch({ control, name: "geo_lng" }) ?? "";

  const parsedLat = Number(geoLatValue);
  const parsedLng = Number(geoLngValue);
  const hasCoords =
    geoLatValue.trim() !== "" &&
    geoLngValue.trim() !== "" &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng);
  const coordsOutOfVietnam =
    hasCoords && !isCoordsInVietnam(parsedLat, parsedLng);

  function handleLocated(result: ReverseGeocodeResult) {
    setValue("geo_lat", result.lat.toFixed(6), {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("geo_lng", result.lng.toFixed(6), {
      shouldValidate: true,
      shouldDirty: true,
    });
    if (result.province) {
      setProvinceCode(result.province.code);
      setValue("province", result.province.name, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    if (result.ward) {
      setWardCode(result.ward.code);
      setValue("commune", result.ward.full_name, {
        shouldValidate: true,
        shouldDirty: true,
      });
    } else if (result.province) {
      setWardCode(null);
      setValue("commune", "", { shouldDirty: true });
    }
    if (result.address_detail) {
      setValue("point_address_detail", result.address_detail, {
        shouldDirty: true,
      });
      setValue("org_address_detail", result.address_detail, {
        shouldDirty: true,
      });
    }
    const summary =
      result.display_name ||
      [result.address_detail, result.ward?.full_name, result.province?.name]
        .filter(Boolean)
        .join(", ");
    setLocatedSummary(summary || `${result.lat.toFixed(6)}, ${result.lng.toFixed(6)}`);
  }

  async function nextStep() {
    const fieldsByStep: Record<number, (keyof GrowerOnboardingFormValues)[]> = {
      0: ["org_name", "org_type", "province", "commune", "user_phone"],
      1: ["point_name", "point_type", "geo_lat", "geo_lng"],
    };
    const ok = await trigger(fieldsByStep[step] ?? []);
    if (ok) setStep((prev) => Math.min(prev + 1, 2));
  }

  async function onSubmit(values: GrowerOnboardingFormValues) {
    const maxTon = parseOptionalPositiveNumber(values.max_truck_tonnage);
    const feederCost = parseOptionalPositiveNumber(
      values.estimated_feeder_cost_vnd,
    );
    try {
      await mutation.mutateAsync({
        user_phone: values.user_phone || null,
        org_name: values.org_name,
        org_type: values.org_type,
        tax_code: values.tax_code || null,
        establishment_code: values.establishment_code || null,
        org_contact_phone: values.org_contact_phone || null,
        org_address_detail: values.org_address_detail || null,
        province: values.province,
        province_code: provinceCode || undefined,
        commune: values.commune,
        ward_code: wardCode || undefined,
        point_name: values.point_name,
        point_type: values.point_type,
        district: null,
        point_commune: values.commune,
        point_address_detail: values.point_address_detail || null,
        geo_lat: Number(values.geo_lat),
        geo_lng: Number(values.geo_lng),
        contact_name: values.contact_name || null,
        contact_phone: values.contact_phone || null,
        truck_2t_accessible: triStateToBool(values.truck_2t_accessible),
        max_truck_tonnage: maxTon,
        narrow_alley_flag: values.narrow_alley_flag,
        feeder_transfer_required: values.feeder_transfer_required,
        estimated_feeder_cost_vnd:
          values.feeder_transfer_required ? feederCost : null,
        loading_notes: values.loading_notes || null,
      });
      if (mode === "onboarding") {
        router.replace("/grower");
      }
      router.refresh();
    } catch {
      // toast handles error
    }
  }

  function handleInvalid(fieldErrors: FieldErrors<GrowerOnboardingFormValues>) {
    const step0Fields: (keyof GrowerOnboardingFormValues)[] = [
      "org_name",
      "org_type",
      "tax_code",
      "establishment_code",
      "org_contact_phone",
      "org_address_detail",
      "province",
      "commune",
      "user_phone",
    ];
    const step1Fields: (keyof GrowerOnboardingFormValues)[] = [
      "point_name",
      "point_type",
      "district",
      "point_address_detail",
      "geo_lat",
      "geo_lng",
      "contact_name",
      "contact_phone",
    ];
    const keys = Object.keys(fieldErrors) as (keyof GrowerOnboardingFormValues)[];
    if (keys.some((k) => step0Fields.includes(k))) {
      setStep(0);
    } else if (keys.some((k) => step1Fields.includes(k))) {
      setStep(1);
    } else if (keys.length > 0) {
      setStep(2);
    }
  }

  return (
    <div className="space-y-4">
      {mode === "edit" ? (
        <div
          role="tablist"
          aria-label="Mục hồ sơ tổ chức"
          className="inline-flex flex-wrap gap-0.5 rounded-lg border border-border bg-surface-subtle p-0.5"
        >
          {STEPS.map((s) => {
            const active = step === s.id;
            const Icon = s.Icon;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStep(s.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors",
                  active
                    ? "bg-card text-heading shadow-xs"
                    : "text-muted-foreground hover:text-heading",
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{s.title}</span>
              </button>
            );
          })}
        </div>
      ) : (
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
                    "flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors",
                    active
                      ? "border-primary bg-accent-soft text-accent-ink"
                      : done
                        ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                        : "border-border bg-card text-muted-foreground hover:bg-surface-subtle",
                  )}
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-semibold">
                    {done ? <Check className="size-3" /> : <Icon className="size-3" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">
                      {s.title}
                    </span>
                    <span className="hidden truncate text-[11px] opacity-80 sm:block">
                      {s.sub}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <form
        onSubmit={handleSubmit(onSubmit, handleInvalid)}
        noValidate
        className="space-y-5 rounded-lg border border-border bg-card p-4 sm:p-5"
      >
        {step === 0 ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <h2 className="font-heading text-[15px] font-semibold text-heading">
                  1. Thông tin tổ chức / hợp tác xã
                </h2>
                <p className="text-xs text-muted-foreground">
                  Thông tin pháp nhân của hợp tác xã hoặc vựa thu mua. Hồ sơ sẽ
                  được xác minh sau khi hoàn tất.
                </p>
              </div>
              <CurrentLocationButton
                onLocated={handleLocated}
                label="Dùng vị trí hiện tại"
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="g-org-name">Tên đơn vị / HTX / Vựa *</Label>
                <Input
                  id="g-org-name"
                  placeholder="VD: HTX Xoài Sạch Xuân Lộc"
                  className="h-9 rounded-md text-[13px]"
                  {...register("org_name")}
                />
                {errors.org_name ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.org_name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-org-type">Loại hình tổ chức *</Label>
                <select
                  id="g-org-type"
                  className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  {...register("org_type")}
                >
                  <option value="collection_point">Vựa / Điểm thu gom</option>
                  <option value="cooperative">Hợp tác xã (HTX)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-user-phone">SĐT người đại diện</Label>
                <Input
                  id="g-user-phone"
                  placeholder="090x xxx xxx"
                  className="h-9 rounded-md text-[13px] tabular-nums"
                  {...register("user_phone")}
                />
              </div>

              <VnAddressFields
                provinceId="g-province"
                wardId="g-commune"
                provinceValue={provinceValue}
                wardValue={communeValue}
                wardRequired={true}
                wardHint="hiển thị QR Tầng 1"
                provinceError={errors.province?.message}
                wardError={errors.commune?.message}
                onProvinceChange={(name, code) => {
                  setProvinceCode(code);
                  setValue("province", name, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }}
                onWardChange={(fullName, code) => {
                  setWardCode(code || null);
                  setValue("commune", fullName, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }}
              />

              <div className="space-y-1.5">
                <Label htmlFor="g-tax">Mã số thuế (tùy chọn)</Label>
                <Input
                  id="g-tax"
                  placeholder="MST doanh nghiệp / HTX"
                  className="h-9 rounded-md text-[13px] font-mono tabular-nums"
                  {...register("tax_code")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-est">Mã cơ sở (Thông tư 17/2021)</Label>
                <Input
                  id="g-est"
                  placeholder="VD: DN-XL-HTX-001"
                  className="h-9 rounded-md text-[13px] font-mono"
                  {...register("establishment_code")}
                />
              </div>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <h2 className="font-heading text-[15px] font-semibold text-heading">
                  2. Điểm gom vật lý &amp; tọa độ
                </h2>
                <p className="text-xs text-muted-foreground">
                  Lấy tọa độ GPS hiện tại hoặc nhập tọa độ WGS84 của điểm gom
                  để định vị chính xác khi gom chuyến.
                </p>
              </div>
              <CurrentLocationButton
                onLocated={handleLocated}
                label="Lấy vị trí hiện tại (GPS)"
              />
            </div>

            {locatedSummary ? (
              <p
                role="status"
                className="rounded-md border border-status-ok-border bg-status-ok-bg px-3 py-2 text-xs text-status-ok"
              >
                Vị trí vừa định vị: <strong>{locatedSummary}</strong>
              </p>
            ) : null}

            {coordsOutOfVietnam ? (
              <p
                role="alert"
                className="rounded-md border border-status-warn-border bg-status-warn-bg px-3 py-2 text-xs text-status-warn"
              >
                Tọa độ hiện tại nằm ngoài lãnh thổ Việt Nam (7.5–24°N, 101.5–115°E). Vui lòng kiểm tra lại hoặc bấm{" "}
                <strong>Lấy vị trí hiện tại (GPS)</strong>.
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="g-point-name">Tên vựa / bãi bốc hàng *</Label>
                <Input
                  id="g-point-name"
                  placeholder="VD: Vựa HTX Xuân Hưng (Bãi số 1)"
                  className="h-9 rounded-md text-[13px]"
                  {...register("point_name")}
                />
                {errors.point_name ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.point_name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="g-point-type">Phân loại điểm gom *</Label>
                <select
                  id="g-point-type"
                  className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  {...register("point_type")}
                >
                  <option value="vua">Vựa thu mua</option>
                  <option value="htx">Hợp tác xã</option>
                  <option value="farm">Nhà vườn lớn</option>
                  <option value="aggregation_hub">Điểm tập kết</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-lat">Vĩ độ (Latitude WGS84) *</Label>
                <Input
                  id="g-lat"
                  placeholder="VD: 10.892100"
                  className="h-9 rounded-md text-[13px] font-mono tabular-nums"
                  {...register("geo_lat")}
                />
                {errors.geo_lat ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.geo_lat.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-lng">Kinh độ (Longitude WGS84) *</Label>
                <Input
                  id="g-lng"
                  placeholder="VD: 107.471200"
                  className="h-9 rounded-md text-[13px] font-mono tabular-nums"
                  {...register("geo_lng")}
                />
                {errors.geo_lng ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.geo_lng.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="g-addr">Địa chỉ chi tiết (ẩn trên QR công khai)</Label>
                <Input
                  id="g-addr"
                  autoComplete="street-address"
                  placeholder="Số nhà, tên đường/ấp, chỉ dẫn cổng vào"
                  className="h-9 rounded-md text-[13px]"
                  {...register("point_address_detail")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-cp-contact">Người trực bốc hàng</Label>
                <Input
                  id="g-cp-contact"
                  className="h-9 rounded-md text-[13px]"
                  {...register("contact_name")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-cp-phone">SĐT liên hệ tại bãi</Label>
                <Input
                  id="g-cp-phone"
                  className="h-9 rounded-md text-[13px] tabular-nums"
                  {...register("contact_phone")}
                />
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <div className="border-b border-border-subtle pb-3">
              <h2 className="font-heading text-[15px] font-semibold text-heading">
                3. Điều kiện tiếp cận xe tải 2 tấn
              </h2>
              <p className="text-xs text-muted-foreground">
                Nếu chưa chắc chắn, để <strong>Chờ xác nhận</strong> — tài xế và
                điều phối sẽ cập nhật sau khi khảo sát thực tế.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="g-truck2t">Xe tải 2 tấn vào tận bãi được không?</Label>
                <select
                  id="g-truck2t"
                  className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  {...register("truck_2t_accessible")}
                >
                  <option value="unknown">Chờ xác nhận (chưa khảo sát)</option>
                  <option value="yes">Có — xe 2T vào tận nơi</option>
                  <option value="no">Không — cần trung chuyển</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-max-ton">Tải trọng xe tối đa (tấn, tùy chọn)</Label>
                <Input
                  id="g-max-ton"
                  type="number"
                  step="0.5"
                  placeholder="Để trống nếu chưa rõ"
                  className="h-9 rounded-md text-[13px] tabular-nums"
                  {...register("max_truck_tonnage")}
                />
                {errors.max_truck_tonnage ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.max_truck_tonnage.message}
                  </p>
                ) : null}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border bg-surface-subtle p-3 text-sm font-medium text-heading">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  {...register("narrow_alley_flag")}
                />
                <span>Đường hẻm hẹp / hạn chế quay đầu</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border bg-surface-subtle p-3 text-sm font-medium text-heading">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  {...register("feeder_transfer_required")}
                />
                <span>Cần xe nhỏ / ba gác trung chuyển</span>
              </label>

              {feederRequired ? (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="g-feeder-cost">
                    Chi phí trung chuyển dự kiến (VNĐ, tùy chọn)
                  </Label>
                  <Input
                    id="g-feeder-cost"
                    type="number"
                    step="1000"
                    placeholder="VD: 150000"
                    className="h-9 rounded-md text-[13px] tabular-nums"
                    {...register("estimated_feeder_cost_vnd")}
                  />
                  {errors.estimated_feeder_cost_vnd ? (
                    <p className="text-xs font-medium text-destructive">
                      {errors.estimated_feeder_cost_vnd.message}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="g-notes">Ghi chú bốc xếp / khung giờ thuận tiện</Label>
                <textarea
                  id="g-notes"
                  rows={3}
                  placeholder="VD: Có sân bê tông, có thể bốc từ 06:00 sáng, sọt nhựa 20kg..."
                  className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  {...register("loading_notes")}
                />
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          {mode === "edit" ? (
            <p className="text-xs text-muted-foreground">
              Thay đổi áp dụng cho toàn bộ 3 mục của hồ sơ.
            </p>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep((prev) => Math.max(prev - 1, 0))}
              disabled={step === 0}
              className="h-9 rounded-md text-[13px] gap-1.5 rounded-md px-4 text-[13px]"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Bước trước</span>
            </Button>
          )}

          {mode === "onboarding" && step < 2 ? (
            <Button
              type="button"
              onClick={() => void nextStep()}
              className="h-9 rounded-md text-[13px] gap-1.5 rounded-full bg-primary px-5 text-primary-foreground hover:bg-primary-hover"
            >
              <span>Tiếp theo</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="h-9 rounded-md text-[13px] gap-2 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Đang lưu hồ sơ…</span>
                </>
              ) : (
                <>
                  <Check className="size-4" aria-hidden="true" />
                  <span>
                    {mode === "edit"
                      ? "Lưu thay đổi"
                      : "Hoàn tất & vào Cổng Nhà vườn"}
                  </span>
                </>
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
