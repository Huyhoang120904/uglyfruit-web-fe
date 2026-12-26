import { Suspense } from "react";
import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { connection } from "next/server";
import { fetchLots } from "@/features/lots/api";
import { LotsWorkbench } from "@/features/lots/components/lots-workbench";
import { WorkbenchSkeleton } from "@/features/lots/components/workbench-skeleton";
import { lotKeys } from "@/features/lots/query-keys";
import { getQueryClient } from "@/lib/query-client";

export const metadata: Metadata = {
  title: "Lô xoài & Kiểm định QA",
};

async function PrefetchedLotsList() {
  await connection();
  const queryClient = getQueryClient();

  await queryClient.prefetchQuery({
    queryKey: lotKeys.list({}),
    queryFn: ({ signal }) => fetchLots({}, signal),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LotsWorkbench pageTitle="Danh sách lô xoài & Kiểm định QA" />
    </HydrationBoundary>
  );
}

export default function LotsPage() {
  return (
    <Suspense fallback={<WorkbenchSkeleton />}>
      <PrefetchedLotsList />
    </Suspense>
  );
}
