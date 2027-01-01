import { fetchClient } from "@/lib/fetch-client";
import {
  lotMatchesSchema,
  offerReadSchema,
  paginatedOffersSchema,
  type LotMatch,
  type OfferAction,
  type OfferGroup,
  type OfferRead,
  type PaginatedOffers,
} from "@/lib/offer-contract";

export const OFFER_PAGE_SIZE = 20;

export async function fetchOffers(
  group: OfferGroup,
  page: number,
  signal?: AbortSignal,
  pageSize = OFFER_PAGE_SIZE,
): Promise<PaginatedOffers> {
  const raw = await fetchClient.get<unknown>("/offers", {
    query: { group, page, page_size: pageSize },
    signal,
    cache: "no-store",
  });
  return paginatedOffersSchema.parse(raw);
}

/** Mọi đề nghị đang mở; API không lọc theo chất lượng nên phải lấy hết rồi lọc. */
export async function fetchAllOpenOffers(
  signal?: AbortSignal,
): Promise<OfferRead[]> {
  const offers: OfferRead[] = [];
  for (let page = 1; ; page += 1) {
    const batch = await fetchOffers("open", page, signal, 100);
    offers.push(...batch.items);
    if (batch.items.length === 0 || offers.length >= batch.total) return offers;
  }
}

export async function fetchDemandMatches(
  demandId: string,
  signal?: AbortSignal,
): Promise<LotMatch[]> {
  const raw = await fetchClient.get<unknown>(
    `/demands/${encodeURIComponent(demandId)}/matches`,
    { signal, cache: "no-store" },
  );
  return lotMatchesSchema.parse(raw);
}

export async function createOffer(payload: {
  demand_id: string;
  lot_id: string;
}): Promise<OfferRead> {
  const raw = await fetchClient.post<unknown>("/offers", payload);
  return offerReadSchema.parse(raw);
}

export async function runOfferAction(
  offerId: string,
  action: OfferAction,
): Promise<OfferRead> {
  const raw = await fetchClient.post<unknown>(
    `/offers/${encodeURIComponent(offerId)}/${action}`,
  );
  return offerReadSchema.parse(raw);
}
