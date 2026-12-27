import type { ReactNode } from "react";
import { ConsolidationTopBar } from "@/app/(consolidation)/_components/consolidation-top-bar";

export default function ConsolidationLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-background lg:h-[100dvh] lg:overflow-hidden">
      <ConsolidationTopBar />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-0 w-full flex-1 flex-col lg:overflow-hidden"
      >
        {children}
      </main>
    </div>
  );
}
