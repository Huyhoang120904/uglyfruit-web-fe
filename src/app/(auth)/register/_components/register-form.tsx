"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { defaultPortalForRole } from "@/lib/roles";
import {
  registerFormSchema,
  type RegisterFormValues,
  type RegisterRole,
} from "@/app/(auth)/_schemas";
import { useRegister } from "@/app/(auth)/_queries";

export function RegisterForm() {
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
      email: "",
      password: "",
      role: "grower",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    try {
      const user = await registerMutation.mutateAsync(values);
      router.replace(defaultPortalForRole(user.role));
      router.refresh();
    } catch {
      // Lỗi đã hiển thị qua toast
    }
  }

  return (
    <div className="w-full max-w-md space-y-6 rounded-lg border border-border bg-card p-6 sm:p-8">
      <div className="space-y-1.5">
        <h1 className="font-heading text-2xl font-extrabold tracking-[-0.02em] text-heading">
          Đăng ký tài khoản vận hành
        </h1>
        <p className="text-sm text-muted-foreground">
          Chọn đúng vai trò để hệ thống mở ngay cổng làm việc tương ứng sau khi
          tạo tài khoản.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="reg-name">Họ tên / Tên hợp tác xã / Nhà máy</Label>
          <Input
            id="reg-name"
            autoComplete="name"
            placeholder="Ví dụ: HTX Xoài Cái Bè"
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
          <Label htmlFor="reg-email">Email</Label>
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
          <Label htmlFor="reg-role">Vai trò cổng vận hành</Label>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => field.onChange(value as RegisterRole)}
              >
                <SelectTrigger id="reg-role" className="min-h-11 w-full rounded-md">
                  <SelectValue placeholder="Chọn vai trò" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="grower">
                    Nhà vườn / HTX (Tạo lô &amp; theo dõi QA)
                  </SelectItem>
                  <SelectItem value="buyer">
                    Nhà máy chế biến (Soi spec &amp; giữ chỗ kg)
                  </SelectItem>
                  <SelectItem value="qa_reviewer">
                    Kiểm định QA/QC (Lập phiếu &amp; ký SHA-256)
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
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
              <span>Tạo tài khoản &amp; đăng nhập</span>
            </>
          )}
        </Button>
      </form>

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
