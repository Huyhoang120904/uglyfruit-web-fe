import type { Metadata } from "next";
import { GrowerPortal } from "@/app/(portal)/grower/_components/grower-portal";

export const metadata: Metadata = {
  title: "Cổng Nhà vườn / HTX",
};

export default function GrowerPage() {
  return <GrowerPortal />;
}
