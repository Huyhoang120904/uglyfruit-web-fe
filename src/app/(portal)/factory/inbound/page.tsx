import type { Metadata } from "next";
import { FactoryInboundView } from "@/components/trips/factory-inbound-view";

export const metadata: Metadata = {
  title: "Lịch xe về cổng",
};

export default function FactoryInboundPage() {
  return <FactoryInboundView />;
}
