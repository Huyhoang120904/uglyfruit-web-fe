"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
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
  { id: 1, title: "Điểm gom & Tọa độ", sub: "VietMap WGS84", Icon: MapPin },
  { id: 2, title: "Đường vào xe tải", sub: "Khảo sát 2T", Icon: Truck },
] as const;

export function GrowerWizard({ status }: { status: OnboardingStatus }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const mutation = useCompleteGrowerOnboarding();

  const org = status.organization;
  const cp = status.collection_point;

  const {
    register,
    control,
    handleSubmit,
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
        commune: values.commune,
        point_name: values.point_name,
        point_type: values.point_type,
        district: values.district || null,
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
      router.replace("/grower");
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
                1. Thông tin tổ chức / hợp tác xã
              </h2>
              <p className="text-xs text-muted-foreground">
                Lưu vào bảng <code className="font-mono">organizations</code> ·
                trạng thái ban đầu: <code className="font-mono">pending_verification</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="g-org-name">Tên đơn vị / HTX / Vựa *</Label>
                <Input
                  id="g-org-name"
                  placeholder="VD: HTX Xoài Sạch Xuân Lộc"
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
                <Label htmlFor="g-org-type">Loại hình tổ chức *</Label>
                <select
                  id="g-org-type"
                  className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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
                  className="min-h-11 font-mono tabular-nums"
                  {...register("user_phone")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-province">Tỉnh / Thành phố *</Label>
                <Input
                  id="g-province"
                  placeholder="VD: Đồng Nai"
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
                <Label htmlFor="g-commune">
                  Xã / Phường *{" "}
                  <span className="font-normal text-muted-foreground">
                    (hiển thị QR Tầng 1)
                  </span>
                </Label>
                <Input
                  id="g-commune"
                  placeholder="VD: Xuân Hưng"
                  className="min-h-11"
                  {...register("commune")}
                />
                {errors.commune ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.commune.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-tax">Mã số thuế (tùy chọn)</Label>
                <Input
                  id="g-tax"
                  placeholder="MST doanh nghiệp / HTX"
                  className="min-h-11 font-mono tabular-nums"
                  {...register("tax_code")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-est">Mã cơ sở (Thông tư 17/2021)</Label>
                <Input
                  id="g-est"
                  placeholder="VD: DN-XL-HTX-001"
                  className="min-h-11 font-mono"
                  {...register("establishment_code")}
                />
              </div>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            <div className="border-b border-border-subtle pb-3">
              <h2 className="font-heading text-lg font-extrabold text-heading">
                2. Điểm gom vật lý &amp; tọa độ VietMap
              </h2>
              <p className="text-xs text-muted-foreground">
                Nhập tọa độ thực tế (WGS84) của điểm gom để lưu vào bảng{" "}
                <code className="font-mono">collection_points</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="g-point-name">Tên vựa / bãi bốc hàng *</Label>
                <Input
                  id="g-point-name"
                  placeholder="VD: Vựa HTX Xuân Hưng (Bãi số 1)"
                  className="min-h-11"
                  {...register("point_name")}
                />
                {errors.point_name ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.point_name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-point-type">Phân loại điểm gom *</Label>
                <select
                  id="g-point-type"
                  className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  {...register("point_type")}
                >
                  <option value="vua">Vựa thu mua (vua)</option>
                  <option value="htx">Hợp tác xã (htx)</option>
                  <option value="farm">Nhà vườn lớn (farm)</option>
                  <option value="aggregation_hub">Điểm tập kết (aggregation_hub)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-district">Huyện / Thị xã / TP</Label>
                <Input
                  id="g-district"
                  placeholder="VD: Xuân Lộc"
                  className="min-h-11"
                  {...register("district")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-lat">Vĩ độ (Latitude WGS84) *</Label>
                <Input
                  id="g-lat"
                  placeholder="VD: 10.892100"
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
                <Label htmlFor="g-lng">Kinh độ (Longitude WGS84) *</Label>
                <Input
                  id="g-lng"
                  placeholder="VD: 107.471200"
                  className="min-h-11 font-mono tabular-nums"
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
                  placeholder="Số nhà, tên đường/ấp, chỉ dẫn cổng vào"
                  className="min-h-11"
                  {...register("point_address_detail")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-cp-contact">Người trực bốc hàng</Label>
                <Input
                  id="g-cp-contact"
                  className="min-h-11"
                  {...register("contact_name")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-cp-phone">SĐT liên hệ tại bãi</Label>
                <Input
                  id="g-cp-phone"
                  className="min-h-11 font-mono tabular-nums"
                  {...register("contact_phone")}
                />
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <div className="border-b border-border-subtle pb-3">
              <h2 className="font-heading text-lg font-extrabold text-heading">
                3. Điều kiện tiếp cận xe tải 2 tấn
              </h2>
              <p className="text-xs text-muted-foreground">
                Nếu chưa chắc chắn, để <strong>Chờ xác nhận</strong> — tài xế và
                điều phối sẽ cập nhật sau khi khảo sát thực tế.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="g-truck2t">Xe tải 2 tấn vào tận bãi được không?</Label>
                <select
                  id="g-truck2t"
                  className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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
                  className="min-h-11 font-mono tabular-nums"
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
                    className="min-h-11 font-mono tabular-nums"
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
                  <span>Hoàn tất &amp; vào Cổng Nhà vườn</span>
                </>
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
