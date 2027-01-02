"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { DemandCard, DemandPager } from "@/components/demand-card";
import { FilterSelect } from "@/components/filter-select";
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";
import { LotMatchList } from "@/components/offers/lot-match-list";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeApiError } from "@/lib/api-error";
import { canRoleSendOffer } from "@/lib/roles";
import { useCurrentUser } from "@/app/(auth)/_queries";
import {
  CULTIVAR_LABELS,
  type Cultivar,
  type DemandRead,
} from "@/app/(portal)/grower/_schemas";
import { OPEN_DEMAND_PAGE_SIZE } from "@/app/(portal)/grower/_api";
import { useOpenDemands } from "@/app/(portal)/grower/_queries";

export function OpenDemands() {
  const [page, setPage] = useState(1);
  const [cultivar, setCultivar] = useState<Cultivar | "">("");
  const [offering, setOffering] = useState<{
    open: boolean;
    demand: DemandRead | null;
  }>({ open: false, demand: null });
  const { data: user } = useCurrentUser();
  const demandsQuery = useOpenDemands(page, cultivar);
  const demands = demandsQuery.data?.items ?? [];
  const offerLabel = canRoleSendOffer(user?.role, "grower")
    ? "Chào lô"
    : "Xem lô phù hợp";

  function closeOffering() {
    setOffering((current) => ({ ...current, open: false }));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-muted-foreground">
          Các nhu cầu nhà máy đang mở, ngày nhận gần nhất xếp trước. Chào nguyên
          lô, xưởng là bên chốt cuối cùng.
        </p>
        <Button
          asChild
          className="h-8.5 gap-1.5 self-start rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Link href="/grower">
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Khai báo lô</span>
          </Link>
        </Button>
      </div>

      <div className="self-start">
        <FilterSelect
          label="Lọc theo giống xoài"
          allLabel="Mọi giống"
          options={CULTIVAR_LABELS}
          value={cultivar}
          onChange={(next) => {
            setCultivar(next);
            setPage(1);
          }}
        />
      </div>

      {demandsQuery.isLoading ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
        </div>
      ) : demandsQuery.isError ? (
        <InlineAlert
          tone="err"
          title="Không thể tải nhu cầu"
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => void demandsQuery.refetch()}
            >
              Thử lại
            </Button>
          }
        >
          {describeApiError(demandsQuery.error)}
        </InlineAlert>
      ) : demands.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState title="Chưa có nhu cầu nào đang mở">
            Khi nhà máy đăng nhu cầu mới, bạn sẽ thấy ở đây.
          </EmptyState>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {demands.map((demand) => (
            <li key={demand.id} className="flex min-w-0 *:w-full">
              <DemandCard
                demand={demand}
                actions={
                  demand.status === "open" && !demand.is_expired ? (
                    <Button
                      type="button"
                      aria-label={`${offerLabel} cho nhu cầu ${demand.demand_code}`}
                      onClick={() => setOffering({ open: true, demand })}
                    >
                      {offerLabel}
                    </Button>
                  ) : null
                }
              />
            </li>
          ))}
        </ul>
      )}

      {demandsQuery.data ? (
        <DemandPager
          page={page}
          pageSize={OPEN_DEMAND_PAGE_SIZE}
          total={demandsQuery.data.total}
          onPageChange={setPage}
        />
      ) : null}

      <Dialog
        open={offering.open}
        onOpenChange={(open) => !open && closeOffering()}
      >
        <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-5">
          {offering.demand ? (
            <>
              <DialogHeader className="px-6">
                <DialogTitle className="font-heading text-base font-semibold text-heading">
                  Lô phù hợp cho {offering.demand.demand_code}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {offering.demand.factory_name} lấy nguyên lô theo giá của nhu
                  cầu. Gửi chào xong, xưởng là bên chốt.
                </DialogDescription>
              </DialogHeader>
              <LotMatchList demand={offering.demand} side="grower" />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
