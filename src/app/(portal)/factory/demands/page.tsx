import type { Metadata } from "next";
import { DemandBoard } from "@/app/(portal)/factory/_components/demand-board";

export const metadata: Metadata = {
  title: "Nhu cầu thu mua",
};

export default function FactoryDemandsPage() {
  return <DemandBoard />;
}
