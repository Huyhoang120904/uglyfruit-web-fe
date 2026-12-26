import { fetchClient } from "@/lib/fetch-client";
import {
  gradingCardReadSchema,
  lotDetailReadSchema,
  paginatedLotsSchema,
  type CreateGradingCardDraftPayload,
  type GradingCardRead,
  type LotDetailRead,
  type PaginatedLots,
} from "@/app/(portal)/qa/_schemas";

export interface QALotQueryParams {
  status?: string;
  cultivar?: string;
  search?: string;
}

export async function fetchQALots(
  params: QALotQueryParams = {},
  signal?: AbortSignal,
): Promise<PaginatedLots> {
  const raw = await fetchClient.get<unknown>("/lots", {
    query: {
      status: params.status && params.status !== "all" ? params.status : undefined,
      cultivar:
        params.cultivar && params.cultivar !== "all" ? params.cultivar : undefined,
      search: params.search?.trim() || undefined,
      page: 1,
      page_size: 50,
    },
    signal,
    cache: "no-store",
  });
  return paginatedLotsSchema.parse(raw);
}

export async function fetchQALotDetail(
  lotId: string,
  signal?: AbortSignal,
): Promise<LotDetailRead> {
  const raw = await fetchClient.get<unknown>(
    `/lots/${encodeURIComponent(lotId)}`,
    { signal, cache: "no-store" },
  );
  return lotDetailReadSchema.parse(raw);
}

export async function createQAGradingCardDraft(
  lotId: string,
  payload: CreateGradingCardDraftPayload,
): Promise<GradingCardRead> {
  const raw = await fetchClient.post<unknown>(
    `/lots/${encodeURIComponent(lotId)}/grading-cards`,
    payload,
  );
  return gradingCardReadSchema.parse(raw);
}

export async function signQAGradingCard(
  lotId: string,
  revision: number,
  reviewerName: string,
): Promise<GradingCardRead> {
  const raw = await fetchClient.post<unknown>(
    `/lots/${encodeURIComponent(lotId)}/grading-cards/${revision}/sign`,
    { reviewer_name: reviewerName },
  );
  return gradingCardReadSchema.parse(raw);
}
