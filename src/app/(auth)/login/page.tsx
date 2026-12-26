import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/app/(auth)/login/_components/login-form";

export const metadata: Metadata = {
  title: "Đăng nhập",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[520px] w-full max-w-md rounded-lg" />}>
      <LoginForm />
    </Suspense>
  );
}
