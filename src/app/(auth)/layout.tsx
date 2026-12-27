import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Source_Serif_4 } from "next/font/google";
import { AuthGuard } from "@/components/auth-guard";
import { BrandMark } from "@/components/brand-mark";
import "./auth.css";

const editorial = Source_Serif_4({
  subsets: ["latin", "vietnamese"],
  weight: ["500"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
});

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`auth-shell ${editorial.variable} grid min-h-svh grid-cols-1 lg:grid-cols-[minmax(420px,46%)_1fr]`}
    >
      <aside className="relative hidden overflow-hidden bg-[#19261e] text-[#fffdf6] lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <Image
          src="/cai-be.jpg"
          alt="Chuyển sọt trái cây tại chợ nổi Cái Bè, Tiền Giang"
          fill
          priority
          sizes="(min-width: 1024px) 46vw, 0px"
          className="object-cover object-[58%_30%]"
        />
        <div aria-hidden="true" className="auth-photo-scrim absolute inset-0" />

        <Link
          href="/"
          className="relative z-10 inline-flex w-fit items-center gap-2.5 text-[21px] font-extrabold tracking-[-0.04em] text-[#fffdf6]"
        >
          <BrandMark size="md" />
          <span>
            UglyFruit
            <span className="ml-1 font-normal text-[#e5e9da]">Supply</span>
          </span>
        </Link>

        <div className="relative z-10 space-y-5">
          <p className="font-[family-name:var(--font-editorial)] text-[clamp(2rem,2.7vw,2.65rem)] leading-[1.15] font-medium tracking-[-0.03em] text-[#fffdf6] text-balance">
            Mỗi chuyến xoài,
            <br />
            <em className="italic text-[#ffe1a2]">rõ từ lúc rời vựa.</em>
          </p>

          <div className="flex items-center justify-between gap-4 border-t border-white/25 pt-4 text-[13px] text-[#e5e9da]">
            <span>Đồng Nai · Tiền Giang · TP.HCM</span>
            <Link
              href="/"
              className="font-medium text-[#fffdf6] transition-colors hover:text-[#ffe1a2]"
            >
              ← Về trang chủ
            </Link>
          </div>
        </div>
      </aside>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-svh flex-col px-6 py-6 sm:px-10 lg:px-16 xl:px-20"
      >
        <div className="flex items-center justify-between lg:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[17px] font-extrabold tracking-[-0.035em] text-[#1d2a20]"
          >
            <BrandMark size="sm" />
            <span>
              UglyFruit
              <span className="ml-1 font-normal text-[#4e5b4e]">Supply</span>
            </span>
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-[#4e5b4e] transition-colors hover:text-[#1d2a20]"
          >
            ← Trang chủ
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-start pt-10 pb-8 sm:justify-center sm:pt-0 lg:pb-12">
          <AuthGuard mode="guest">{children}</AuthGuard>
        </div>
      </main>
    </div>
  );
}
