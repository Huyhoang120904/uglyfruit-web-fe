import type { Metadata } from "next";
import { OpenDemands } from "@/app/(portal)/grower/_components/open-demands";

export const metadata: Metadata = {
  title: "Nhu cầu nhà máy",
};

export default function GrowerDemandsPage() {
  return <OpenDemands />;
}
