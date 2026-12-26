import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export function LandingFooter() {
  return (
    <footer
      id="pham-vi-thi-diem"
      className="border-t border-border bg-sidebar text-sidebar-foreground"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-12 lg:px-8">
        <div className="space-y-3 md:col-span-6">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <span className="font-heading text-base font-extrabold text-white">
              UglyFruit Supply
            </span>
          </div>
          <p className="max-w-[54ch] text-sm leading-relaxed text-sidebar-foreground/85">
            Phạm vi thí điểm 90 ngày (giả định vận hành):{" "}
            <strong className="font-mono font-bold text-white">
              30 chuyến · 60 tấn · ≤ 120 km
            </strong>{" "}
            tại Đồng Nai và Tiền Giang về cụm nhà máy TP.HCM / Bình Dương.
          </p>
        </div>

        <div className="space-y-2 md:col-span-3">
          <p className="font-heading text-xs font-bold uppercase tracking-wider text-sidebar-muted">
            Truy cập nhanh
          </p>
          <ul className="space-y-1.5 text-sm">
            <li>
              <Link href="/grower" className="hover:text-white hover:underline">
                Cổng Nhà vườn / HTX
              </Link>
            </li>
            <li>
              <Link href="/factory" className="hover:text-white hover:underline">
                Cổng Nhà máy chế biến
              </Link>
            </li>
            <li>
              <Link href="/qa" className="hover:text-white hover:underline">
                Cổng Kiểm định QA/QC
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 md:col-span-3">
          <p className="font-heading text-xs font-bold uppercase tracking-wider text-sidebar-muted">
            Tài khoản
          </p>
          <ul className="space-y-1.5 text-sm">
            <li>
              <Link href="/login" className="hover:text-white hover:underline">
                Đăng nhập
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-white hover:underline">
                Tạo tài khoản mới
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
