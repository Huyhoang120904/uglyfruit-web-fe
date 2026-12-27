import type { Metadata } from "next";
import { CookieNotice } from "./_components/cookie-notice";
import { FloatingActions } from "./_components/floating-actions";
import { Source_Serif_4 } from "next/font/google";
import { LandingFrame } from "./_components/landing-frame";
import { Participants, Traceability, Questions } from "./_components/participants";
import { LandingHeader } from "./_components/landing-header";
import { MangoIntro } from "./_components/mango-intro";
import { MangoStory, JoinNetwork } from "./_components/mango-story";
import { LandingFooter } from "./_components/landing-footer";
import "./landing.css";

const editorial = Source_Serif_4({ subsets: ["latin", "vietnamese"], weight: ["500"], style: ["normal", "italic"], variable: "--font-editorial" });

const title = "UglyFruit Supply | Ghép chuyến xoài về nhà máy";
const description = "Các vựa cùng tuyến thuê chung xe chở xoài về xưởng. Mỗi vựa biết trước giờ lấy hàng và số tiền mình cần trả.";
const site = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
  : undefined);
const socialImage = {
  url: "/uglyfruit-harvest-v4.jpg",
  width: 1200,
  height: 630,
  alt: "UglyFruit Supply — Ghép chuyến xoài về xưởng. Nhiều vựa, một chuyến xe.",
};

export const metadata: Metadata = {
  ...(site && { metadataBase: new URL(site), alternates: { canonical: "/" } }),
  title: { absolute: title },
  description,
  icons: { icon: "/mango-logo.svg" },
  openGraph: {
    type: "website", locale: "vi_VN", siteName: "UglyFruit Supply",
    title, description, url: site, images: [socialImage],
  },
  twitter: { card: "summary_large_image", title, description, images: [socialImage] },
};

export default function HomePage() {
  return (
    <LandingFrame className={editorial.variable}>
      <LandingHeader />
      <main id="main-content" tabIndex={-1}>
        <MangoIntro />
        <Participants />
        <MangoStory />
        <Traceability />
        <Questions />
        <JoinNetwork />
      </main>
      <LandingFooter />
      <FloatingActions />
      <CookieNotice />
    </LandingFrame>
  );
}
