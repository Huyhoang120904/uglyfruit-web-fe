import type { Metadata } from "next";
import { OrganizationProfile } from "@/app/(portal)/organization/_components/organization-profile";

export const metadata: Metadata = {
  title: "Hồ sơ tổ chức",
};

export default function OrganizationPage() {
  return <OrganizationProfile />;
}
