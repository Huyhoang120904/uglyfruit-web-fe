import type { Metadata } from "next";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import { DemandsWorkbench } from "@/app/(portal)/factory/_components/demands-workbench";

export const metadata: Metadata = {
  title: "Nhu cầu & Smart Match",
};

export default function FactoryDemandsPreviewPage() {
  return (
    <>
      <MockPreviewBanner />
      <DemandsWorkbench />
    </>
  );
}
