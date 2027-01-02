"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/animate-ui/components/radix/sheet";
import { LotMatchList } from "@/components/offers/lot-match-list";
import type { DemandRead } from "@/app/(portal)/factory/_schemas";

export function MatchingLotsSheet({
  open,
  demand,
  onClose,
}: {
  open: boolean;
  /** Giữ lại sau khi đóng để nội dung không biến mất giữa hiệu ứng. */
  demand: DemandRead | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="w-full overflow-y-auto bg-card p-4 sm:max-w-lg sm:p-5">
        {demand ? (
          <>
            <SheetHeader className="p-0 pr-6">
              <SheetTitle className="font-heading text-base font-semibold text-heading">
                Lô phù hợp cho {demand.demand_code}
              </SheetTitle>
              <SheetDescription className="text-xs">
                Mời nhà vườn chào nguyên lô. Nhà vườn nhận lời rồi xưởng mới
                chốt.
              </SheetDescription>
            </SheetHeader>
            <LotMatchList demand={demand} side="factory" />
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
