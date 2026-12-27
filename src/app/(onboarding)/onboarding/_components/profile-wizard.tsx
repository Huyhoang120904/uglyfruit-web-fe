"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Building2, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { defaultPortalForRole, ROLE_LABELS } from "@/lib/roles";
import {
  profileOnboardingFormSchema,
  type OnboardingStatus,
  type ProfileOnboardingFormValues,
} from "@/app/(onboarding)/_schemas";
import { useCompleteProfileOnboarding } from "@/app/(onboarding)/_queries";

export function ProfileWizard({ status }: { status: OnboardingStatus }) {
  const router = useRouter();
  const mutation = useCompleteProfileOnboarding();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileOnboardingFormValues>({
    resolver: zodResolver(profileOnboardingFormSchema),
    defaultValues: {
      full_name: status.user.full_name,
      phone: status.user.phone ?? "",
    },
  });

  async function onSubmit(values: ProfileOnboardingFormValues) {
    try {
      await mutation.mutateAsync({
        full_name: values.full_name,
        phone: values.phone || null,
      });
      const target = defaultPortalForRole(status.user.role);
      if (target !== "/onboarding?mode=edit") {
        router.replace(target);
        router.refresh();
      }
    } catch {
      // toast handles error
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5 rounded-lg border border-border bg-card p-5 sm:p-7"
    >
      {status.organization ? (
        <div className="flex items-start gap-3 rounded-md border border-border-subtle bg-surface-subtle p-3.5 text-sm">
          <Building2
            className="mt-0.5 size-4 shrink-0 text-accent-ink"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-bold text-heading">{status.organization.name}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {ROLE_LABELS[status.user.role]} · {status.organization.org_code}
              {status.membership?.member_role
                ? ` · ${status.membership.member_role}`
                : ""}
            </p>
            {status.factory ? (
              <p className="text-xs text-accent-ink">
                Phạm vi nhà máy KCS: <strong>{status.factory.name}</strong> (
                {status.factory.factory_code})
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="p-name">Họ tên hiển thị *</Label>
          <Input id="p-name" className="min-h-11" {...register("full_name")} />
          {errors.full_name ? (
            <p className="text-xs font-medium text-destructive">
              {errors.full_name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="p-phone">Số điện thoại liên hệ</Label>
          <Input
            id="p-phone"
            placeholder="090x xxx xxx"
            className="min-h-11 font-mono tabular-nums"
            {...register("phone")}
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-border-subtle pt-4">
        <Button
          type="submit"
          disabled={mutation.isPending}
          className="min-h-11 gap-2 bg-primary px-5 font-bold text-primary-foreground hover:bg-primary-hover"
        >
          {mutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang lưu…</span>
            </>
          ) : (
            <>
              <Check className="size-4" aria-hidden="true" />
              <span>Xác nhận &amp; vào bàn điều hành</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
