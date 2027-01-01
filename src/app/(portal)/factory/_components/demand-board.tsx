"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Loader2, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";
import { DemandCard, DemandPager } from "@/components/demand-card";
import { FilterSelect } from "@/components/filter-select";
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeApiError } from "@/lib/api-error";
import { DEMAND_PAGE_SIZE, type DemandFilters } from "@/app/(portal)/factory/_api";
import {
  useChangeDemandStatus,
  useFactoryDemands,
} from "@/app/(portal)/factory/_queries";
import {
  CULTIVAR_LABELS,
  DEMAND_STATUS_LABELS,
  type DemandRead,
} from "@/app/(portal)/factory/_schemas";
import { DemandFormDialog } from "@/app/(portal)/factory/_components/demand-form-dialog";

type StatusAction = "close" | "cancel";

const ACTION_COPY: Record<
  StatusAction,
  { title: string; description: string; confirm: string }
> = {
  close: {
    title: "Đóng nhu cầu",
    description:
      "Nhà vườn sẽ không còn thấy nhu cầu này. Không thể mở lại sau khi đóng.",
    confirm: "Đóng nhu cầu",
  },
  cancel: {
    title: "Huỷ nhu cầu",
    description:
      "Dùng khi xưởng không thu mua nữa. Nhà vườn sẽ không còn thấy nhu cầu này và không thể mở lại.",
    confirm: "Huỷ nhu cầu",
  },
};

export function DemandBoard() {
  const [filters, setFilters] = useState<DemandFilters>({
    status: "",
    cultivar: "",
    page: 1,
  });
  const isFiltered = Boolean(filters.status || filters.cultivar);
  const [form, setForm] = useState<{
    open: boolean;
    demand: DemandRead | null;
    repostFrom: DemandRead | null;
  }>({ open: false, demand: null, repostFrom: null });
  const [confirm, setConfirm] = useState<{
    open: boolean;
    demand: DemandRead | null;
    action: StatusAction;
  }>({ open: false, demand: null, action: "close" });

  const demandsQuery = useFactoryDemands(filters);
  const statusMutation = useChangeDemandStatus();

  const demands = demandsQuery.data?.items ?? [];
  const copy = ACTION_COPY[confirm.action];

  function closeConfirm() {
    setConfirm((current) => ({ ...current, open: false }));
  }

  function handleConfirm() {
    if (!confirm.demand) return;
    // Thành công hay thất bại đều đóng hộp thoại; lỗi hiện qua toast và danh sách tải lại.
    statusMutation.mutate(
      { demandId: confirm.demand.id, action: confirm.action },
      { onSettled: closeConfirm },
    );
  }

  const createButton = (
    <Button
      type="button"
      onClick={() => setForm({ open: true, demand: null, repostFrom: null })}
      className="h-8.5 gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
    >
      <Plus className="size-3.5" aria-hidden="true" />
      <span>Đăng nhu cầu</span>
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <p className="text-[13px] text-muted-foreground">
            Chức năng gợi ý lô cho nhu cầu chưa được kết nối.
          </p>
          <Link
            href="/factory/demands/preview"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <span>Xem bản mô phỏng</span>
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
        {createButton}
      </div>

      <div className="flex flex-wrap gap-2">
        <FilterSelect
          label="Lọc theo trạng thái"
          allLabel="Mọi trạng thái"
          options={DEMAND_STATUS_LABELS}
          value={filters.status}
          onChange={(status) => setFilters({ ...filters, status, page: 1 })}
        />
        <FilterSelect
          label="Lọc theo giống xoài"
          allLabel="Mọi giống"
          options={CULTIVAR_LABELS}
          value={filters.cultivar}
          onChange={(cultivar) => setFilters({ ...filters, cultivar, page: 1 })}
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
          title="Không thể tải danh sách nhu cầu"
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
          <EmptyState
            title={isFiltered ? "Không có nhu cầu phù hợp" : "Chưa có nhu cầu nào"}
          >
            {isFiltered
              ? "Thử trạng thái hoặc giống khác."
              : "Bấm “Đăng nhu cầu” để nhà vườn biết xưởng đang cần gì."}
          </EmptyState>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {demands.map((demand) => (
            <li key={demand.id} className="flex min-w-0 *:w-full">
              <DemandCard
                demand={demand}
                actions={
                  demand.status === "open" ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setForm({ open: true, demand, repostFrom: null })}
                      >
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          setConfirm({ open: true, demand, action: "close" })
                        }
                      >
                        Đóng
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        onClick={() =>
                          setConfirm({ open: true, demand, action: "cancel" })
                        }
                      >
                        Huỷ nhu cầu
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setForm({ open: true, demand: null, repostFrom: demand })
                      }
                    >
                      Đăng lại
                    </Button>
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}

      {demandsQuery.data ? (
        <DemandPager
          page={filters.page}
          pageSize={DEMAND_PAGE_SIZE}
          total={demandsQuery.data.total}
          onPageChange={(page) => setFilters({ ...filters, page })}
        />
      ) : null}

      <DemandFormDialog
        open={form.open}
        demand={form.demand}
        repostFrom={form.repostFrom}
        onClose={() => setForm((current) => ({ ...current, open: false }))}
      />

      <Dialog open={confirm.open} onOpenChange={(open) => !open && closeConfirm()}>
        <DialogContent className="max-w-md rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold text-heading">
              {copy.title} {confirm.demand?.demand_code}?
            </DialogTitle>
            <DialogDescription className="text-xs">
              {copy.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-md px-4 text-[13px]"
              onClick={closeConfirm}
              disabled={statusMutation.isPending}
            >
              Quay lại
            </Button>
            <Button
              type="button"
              variant={confirm.action === "cancel" ? "destructive" : "default"}
              className="h-9 min-w-32 gap-1.5 rounded-md px-4 text-[13px] font-medium"
              onClick={handleConfirm}
              disabled={statusMutation.isPending}
            >
              {statusMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{copy.confirm}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
