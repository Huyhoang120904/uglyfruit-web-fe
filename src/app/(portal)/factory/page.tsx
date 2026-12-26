import type { Metadata } from "next";
import { FactoryPortal } from "@/app/(portal)/factory/_components/factory-portal";

export const metadata: Metadata = {
  title: "Cổng Nhà máy chế biến",
};

export default function FactoryPage() {
  return <FactoryPortal />;
}
