import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { connection } from "next/server";
import { getQueryClient } from "@/lib/query-client";
import { fetchLandingSnapshot } from "@/app/_api";
import { landingKeys } from "@/app/_schemas";
import { LandingHeader } from "@/app/_components/landing-header";
import { HeroSection } from "@/app/_components/hero-section";
import { PortalShowcase } from "@/app/_components/portal-showcase";
import { GradingMechanism } from "@/app/_components/grading-mechanism";
import { LandingFooter } from "@/app/_components/landing-footer";
import { Skeleton } from "@/components/ui/skeleton";

async function PrefetchedHero() {
  await connection();
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({
    queryKey: landingKeys.snapshot(),
    queryFn: fetchLandingSnapshot,
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <HeroSection />
    </HydrationBoundary>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <LandingHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Suspense
          fallback={
            <div className="border-b border-border bg-card py-16">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <Skeleton className="h-72 w-full rounded-lg" />
              </div>
            </div>
          }
        >
          <PrefetchedHero />
        </Suspense>
        <PortalShowcase />
        <GradingMechanism />
      </main>
      <LandingFooter />
    </div>
  );
}
