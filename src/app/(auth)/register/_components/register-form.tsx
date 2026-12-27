"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Eye, EyeOff, Loader2 } from "lucide-react";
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
  if (!value) return { label: "", barClass: "bg-[#d5d7c7]", widthClass: "w-0" };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 1) {
    return { label: "Yếu", barClass: "bg-[#b83227]", widthClass: "w-1/4" };
  }
  if (score === 2) {
    return {
      label: "Trung bình",
      barClass: "bg-[#b78228]",
      widthClass: "w-2/4",
    };
  }
  if (score === 3) {
    return {
      label: "Khá mạnh",
      barClass: "bg-[#4f7748]",
      widthClass: "w-3/4",
    };
  }
  return { label: "Mạnh", barClass: "bg-[#1f3326]", widthClass: "w-full" };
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
    <div className="w-full space-y-6">
      <div>
        <h1 className="auth-heading text-[2rem] leading-[1.15] sm:text-[2.25rem]">
          Tạo tài khoản
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4e5b4e]">
          Hoàn tất thông tin cơ bản để mở hồ sơ vựa hoặc nhà máy ở bước sau.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <fieldset>
          <legend className="mb-1.5 block text-[13.5px] font-medium text-[#2c3a2f]">
            Vai trò tài khoản
          </legend>
          <div className="grid grid-cols-2 rounded-full border border-[#d5d7c7] bg-[#ebe8dc] p-1">
            {roles.map(({ value, label }) => (
              <label key={value} className="cursor-pointer">
                <input
                  type="radio"
                  value={value}
                  {...register("role")}
                  className="peer sr-only"
                />
                <span className="flex h-10 items-center justify-center rounded-full px-3 text-[14px] font-medium text-[#4e5b4e] transition-[background-color,color,box-shadow] duration-150 hover:text-[#1d2a20] peer-checked:bg-[#fffdf9] peer-checked:font-semibold peer-checked:text-[#1d2a20] peer-checked:shadow-[0_1px_3px_rgba(29,42,32,0.12)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1f3326]">
                  {label}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-[13px] leading-snug text-[#5d695c]">
            {isFactoryBuyer
              ? "Theo dõi lô xoài sẵn có và giữ chỗ khối lượng cho xưởng."
              : "Khai báo lô xoài và quản lý điểm gom của vựa hoặc HTX."}
          </p>
        </fieldset>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-name"
            className="block text-[13.5px] font-medium text-[#2c3a2f]"
          >
            {isFactoryBuyer
              ? "Họ tên người phụ trách thu mua"
              : "Họ tên chủ vựa / đại diện HTX"}
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            enterKeyHint="next"
            required
            placeholder={
              isFactoryBuyer ? "VD: Phạm Thu Hà" : "VD: Nguyễn Văn Bảy"
            }
            className="auth-input w-full px-3.5 text-[15px]"
            aria-invalid={errors.full_name ? "true" : "false"}
            aria-describedby={errors.full_name ? "reg-name-error" : undefined}
            {...register("full_name")}
          />
          {errors.full_name ? (
            <p
              id="reg-name-error"
              role="alert"
              className="text-[13px] font-medium text-[#991f17]"
            >
              {errors.full_name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-phone"
            className="block text-[13.5px] font-medium text-[#2c3a2f]"
          >
            Số điện thoại liên hệ{" "}
            <span className="font-normal text-[#5d695c]">(tùy chọn)</span>
          </label>
          <input
            id="reg-phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            enterKeyHint="next"
            placeholder="090x xxx xxx"
            className="auth-input w-full px-3.5 text-[15px] tabular-nums"
            aria-invalid={errors.phone ? "true" : "false"}
            aria-describedby={errors.phone ? "reg-phone-error" : undefined}
            {...register("phone")}
          />
          {errors.phone ? (
            <p
              id="reg-phone-error"
              role="alert"
              className="text-[13px] font-medium text-[#991f17]"
            >
              {errors.phone.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-email"
            className="block text-[13.5px] font-medium text-[#2c3a2f]"
          >
            Email đăng nhập
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            autoCapitalize="none"
            enterKeyHint="next"
            required
            placeholder="ten@donvi.vn"
            className="auth-input w-full px-3.5 text-[15px]"
            aria-invalid={errors.email ? "true" : "false"}
            aria-describedby={errors.email ? "reg-email-error" : undefined}
            {...register("email")}
          />
          {errors.email ? (
            <p
              id="reg-email-error"
              role="alert"
              className="text-[13px] font-medium text-[#991f17]"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-password"
            className="block text-[13.5px] font-medium text-[#2c3a2f]"
          >
            Mật khẩu (tối thiểu 8 ký tự)
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              enterKeyHint="done"
              required
              placeholder="Tạo mật khẩu an toàn"
              className="auth-input w-full pr-11 pl-3.5 text-[15px]"
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby={
                errors.password ? "reg-password-error" : undefined
              }
              {...register("password")}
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
          {watchedPassword ? (
            <div className="flex items-center gap-2 pt-0.5">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e3e0d3]">
                <div
                  className={`h-full transition-all duration-200 ${strength.barClass} ${strength.widthClass}`}
                />
              </div>
              <span className="text-xs font-medium text-[#4e5b4e]">
                {strength.label}
              </span>
            </div>
          ) : null}
          {errors.password ? (
            <p
              id="reg-password-error"
              role="alert"
              className="text-[13px] font-medium text-[#991f17]"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1f3326] px-6 text-[15px] font-semibold text-[#fffdf8] transition-[background-color,transform] duration-150 hover:bg-[#15241b] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
        >
          {registerMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang tạo tài khoản…</span>
            </>
          ) : (
            "Tạo tài khoản"
          )}
        </button>
      </form>

      <div className="border-t border-[#d5d7c7] pt-5">
        <p className="text-center text-[14.5px] text-[#4e5b4e]">
          Đã có tài khoản?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#1d2a20] underline decoration-[#b78228] decoration-[1.5px] underline-offset-4 transition-colors hover:text-[#121f17] hover:decoration-[#1d2a20]"
          >
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
