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
      <div className="space-y-4 rounded-lg border border-status-err-border bg-card p-6">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 size-5 shrink-0 text-status-err"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h1 className="font-heading text-lg font-extrabold text-heading">
              Chưa tải được trạng thái hồ sơ
            </h1>
            <p className="text-sm text-muted-foreground">
              {error instanceof Error
                ? error.message
                : "Vui lòng kiểm tra kết nối backend hoặc đăng nhập lại."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => void refetch()}
            className="bg-primary text-primary-foreground hover:bg-primary-hover"
          >
            Thử lại
          </Button>
          <Button asChild variant="outline">
            <Link href="/login">Về trang đăng nhập</Link>
          </Button>
        </div>
      </div>
    );
  }

  const returnPath = defaultPortalForRole(data.user.role);
  const showBackToPortal =
    data.onboarding_completed &&
    returnPath !== "/login" &&
    returnPath !== "/onboarding?mode=edit";

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-sm border border-accent-border bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-bold text-accent-ink">
            <span>{ROLE_LABELS[data.user.role]}</span>
            <span>·</span>
            <span>
              {data.onboarding_completed
                ? isEditMode
                  ? "Cập nhật hồ sơ"
                  : "Đã hoàn tất"
                : "Bước 2/2 · Thiết lập đơn vị"}
            </span>
          </div>
          <h1 className="font-heading text-2xl font-extrabold tracking-[-0.02em] text-heading">
            {data.required_flow === "grower_collection_point"
              ? "Hồ sơ Nhà vườn / HTX & Điểm gom"
              : data.required_flow === "factory_profile"
                ? "Hồ sơ Nhà máy chế biến"
                : "Xác nhận hồ sơ tài khoản nội bộ"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Dữ liệu chuẩn hóa theo Domain 1 Identity (`organizations`, cơ sở
            vật lý &amp; phân quyền thành viên).
          </p>
        </div>

        {showBackToPortal ? (
          <Button asChild variant="outline" className="h-10 shrink-0 gap-1.5">
            <Link href={returnPath}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Quay về cổng làm việc</span>
            </Link>
          </Button>
        ) : null}
      </div>

      <div className="flex items-start gap-2.5 rounded-md border border-accent-border bg-accent-soft px-3.5 py-2.5 text-xs leading-relaxed text-accent-ink">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <strong>Bảo mật QR 2 tầng:</strong> Tên cá nhân, số điện thoại liên
          hệ và địa chỉ đường/hẻm chi tiết chỉ phục vụ vận hành nội bộ —{" "}
          <strong>ẩn hoàn toàn trên QR công khai Tầng 1</strong> (chỉ hiển thị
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
