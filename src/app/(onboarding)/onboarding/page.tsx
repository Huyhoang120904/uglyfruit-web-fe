import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { OnboardingShell } from "@/app/(onboarding)/onboarding/_components/onboarding-shell";

export const metadata: Metadata = {
  title: "Thiết lập hồ sơ đơn vị",
};

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-[460px] w-full rounded-lg" />
        </div>
      }
    >
      <OnboardingShell />
    </Suspense>
  );
}
