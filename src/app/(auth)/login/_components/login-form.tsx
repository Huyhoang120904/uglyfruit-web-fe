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
import { canRoleAccessPath, defaultPortalForRole } from "@/lib/roles";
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

  async function onSubmit(values: LoginFormValues) {
    try {
      const user = await loginMutation.mutateAsync(values);
      if (!user.onboarding_completed) {
        router.replace("/onboarding");
        router.refresh();
        return;
      }
      const safeNext =
        nextParam &&
        nextParam.startsWith("/") &&
        !nextParam.startsWith("//") &&
        canRoleAccessPath(user.role, nextParam)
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
          Đăng nhập
        </h1>
        <p className="text-sm text-muted-foreground">
          Đăng nhập bằng email và mật khẩu tài khoản HTX, Kiểm định QC/QA hoặc
          Nhà máy.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="ten@donvi.vn"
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

      <p className="text-center text-sm text-muted-foreground">
        Chưa có tài khoản?{" "}
        <Link
          href="/register"
          className="font-bold text-primary hover:text-primary-hover hover:underline"
        >
          Đăng ký tài khoản HTX / Nhà máy
        </Link>
      </p>
    </div>
  );
}
