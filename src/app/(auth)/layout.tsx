import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck, ThermometerSnowflake } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-12">
      <aside className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:col-span-5 lg:flex">
        <Link href="/" className="flex items-center gap-3">
          <BrandMark size="lg" />
          <div>
            <p className="font-heading text-lg font-extrabold leading-tight text-white">
              UglyFruit Supply
            </p>
            <p className="text-xs font-medium text-sidebar-muted">
              Cold-Chain Wholesale QC Console
            </p>
          </div>
        </Link>

        <div className="space-y-5">
          <h2 className="font-heading text-3xl font-extrabold leading-tight tracking-[-0.02em] text-white">
            Một tài khoản, đúng quyền cho từng khâu thu mua &amp; kiểm định
          </h2>
          <p className="max-w-[44ch] text-sm leading-relaxed text-sidebar-foreground/85">
            Phiên đăng nhập được bảo vệ bằng cặp token JWT xoay vòng (HttpOnly
            cookie qua cổng BFF Next.js), ngăn hoàn toàn việc lộ token trên
            trình duyệt.
          </p>
          <div className="space-y-2.5 rounded-lg border border-sidebar-border bg-sidebar-card p-4 font-mono text-xs text-[#E0F2FE]">
            <p className="flex items-center gap-2 font-bold text-white">
              <ShieldCheck className="size-4 text-sidebar-muted" aria-hidden="true" />
              <span>Phân quyền 3 cổng vận hành</span>
            </p>
            <p>grower → Cổng Nhà vườn / HTX</p>
            <p>buyer → Cổng Nhà máy (giữ chỗ kg)</p>
            <p>qa_reviewer / admin → Cổng QA/QC (ký SHA-256)</p>
          </div>
        </div>

        <p className="flex items-center gap-2 font-mono text-xs text-sidebar-muted">
          <ThermometerSnowflake className="size-4" aria-hidden="true" />
          <span>Kho mát Xuân Lộc · 11,5°C · ≤ 36h</span>
        </p>
      </aside>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7"
      >
        <div className="mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark />
            <span className="font-heading text-base font-extrabold text-heading">
              UglyFruit Supply
            </span>
          </Link>
        </div>
        {children}
      </main>
    </div>
  );
}
