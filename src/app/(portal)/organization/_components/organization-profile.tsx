"use client";

import {
  AlertCircle,
  Building2,
  Clock,
  MapPin,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AvatarUploader } from "@/components/media/avatar-uploader";
import { ROLE_LABELS } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { useOnboardingStatus } from "@/app/(onboarding)/_queries";
import { GrowerWizard } from "@/app/(onboarding)/onboarding/_components/grower-wizard";
import { FactoryWizard } from "@/app/(onboarding)/onboarding/_components/factory-wizard";
import { ProfileWizard } from "@/app/(onboarding)/onboarding/_components/profile-wizard";

const PROCESS_LABELS: Record<string, string> = {
  puree: "Puree",
  juice: "Nước ép",
  dried: "Sấy dẻo",
  frozen: "Cấp đông",
  fresh_cut: "Cắt tươi",
};

const CULTIVAR_LABELS: Record<string, string> = {
  xoai_keo: "Xoài Keo",
  xoai_dai_loan: "Xoài Đài Loan",
};

export function OrganizationProfile() {
  const { data, isLoading, isError, error, refetch } = useOnboardingStatus();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[292px_minmax(0,1fr)]">
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-[420px] w-full rounded-lg" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-xl space-y-3 rounded-lg border border-status-err-border bg-card p-5">
        <div className="flex items-start gap-2.5">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-status-err"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="font-heading text-sm font-semibold text-heading">
              Chưa tải được hồ sơ tổ chức
            </h2>
            <p className="text-xs text-muted-foreground">
              {error instanceof Error
                ? error.message
                : "Vui lòng kiểm tra kết nối hoặc thử tải lại."}
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={() => void refetch()}
          className="h-8.5 rounded-md bg-primary px-4 text-[13px] text-primary-foreground hover:bg-primary-hover"
        >
          Thử lại
        </Button>
      </div>
    );
  }

  const org = data.organization;
  const cp = data.collection_point;
  const factory = data.factory;

  const displayName = factory?.name ?? org?.name ?? data.user.full_name;
  const displayCode = factory?.factory_code ?? org?.org_code ?? null;
  const locationLabel = cp
    ? `${cp.name} · ${cp.commune}, ${cp.province}`
    : (factory?.province ?? org?.province ?? null);

  const accessLabel =
    cp?.truck_2t_accessible === true
      ? "Xe tải 2T vào tận bãi"
      : cp?.truck_2t_accessible === false
        ? cp.feeder_transfer_required
          ? "Cần trung chuyển"
          : "Xe 2T không vào được"
        : "Chờ xác nhận";

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[292px_minmax(0,1fr)]">
      <aside className="space-y-3.5 xl:sticky xl:top-16">
        <AvatarUploader user={data.user} />

        <section
          aria-label="Tổng quan hồ sơ tổ chức"
          className="space-y-3 rounded-lg border border-border bg-card p-4"
        >
          <div className="flex items-start gap-2">
            <Building2
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <h2 className="font-heading text-[14.5px] font-semibold leading-snug text-heading">
                {displayName}
              </h2>
              {org ? (
                <span
                  className={cn(
                    "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    org.is_verified
                      ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                      : "border-status-warn-border bg-status-warn-bg text-status-warn",
                  )}
                >
                  {org.is_verified ? "Đã xác minh" : "Chờ xác minh"}
                </span>
              ) : null}
            </div>
          </div>

          <dl className="space-y-2 border-t border-border-subtle pt-3 text-xs">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="shrink-0 text-muted-foreground">Vai trò</dt>
              <dd className="text-right font-medium text-heading">
                {ROLE_LABELS[data.user.role]}
              </dd>
            </div>
            {displayCode ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Mã định danh</dt>
                <dd className="text-right font-mono text-[11px] font-medium text-heading">
                  {displayCode}
                </dd>
              </div>
            ) : null}
            {locationLabel ? (
              <div className="flex items-start justify-between gap-3">
                <dt className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Địa bàn
                </dt>
                <dd className="text-right font-medium text-heading">
                  {locationLabel}
                </dd>
              </div>
            ) : null}
            {data.required_flow === "grower_collection_point" && cp ? (
              <div className="flex items-start justify-between gap-3">
                <dt className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
                  <Truck className="size-3.5" aria-hidden="true" />
                  Xe tải 2T
                </dt>
                <dd className="text-right font-medium text-heading">
                  {accessLabel}
                </dd>
              </div>
            ) : null}
            {data.required_flow === "factory_profile" && factory ? (
              <div className="flex items-start justify-between gap-3">
                <dt className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
                  <Clock className="size-3.5" aria-hidden="true" />
                  Cắt → nhận
                </dt>
                <dd className="text-right font-medium text-heading tabular-nums">
                  {factory.max_harvest_to_receiving_hours != null
                    ? `Tối đa ${factory.max_harvest_to_receiving_hours} giờ`
                    : "Chờ xác nhận"}
                </dd>
              </div>
            ) : null}
          </dl>

          {factory ? (
            <div className="flex flex-wrap gap-1.5 border-t border-border-subtle pt-3.5">
              {factory.process_types.map((proc) => (
                <span
                  key={proc}
                  className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-heading"
                >
                  {PROCESS_LABELS[proc] ?? proc}
                </span>
              ))}
              {factory.accepted_cultivars.map((cult) => (
                <span
                  key={cult}
                  className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent-ink"
                >
                  {CULTIVAR_LABELS[cult] ?? cult}
                </span>
              ))}
              {factory.receiving_windows.map((win, idx) => (
                <span
                  key={`${win.day_range}-${win.start}-${idx}`}
                  className="rounded-full border border-border-subtle bg-card px-2.5 py-0.5 text-[11px] text-muted-foreground tabular-nums"
                >
                  {win.day_range} {win.start}–{win.end}
                </span>
              ))}
            </div>
          ) : null}
        </section>

        <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-subtle p-3.5 text-[11.5px] leading-relaxed text-muted-foreground">
          <ShieldAlert
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <p>
            <strong className="font-semibold text-heading">
              Bảo mật QR 2 tầng:
            </strong>{" "}
            Tên cá nhân, SĐT liên hệ và địa chỉ đường/hẻm chi tiết chỉ phục vụ
            vận hành nội bộ —{" "}
            <strong className="font-semibold text-heading">
              ẩn hoàn toàn trên QR công khai Tầng 1
            </strong>
            .
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        {data.required_flow === "grower_collection_point" ? (
          <GrowerWizard status={data} mode="edit" />
        ) : data.required_flow === "factory_profile" ? (
          <FactoryWizard status={data} mode="edit" />
        ) : (
          <ProfileWizard status={data} mode="edit" />
        )}
      </div>
    </div>
  );
}
