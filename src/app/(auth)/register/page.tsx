import { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterForm } from "@/app/(auth)/register/_components/register-form";

export const metadata: Metadata = {
  title: "Đăng ký",
};

export default function RegisterPage() {
  return <Suspense fallback={<p>Đang mở đăng ký…</p>}><RegisterForm /></Suspense>;
}
