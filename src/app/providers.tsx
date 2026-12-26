"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getQueryClient } from "@/lib/query-client";
import { OpsUIStoreProvider } from "@/store/ops-ui-provider";

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <OpsUIStoreProvider>
          <TooltipProvider delayDuration={180}>
            {children}
            <Toaster theme="light" position="bottom-right" richColors />
          </TooltipProvider>
        </OpsUIStoreProvider>
        {process.env.NODE_ENV === "development" ? (
          <ReactQueryDevtools
            initialIsOpen={false}
            buttonPosition="bottom-right"
          />
        ) : null}
      </QueryClientProvider>
    </MotionConfig>
  );
}
