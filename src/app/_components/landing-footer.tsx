import Link from "next/link";
import { ArrowUp, Plus } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

const columns = [
  ["Dịch vụ", [["Ghép chuyến", "#quy-trinh"], ["Chia cước", "#chia-cuoc"], ["Truy xuất lô", "#truy-xuat"]]],
  ["Cổng vận hành", [["Vựa và hợp tác xã", "/grower"], ["Nhà máy chế biến", "/factory"], ["Kiểm soát chất lượng", "/qa"]]],
  ["Hỗ trợ", [["Câu hỏi thường gặp", "#hoi-dap"], ["Đăng nhập", "/login"], ["Tạo tài khoản", "/register"]]],
] as const;

export function LandingFooter() {
  return (
    <footer className="market-footer">
      <div className="footer-directory">
        <div>
          <a className="market-logo" href="#main-content">
            <BrandMark size="lg" loading="eager" /> UglyFruit<span>Supply</span>
          </a>
          <p>Ghép chuyến xoài từ vựa đến nhà máy, chia cước theo từng lô hàng.</p>
        </div>
        {columns.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h3>{title}</h3>
            {links.map(([label, href]) => href.startsWith("#")
              ? <a key={href} href={href}>{label}</a>
              : <Link key={href} href={href}>{label}</Link>)}
          </nav>
        ))}
      </div>
      <div className="footer-base">
        <span>© UglyFruit Supply</span>
        <details>
          <summary>Nguồn ảnh <Plus size={15} aria-hidden="true" /></summary>
          <p>Ảnh nền hero từ Wikimedia Commons ·{" "}
        <a className="underline" href="https://commons.wikimedia.org/wiki/File:Vietnam_08_-_108_-_Cai_Be_floating_market_(3185877450).jpg">Cái Bè, McKay Savage</a>{" "}
        (<a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>). Các cụm xoài tách nền WebP trong suốt được tạo riêng cho UglyFruit Supply.</p>
        </details>
        <a href="#main-content">Về đầu trang <ArrowUp size={17} aria-hidden="true" /></a>
      </div>
    </footer>
  );
}
