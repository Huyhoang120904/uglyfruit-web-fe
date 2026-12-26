import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { connection } from "next/server";
import { fetchLots } from "@/features/lots/api";
import { LotsWorkbench } from "@/features/lots/components/lots-workbench";
import { WorkbenchSkeleton } from "@/features/lots/components/workbench-skeleton";
import { lotKeys } from "@/features/lots/query-keys";
import { getQueryClient } from "@/lib/query-client";

async function PrefetchedLotsWorkbench({ pageTitle }: { pageTitle?: string }) {
  await connection();
  const queryClient = getQueryClient();

  await queryClient.prefetchQuery({
    queryKey: lotKeys.list({}),
    queryFn: ({ signal }) => fetchLots({}, signal),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LotsWorkbench pageTitle={pageTitle} />
    </HydrationBoundary>
  );
}

export default function OpsHomePage() {
  return (
    <Suspense fallback={<WorkbenchSkeleton />}>
      <PrefetchedLotsWorkbench />
    </Suspense>
  );
}
