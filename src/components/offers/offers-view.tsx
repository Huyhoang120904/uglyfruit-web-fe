"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/animate-ui/components/radix/tabs";
import { DemandPager } from "@/components/demand-card";
import { EmptyState } from "@/components/empty-state";
import { InlineAlert } from "@/components/inline-alert";
import { OFFER_PAGE_SIZE } from "@/components/offers/offer-api";
import { OfferCard } from "@/components/offers/offer-card";
import { useOffers } from "@/components/offers/offer-queries";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeApiError } from "@/lib/api-error";
import {
  OFFER_GROUP_LABELS,
  OFFER_GROUPS,
  type OfferAudience,
  type OfferGroup,
} from "@/lib/offer-contract";
import { useCurrentUser } from "@/app/(auth)/_queries";

type Side = "grower" | "factory";

const INTRO: Record<Side, string> = {
  grower:
    "Lời mời của xưởng và lời chào của bạn. Xưởng luôn là bên chốt cuối cùng, và lấy nguyên lô.",
  factory:
    "Lời chào của nhà vườn và lời mời của xưởng. Chốt là lấy nguyên lô và không thể hoàn tác.",
};

const OPEN_EMPTY: Record<
  Side,
  { body: string; href: string; action: string }
> = {
  grower: {
    body: "Chào lô cho một nhu cầu đang mở, hoặc chờ xưởng mời.",
    href: "/grower/demands",
    action: "Xem nhu cầu",
  },
  factory: {
    body: "Mở một nhu cầu rồi bấm “Lô phù hợp” để mời nhà vườn.",
    href: "/factory/demands",
    action: "Xem nhu cầu",
  },
};

const OTHER_EMPTY: Record<Exclude<OfferGroup, "open">, string> = {
  confirmed: "Lô được xưởng chốt sẽ hiện ở đây.",
  closed: "Đề nghị bị từ chối, rút lại, hết hạn hoặc tự huỷ sẽ hiện ở đây.",
};

function OfferList({
  group,
  side,
  audience,
}: {
  group: OfferGroup;
  side: Side;
  audience: OfferAudience;
}) {
  const [page, setPage] = useState(1);
  const offersQuery = useOffers(group, page);
  const data = offersQuery.data;

  // Thao tác xong có thể làm trang hiện tại rỗng: lùi về trang cuối còn dữ liệu.
  if (data && data.items.length === 0 && page > 1) {
    // Luôn giảm trang, để không lặp vô hạn nếu `total` lệch với danh sách.
    const lastPage = Math.max(1, Math.ceil(data.total / OFFER_PAGE_SIZE));
    setPage(Math.min(page - 1, lastPage));
  }

  if (offersQuery.isLoading) {
    return (
      <div aria-busy="true" className="grid gap-3 lg:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <InlineAlert
        tone="err"
        title="Không thể tải danh sách chào lô"
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => void offersQuery.refetch()}
          >
            Thử lại
          </Button>
        }
      >
        {describeApiError(offersQuery.error)}
      </InlineAlert>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {data.items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          {group === "open" ? (
            <EmptyState
              title="Không có đề nghị nào đang chờ"
              action={
                <Button asChild variant="outline">
                  <Link href={OPEN_EMPTY[side].href}>
                    {OPEN_EMPTY[side].action}
                  </Link>
                </Button>
              }
            >
              {OPEN_EMPTY[side].body}
            </EmptyState>
          ) : (
            <EmptyState
              title={
                group === "confirmed"
                  ? "Chưa có lô nào được chốt"
                  : "Chưa có đề nghị nào đã đóng"
              }
            >
              {OTHER_EMPTY[group]}
            </EmptyState>
          )}
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {data.items.map((offer) => (
            <li key={offer.id} className="flex min-w-0">
              <OfferCard offer={offer} audience={audience} />
            </li>
          ))}
        </ul>
      )}

      <DemandPager
        label="Phân trang chào lô"
        page={page}
        pageSize={OFFER_PAGE_SIZE}
        total={data.total}
        onPageChange={setPage}
      />
    </div>
  );
}

/** Trang chào lô dùng chung cho vựa và xưởng. */
export function OffersView({ side }: { side: Side }) {
  const [group, setGroup] = useState<OfferGroup>("open");
  const { data: user } = useCurrentUser();
  const audience: OfferAudience = user?.role === "admin" ? "observer" : side;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-muted-foreground">{INTRO[side]}</p>

      <Tabs
        value={group}
        onValueChange={(value) => setGroup(value as OfferGroup)}
        className="gap-3"
      >
        <TabsList
          aria-label="Nhóm chào lô theo trạng thái"
          className="w-full sm:w-fit"
        >
          {OFFER_GROUPS.map((value) => (
            <TabsTrigger key={value} value={value} className="px-4 text-[13px]">
              {OFFER_GROUP_LABELS[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        {OFFER_GROUPS.map((value) => (
          <TabsContent
            key={value}
            value={value}
            initial={false}
            transition={{ duration: 0.2 }}
          >
            {value === group ? (
              <OfferList group={value} side={side} audience={audience} />
            ) : null}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
