import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono, Source_Sans_3 } from "next/font/google";
import { Providers } from "@/app/providers";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

const sourceSans3 = Source_Sans_3({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-source-sans-3",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "UglyFruit Supply · Bàn điều hành thu mua & QA",
    template: "%s · UglyFruit Supply",
  },
  description:
    "Hệ thống quản lý lô xoài công nghiệp, Phiếu phân loại số, kiểm định QA và điều phối gom chuyến 2 tấn.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${sourceSans3.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full bg-background text-foreground">
        <a href="#main-content" className="skip-link">
          Bỏ qua đến nội dung chính
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
