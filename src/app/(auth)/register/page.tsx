import { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterForm } from "@/app/(auth)/register/_components/register-form";

export const metadata: Metadata = {
  title: "Đăng ký",
};

function RegisterFallback() {
  return (
    <div className="w-full space-y-6" aria-hidden="true">
      <div className="space-y-2.5">
        <div className="h-9 w-48 animate-pulse rounded-md bg-[#e8e5d8]" />
        <div className="h-5 w-72 animate-pulse rounded-md bg-[#e8e5d8]" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="h-[72px] animate-pulse rounded-[10px] bg-[#e8e5d8]" />
        <div className="h-[72px] animate-pulse rounded-[10px] bg-[#e8e5d8]" />
      </div>
      <div className="space-y-4">
        <div className="h-12 w-full animate-pulse rounded-[10px] bg-[#e8e5d8]" />
        <div className="h-12 w-full animate-pulse rounded-[10px] bg-[#e8e5d8]" />
        <div className="h-12 w-full animate-pulse rounded-[10px] bg-[#e8e5d8]" />
        <div className="h-12 w-full animate-pulse rounded-[10px] bg-[#e8e5d8]" />
        <div className="h-12 w-full animate-pulse rounded-full bg-[#e8e5d8]" />
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterFallback />}>
      <RegisterForm />
    </Suspense>
  );
}
