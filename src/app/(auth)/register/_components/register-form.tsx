"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Eye, EyeOff, Info, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { roles } from "@/app/_components/registration-links";
import {
  registerFormSchema,
  type RegisterFormValues,
  type RegisterRole,
} from "@/app/(auth)/_schemas";
import { useRegister } from "@/app/(auth)/_queries";

function parseInitialRole(param: string | null): RegisterRole {
  if (param === "factory_buyer" || param === "buyer") return "factory_buyer";
  return "grower";
}

function passwordStrength(value: string): {
  label: string;
  barClass: string;
  widthClass: string;
} {
  if (!value) return { label: "", barClass: "bg-border", widthClass: "w-0" };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 1) {
    return { label: "Yếu", barClass: "bg-status-err-bar", widthClass: "w-1/4" };
  }
  if (score === 2) {
    return { label: "Trung bình", barClass: "bg-status-warn", widthClass: "w-2/4" };
  }
  if (score === 3) {
    return { label: "Khá mạnh", barClass: "bg-primary", widthClass: "w-3/4" };
  }
  return { label: "Mạnh", barClass: "bg-status-ok", widthClass: "w-full" };
}

export function RegisterForm() {
  const initialRole = parseInitialRole(useSearchParams().get("role"));
  return <RoleForm key={initialRole} initialRole={initialRole} />;
}

function RoleForm({ initialRole }: { initialRole: RegisterRole }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const registerMutation = useRegister();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      full_name: "",
      phone: "",
      email: "",
      password: "",
      role: initialRole,
    },
  });

  const selectedRole = useWatch({ control, name: "role" });
  const watchedPassword = useWatch({ control, name: "password" }) ?? "";
  const isFactoryBuyer = selectedRole === "factory_buyer";
  const strength = passwordStrength(watchedPassword);

  async function onSubmit(values: RegisterFormValues) {
    try {
      await registerMutation.mutateAsync({
        ...values,
        phone: values.phone?.trim() || undefined,
      });
      router.replace("/onboarding");
      router.refresh();
    } catch {
      // Lỗi đã hiển thị qua toast
    }
  }

  return (
    <div className="w-full max-w-md space-y-5 rounded-lg border border-border bg-card p-6 sm:p-8">
      <div className="space-y-1.5">
        <div className="inline-flex items-center rounded-sm border border-accent-border bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-bold text-accent-ink">
          Bước 1/2 · Tạo tài khoản
        </div>
        <h1 className="font-heading text-2xl font-extrabold tracking-[-0.02em] text-heading">
          Đăng ký đối tác UglyFruit
        </h1>
        <p className="text-sm text-muted-foreground">
          Sau khi tạo tài khoản, bạn sẽ khai báo hồ sơ tổ chức và điểm gom hoặc
          nhà máy để bắt đầu vận hành.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="sr-only">Chọn vai trò tự đăng ký</legend>
          {roles.map(({ value, label, Icon }) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                value={value}
                {...register("role")}
                className="peer sr-only"
              />
              <span className="flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2 py-3 text-center text-sm font-semibold text-heading transition-colors peer-checked:border-primary peer-checked:bg-accent-soft peer-checked:text-accent-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                <Icon className="size-5" aria-hidden="true" />
                <span>{label}</span>
                <span className="font-mono text-[10px] font-normal text-muted-foreground">
                  {value === "grower" ? "grower" : "factory_buyer"}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="space-y-1.5">
          <Label htmlFor="reg-name">
            {isFactoryBuyer
              ? "Họ tên người phụ trách thu mua"
              : "Họ tên chủ vựa / đại diện HTX"}
          </Label>
          <Input
            id="reg-name"
            autoComplete="name"
            placeholder={isFactoryBuyer ? "VD: Phạm Thu Hà" : "VD: Nguyễn Văn Bảy"}
            className="min-h-11 rounded-md"
            aria-invalid={Boolean(errors.full_name)}
            aria-describedby={errors.full_name ? "reg-name-error" : undefined}
            {...register("full_name")}
          />
          {errors.full_name ? (
            <p
              id="reg-name-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.full_name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-phone">
            Số điện thoại liên hệ{" "}
            <span className="font-normal text-muted-foreground">(tùy chọn)</span>
          </Label>
          <Input
            id="reg-phone"
            type="tel"
            autoComplete="tel"
            placeholder="090x xxx xxx"
            className="min-h-11 rounded-md font-mono tabular-nums"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "reg-phone-error" : undefined}
            {...register("phone")}
          />
          {errors.phone ? (
            <p
              id="reg-phone-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.phone.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-email">Email đăng nhập</Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="ten@donvi.vn"
            className="min-h-11 rounded-md"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "reg-email-error" : undefined}
            {...register("email")}
          />
          {errors.email ? (
            <p
              id="reg-email-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-password">Mật khẩu (tối thiểu 8 ký tự)</Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Tạo mật khẩu an toàn"
              className="min-h-11 rounded-md pr-11"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "reg-password-error" : undefined
              }
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-subtle hover:text-heading"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {watchedPassword ? (
            <div className="flex items-center gap-2 pt-0.5">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border-subtle">
                <div
                  className={`h-full transition-all ${strength.barClass} ${strength.widthClass}`}
                />
              </div>
              <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                {strength.label}
              </span>
            </div>
          ) : null}
          {errors.password ? (
            <p
              id="reg-password-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          disabled={registerMutation.isPending}
          className="min-h-11 w-full gap-2 rounded-md bg-primary text-sm font-bold text-primary-foreground hover:bg-primary-hover"
        >
          {registerMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang tạo tài khoản…</span>
            </>
          ) : (
            <>
              <UserPlus className="size-4" aria-hidden="true" />
              <span>Tạo tài khoản &amp; tiếp tục thiết lập</span>
            </>
          )}
        </Button>
      </form>

      <div className="flex items-start gap-2 rounded-md border border-border-subtle bg-surface-subtle p-3 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-accent-ink" aria-hidden="true" />
        <span>
          Tài khoản <strong className="text-heading">Kiểm định QC/QA (factory_kcs)</strong>{" "}
          và <strong className="text-heading">Quản trị viên</strong> do quản trị
          hệ thống cấp trực tiếp để đảm bảo phân quyền theo đúng nhà máy.
        </span>
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Đã có tài khoản?{" "}
        <Link
          href="/login"
          className="font-bold text-primary hover:text-primary-hover hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
