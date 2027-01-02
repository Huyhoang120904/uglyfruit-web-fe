import type { Metadata } from "next";
import { GrowerTripsView } from "@/components/trips/grower-trips-view";

export const metadata: Metadata = {
  title: "Lịch ghép chuyến & Cước",
};

export default function GrowerTripsPage() {
  return <GrowerTripsView />;
}
