"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEMO_ACCOUNTS, defaultPortalForRole, ROLE_LABELS } from "@/lib/roles";
import { loginFormSchema, type LoginFormValues } from "@/app/(auth)/_schemas";
import { useLogin } from "@/app/(auth)/_queries";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const emailParam = searchParams.get("email") ?? "";

  const [showPassword, setShowPassword] = useState(false);
  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      email: emailParam,
      password: "",
    },
  });

  function fillDemo(email: string, password: string) {
    setValue("email", email, { shouldValidate: true, shouldDirty: true });
    setValue("password", password, { shouldValidate: true, shouldDirty: true });
  }

  async function onSubmit(values: LoginFormValues) {
    try {
      const user = await loginMutation.mutateAsync(values);
      const safeNext =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : defaultPortalForRole(user.role);
      router.replace(safeNext);
      router.refresh();
    } catch {
      // Lỗi đã hiển thị qua toast
    }
  }

  return (
    <div className="w-full max-w-md space-y-6 rounded-lg border border-border bg-card p-6 sm:p-8">
      <div className="space-y-1.5">
        <h1 className="font-heading text-2xl font-extrabold tracking-[-0.02em] text-heading">
          Đăng nhập bàn điều hành
        </h1>
        <p className="text-sm text-muted-foreground">
          Sử dụng tài khoản UglyFruit hoặc chọn nhanh tài khoản thí điểm bên
          dưới.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="ten@uglyfruit.vn"
            className="min-h-11 rounded-md"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
          {errors.email ? (
            <p
              id="login-email-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="login-password">Mật khẩu</Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              className="min-h-11 rounded-md pr-11"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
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
          {errors.password ? (
            <p
              id="login-password-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          disabled={loginMutation.isPending}
          className="min-h-11 w-full gap-2 rounded-md bg-primary text-sm font-bold text-primary-foreground hover:bg-primary-hover"
        >
          {loginMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang xác thực…</span>
            </>
          ) : (
            <>
              <LogIn className="size-4" aria-hidden="true" />
              <span>Đăng nhập</span>
            </>
          )}
        </Button>
      </form>

      <div className="space-y-2.5 border-t border-border-subtle pt-4">
        <p className="text-xs font-semibold text-muted-foreground">
          Điền nhanh tài khoản demo (mật khẩu:{" "}
          <span className="font-mono font-bold text-heading">
            UglyFruit@2027
          </span>
          )
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => fillDemo(acc.email, acc.password)}
              className="flex flex-col items-start rounded-md border border-border bg-surface-subtle px-3 py-2 text-left transition-colors hover:border-primary hover:bg-accent-soft"
            >
              <span className="text-xs font-bold text-heading">
                {ROLE_LABELS[acc.role]}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {acc.email}
              </span>
              <span className="mt-0.5 text-[11px] text-accent-ink">
                {acc.hint}
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Chưa có tài khoản?{" "}
        <Link
          href="/register"
          className="font-bold text-primary hover:text-primary-hover hover:underline"
        >
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}
