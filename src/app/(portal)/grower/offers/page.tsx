import type { Metadata } from "next";
import { OffersView } from "@/components/offers/offers-view";

export const metadata: Metadata = {
  title: "Chào giá nguyên lô",
};

export default function GrowerOffersPage() {
  return <OffersView side="grower" />;
}
