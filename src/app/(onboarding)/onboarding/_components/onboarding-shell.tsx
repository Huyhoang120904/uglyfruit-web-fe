"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { defaultPortalForRole, ROLE_LABELS } from "@/lib/roles";
import { useOnboardingStatus } from "@/app/(onboarding)/_queries";
import { GrowerWizard } from "@/app/(onboarding)/onboarding/_components/grower-wizard";
import { FactoryWizard } from "@/app/(onboarding)/onboarding/_components/factory-wizard";
import { ProfileWizard } from "@/app/(onboarding)/onboarding/_components/profile-wizard";

export function OnboardingShell() {
  const searchParams = useSearchParams();
  const isEditMode = searchParams.get("mode") === "edit";
  const { data, isLoading, isError, error, refetch } = useOnboardingStatus();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-[460px] w-full rounded-lg" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-lg border border-status-err-border bg-card p-5">
        <div className="flex items-start gap-2.5">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-status-err"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h1 className="font-heading text-base font-semibold text-heading">
              Chưa tải được trạng thái hồ sơ
            </h1>
            <p className="text-sm text-muted-foreground">
              {error instanceof Error
                ? error.message
                : "Vui lòng kiểm tra kết nối hoặc đăng nhập lại."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => void refetch()}
            className="h-9 rounded-md bg-primary px-4 text-[13px] text-primary-foreground hover:bg-primary-hover"
          >
            Thử lại
          </Button>
          <Button asChild variant="outline" className="h-9 rounded-md px-4 text-[13px]">
            <Link href="/login">Về trang đăng nhập</Link>
          </Button>
        </div>
      </div>
    );
  }

  const returnPath = defaultPortalForRole(data.user.role);
  const showBackToPortal = data.onboarding_completed && returnPath !== "/login";

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="font-heading text-xl font-semibold tracking-[-0.02em] text-heading">
            {data.required_flow === "grower_collection_point"
              ? "Hồ sơ Nhà vườn / HTX & Điểm gom"
              : data.required_flow === "factory_profile"
                ? "Hồ sơ Nhà máy chế biến"
                : "Xác nhận hồ sơ tài khoản"}
          </h1>
          <p className="max-w-[64ch] text-sm text-muted-foreground">
            Hoàn thiện thông tin đơn vị và điểm tiếp nhận để bắt đầu khai báo lô
            và điều phối vận chuyển.{" "}
            <span className="text-heading">
              Vai trò: {ROLE_LABELS[data.user.role]}
              {data.onboarding_completed && isEditMode ? " · Cập nhật hồ sơ" : ""}
            </span>
          </p>
        </div>

        {showBackToPortal ? (
          <Button
            asChild
            variant="outline"
            className="h-9 shrink-0 gap-1.5 rounded-md px-3.5 text-[13px]"
          >
            <Link href={returnPath}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Quay về cổng làm việc</span>
            </Link>
          </Button>
        ) : null}
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-heading">Bảo mật QR 2 tầng:</strong> Tên cá nhân, số điện thoại liên
          hệ và địa chỉ đường/hẻm chi tiết chỉ phục vụ vận hành nội bộ —{" "}
          <strong className="font-semibold text-heading">ẩn hoàn toàn trên QR công khai Tầng 1</strong> (chỉ hiển thị
          tỉnh/xã và trạng thái lô).
        </p>
      </div>

      {data.required_flow === "grower_collection_point" ? (
        <GrowerWizard status={data} />
      ) : data.required_flow === "factory_profile" ? (
        <FactoryWizard status={data} />
      ) : (
        <ProfileWizard status={data} />
      )}
    </div>
  );
}
