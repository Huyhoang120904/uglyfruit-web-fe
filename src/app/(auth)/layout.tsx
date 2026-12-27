import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck, Sprout, ClipboardCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-12">
      <aside className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:col-span-5 lg:flex">
        <Link
          href="/"
          className="flex items-center gap-3 text-xl font-extrabold text-white"
        >
          <BrandMark size="lg" />
          <span>UglyFruit Supply</span>
        </Link>

        <div className="space-y-6">
          <h2 className="font-heading text-4xl leading-tight font-extrabold text-white">
            HTX, QC/QA &amp;
            <br />
            <span className="text-sidebar-muted">Nhà máy chế biến.</span>
          </h2>
          <p className="max-w-sm text-base leading-relaxed text-sidebar-foreground/90">
            Cổng vận hành trực tiếp cho HTX khai báo lô xoài, bộ phận kiểm định
            QC/QA lập phiếu &amp; ký số SHA-256 và nhà máy chế biến tiếp nhận,
            giữ chỗ khối lượng theo dữ liệu thực tế.
          </p>

          <ul className="space-y-3 border-t border-sidebar-border pt-6 text-sm text-sidebar-foreground/90">
            <li className="flex items-start gap-2.5">
              <Sprout
                className="mt-0.5 size-4 shrink-0 text-sidebar-muted"
                aria-hidden="true"
              />
              <span>HTX &amp; nhà vườn khai báo lô xoài và điểm gom chuẩn hóa</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ClipboardCheck
                className="mt-0.5 size-4 shrink-0 text-sidebar-muted"
                aria-hidden="true"
              />
              <span>QC/QA lập phiếu phân loại append-only và ký niêm phong SHA-256</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-sidebar-muted"
                aria-hidden="true"
              />
              <span>Nhà máy chế biến theo dõi, lọc lô thực tế và giữ chỗ khối lượng</span>
            </li>
          </ul>
        </div>

        <Link
          href="/"
          className="text-sm font-medium text-sidebar-muted hover:text-white hover:underline"
        >
          ← Quay lại trang chủ
        </Link>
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
          <Link
            href="/"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Trang chủ
          </Link>
        </div>
        {children}
      </main>
    </div>
  );
}
