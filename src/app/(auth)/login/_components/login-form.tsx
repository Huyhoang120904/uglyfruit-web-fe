"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { canRoleAccessPath, defaultPortalForRole } from "@/lib/roles";
import { loginFormSchema, type LoginFormValues } from "@/app/(auth)/_schemas";
import { useLogin } from "@/app/(auth)/_queries";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const emailParam = searchParams.get("email") ?? "";

  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [capsLockOn, setCapsLockOn] = useState(false);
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

  function handlePasswordKeyState(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLockOn(event.getModifierState("CapsLock"));
  }

  async function onSubmit(values: LoginFormValues) {
    setSubmitError(null);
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
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.",
      );
    }
  }

  return (
    <div className="w-full space-y-7">
      <div>
        <h1 className="auth-heading text-[2rem] leading-[1.15] sm:text-[2.25rem]">
          Đăng nhập
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4e5b4e] text-pretty">
          Nhập email và mật khẩu để vào cổng làm việc.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[10px] border border-[#e5b8ad] bg-[#fdf1ee] px-3.5 py-3 text-[13.5px] leading-snug text-[#8f2618]"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-[13.5px] font-medium text-[#2c3a2f]"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            inputMode="email"
            spellCheck={false}
            autoCapitalize="none"
            enterKeyHint="next"
            required
            placeholder="ten@donvi.vn"
            className="auth-input w-full px-3.5 text-[15px]"
            aria-invalid={errors.email ? "true" : "false"}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email", {
              onChange: () => setSubmitError(null),
            })}
          />
          {errors.email ? (
            <p
              id="login-email-error"
              role="alert"
              className="text-[13px] font-medium text-[#991f17]"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="login-password"
              className="block text-[13.5px] font-medium text-[#2c3a2f]"
            >
              Mật khẩu
            </label>
            {capsLockOn ? (
              <span className="text-xs font-medium text-[#8f6214]">
                Đang bật Caps Lock
              </span>
            ) : null}
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              enterKeyHint="done"
              required
              placeholder="Nhập mật khẩu"
              className="auth-input w-full pr-11 pl-3.5 text-[15px]"
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
              }
              onKeyUp={handlePasswordKeyState}
              onKeyDown={handlePasswordKeyState}
              {...register("password", {
                onChange: () => setSubmitError(null),
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#4e5b4e] transition-colors hover:bg-[#efede3] hover:text-[#1d2a20]"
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
              className="text-[13px] font-medium text-[#991f17]"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1f3326] px-6 text-[15px] font-semibold text-[#fffdf8] transition-[background-color,transform] duration-150 hover:bg-[#15241b] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loginMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang đăng nhập…</span>
            </>
          ) : (
            "Đăng nhập"
          )}
        </button>
      </form>

      <div className="border-t border-[#d5d7c7] pt-6">
        <p className="text-center text-[14.5px] text-[#4e5b4e]">
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#1d2a20] underline decoration-[#b78228] decoration-[1.5px] underline-offset-4 transition-colors hover:text-[#121f17] hover:decoration-[#1d2a20]"
          >
            Tạo tài khoản mới
          </Link>
        </p>
      </div>
    </div>
  );
}
