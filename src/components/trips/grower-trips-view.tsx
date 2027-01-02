"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useCurrentUser } from "@/app/(auth)/_queries";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/animate-ui/components/radix/tabs";
import { DemandPager } from "@/components/demand-card";
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import { GrowerTripCard } from "@/components/trips/grower-trip-card";
import { TRIP_PAGE_SIZE } from "@/components/trips/trip-api";
import { useGrowerTrips } from "@/components/trips/trip-queries";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeApiError } from "@/lib/api-error";
import {
  GROWER_TRIP_TAB_LABELS,
  GROWER_TRIP_TABS,
  type GrowerTripTab,
  type TripAudience,
} from "@/lib/trip-contract";

const EMPTY_COPY: Record<
  GrowerTripTab,
  { title: string; body: string; withAction?: boolean }
> = {
  waiting: {
    title: "Không có chuyến nào đang chờ",
    body: "Các chuyến đã đề xuất đang chờ nhà vườn tham gia xác nhận sẽ hiện tại đây.",
    withAction: true,
  },
  confirmed: {
    title: "Chưa có chuyến nào đã xác nhận",
    body: "Chuyến chuyển sang mục này khi tất cả nhà vườn trên chuyến cùng đồng ý.",
  },
  closed: {
    title: "Chưa có chuyến nào đã đóng",
    body: "Các chuyến bị từ chối, đã huỷ hoặc hết hạn đón hàng sẽ hiện tại đây.",
  },
};

function GrowerTripList({
  tab,
  audience,
}: {
  tab: GrowerTripTab;
  audience: Extract<TripAudience, "grower" | "observer">;
}) {
  const [page, setPage] = useState(1);
  const tripsQuery = useGrowerTrips(tab, page);
  const data = tripsQuery.data;

  // Thao tác xong có thể làm trang hiện tại rỗng: lùi về trang cuối còn dữ liệu.
  if (data && data.items.length === 0 && page > 1) {
    const lastPage = Math.max(1, Math.ceil(data.total / TRIP_PAGE_SIZE));
    setPage(Math.min(page - 1, lastPage));
  }

  if (tripsQuery.isLoading) {
    return (
      <div aria-busy="true" className="grid gap-3">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <InlineAlert
        tone="err"
        title="Không thể tải danh sách chuyến"
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => void tripsQuery.refetch()}
          >
            Thử lại
          </Button>
        }
      >
        {describeApiError(tripsQuery.error)}
      </InlineAlert>
    );
  }

  const empty = EMPTY_COPY[tab];

  return (
    <div className="flex flex-col gap-3">
      {data.items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            title={empty.title}
            action={
              empty.withAction ? (
                <Button asChild variant="outline">
                  <Link href="/consolidation">Mở ghép chuyến</Link>
                </Button>
              ) : undefined
            }
          >
            {empty.body}
          </EmptyState>
        </div>
      ) : (
        <ul className="grid gap-3">
          {data.items.map((trip) => (
            <li key={trip.id} className="flex min-w-0">
              <GrowerTripCard trip={trip} audience={audience} />
            </li>
          ))}
        </ul>
      )}

      <DemandPager
        label="Phân trang lịch ghép chuyến"
        page={page}
        pageSize={TRIP_PAGE_SIZE}
        total={data.total}
        onPageChange={setPage}
      />
    </div>
  );
}

export function GrowerTripsView() {
  const [tab, setTab] = useState<GrowerTripTab>("waiting");
  const { data: user } = useCurrentUser();
  const audience: Extract<TripAudience, "grower" | "observer"> =
    user?.role === "admin" ? "observer" : "grower";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-semibold text-heading">
            Lịch ghép chuyến &amp; Cước ước tính
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Chuyến chỉ được xác nhận khi tất cả nhà vườn có lô trên chuyến cùng
            đồng ý. Mức cước hiển thị là ước tính tham khảo theo lộ trình.
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-8.5 w-fit gap-1.5 rounded-md text-xs"
        >
          <Link href="/consolidation">
            Mở ghép chuyến
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as GrowerTripTab)}
        className="gap-3"
      >
        <TabsList
          aria-label="Nhóm chuyến theo trạng thái"
          className="w-full sm:w-fit"
        >
          {GROWER_TRIP_TABS.map((value) => (
            <TabsTrigger key={value} value={value} className="px-4 text-[13px]">
              {GROWER_TRIP_TAB_LABELS[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        {GROWER_TRIP_TABS.map((value) => (
          <TabsContent
            key={value}
            value={value}
            initial={false}
            transition={{ duration: 0.2 }}
          >
            {value === tab ? (
              <GrowerTripList tab={value} audience={audience} />
            ) : null}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
