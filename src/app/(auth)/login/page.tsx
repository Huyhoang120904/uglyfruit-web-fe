import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/app/(auth)/login/_components/login-form";

export const metadata: Metadata = {
  title: "Đăng nhập",
};

function LoginFallback() {
  return (
    <div className="w-full space-y-7" aria-hidden="true">
      <div className="space-y-2.5">
        <div className="h-9 w-40 animate-pulse rounded-md bg-[#e8e5d8]" />
        <div className="h-5 w-72 animate-pulse rounded-md bg-[#e8e5d8]" />
      </div>
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="h-4 w-12 animate-pulse rounded bg-[#e8e5d8]" />
          <div className="h-12 w-full animate-pulse rounded-[10px] bg-[#e8e5d8]" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-20 animate-pulse rounded bg-[#e8e5d8]" />
          <div className="h-12 w-full animate-pulse rounded-[10px] bg-[#e8e5d8]" />
        </div>
        <div className="h-12 w-full animate-pulse rounded-full bg-[#e8e5d8]" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  );
}
