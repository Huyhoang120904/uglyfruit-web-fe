import { apiClient, ApiProblemError, isNetworkUnreachable } from "@/lib/api-client";
import {
  createDemoLot,
  getDemoLotDetail,
  getDemoLots,
  signDemoGradingCard,
} from "@/features/lots/demo-data";
import type { LotListQueryParams } from "@/features/lots/query-keys";
import {
  gradingCardReadSchema,
  lotDetailReadSchema,
  lotReadSchema,
  paginatedLotsSchema,
  type CreateGradingCardDraftPayload,
  type CreateLotPayload,
  type GradingCardRead,
  type LotDetailRead,
  type LotRead,
  type LotsListMeta,
  type PaginatedLots,
  type SignGradingCardPayload,
} from "@/features/lots/types";

export async function fetchLots(
  params: LotListQueryParams = {},
  signal?: AbortSignal,
): Promise<LotsListMeta<PaginatedLots>> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 25;

  try {
    const raw = await apiClient.get<unknown>("/lots", {
      query: {
        status: params.status !== "all" ? params.status : undefined,
        cultivar: params.cultivar !== "all" ? params.cultivar : undefined,
        search: params.search?.trim() || undefined,
        page,
        page_size: pageSize,
      },
      signal,
      timeoutMs: 3500,
    });

    const parsed = paginatedLotsSchema.parse(raw);
    return { data: parsed, isDemoFallback: false };
  } catch (error) {
    if (!isNetworkUnreachable(error)) {
      throw error;
    }

    const items = getDemoLots({
      status: params.status,
      cultivar: params.cultivar,
      search: params.search,
    });
    return {
      isDemoFallback: true,
      data: {
        items,
        total: items.length,
        page,
        page_size: pageSize,
      },
    };
  }
}

export async function fetchLotDetail(
  lotId: string,
  signal?: AbortSignal,
): Promise<LotsListMeta<LotDetailRead>> {
  try {
    const raw = await apiClient.get<unknown>(`/lots/${encodeURIComponent(lotId)}`, {
      signal,
      timeoutMs: 3500,
    });
    return {
      data: lotDetailReadSchema.parse(raw),
      isDemoFallback: false,
    };
  } catch (error) {
    if (!isNetworkUnreachable(error)) {
      throw error;
    }

    const fallback = getDemoLotDetail(lotId);
    if (!fallback) {
      throw new ApiProblemError({
        status: 404,
        title: "Không tìm thấy lô hàng",
        detail: `Không tìm thấy lô có mã định danh ${lotId}.`,
      });
    }
    return { data: fallback, isDemoFallback: true };
  }
}

export async function createLot(
  payload: CreateLotPayload,
): Promise<LotsListMeta<LotRead>> {
  try {
    const raw = await apiClient.post<unknown>("/lots", payload);
    return {
      data: lotReadSchema.parse(raw),
      isDemoFallback: false,
    };
  } catch (error) {
    if (!isNetworkUnreachable(error)) {
      throw error;
    }
    return {
      data: createDemoLot(payload),
      isDemoFallback: true,
    };
  }
}

export async function createGradingCardDraft(
  lotId: string,
  payload: CreateGradingCardDraftPayload,
): Promise<GradingCardRead> {
  const raw = await apiClient.post<unknown>(
    `/lots/${encodeURIComponent(lotId)}/grading-cards`,
    payload,
  );
  return gradingCardReadSchema.parse(raw);
}

export async function signGradingCard(
  lotId: string,
  revision: number,
  payload: SignGradingCardPayload,
): Promise<LotsListMeta<GradingCardRead>> {
  try {
    const raw = await apiClient.post<unknown>(
      `/lots/${encodeURIComponent(lotId)}/grading-cards/${revision}/sign`,
      payload,
    );
    return {
      data: gradingCardReadSchema.parse(raw),
      isDemoFallback: false,
    };
  } catch (error) {
    if (!isNetworkUnreachable(error)) {
      throw error;
    }
    const signed = signDemoGradingCard(lotId, revision, payload.reviewer_name);
    if (!signed) {
      throw new ApiProblemError({
        status: 409,
        title: "Không thể ký phiếu phân loại",
        detail: "Phiếu đã được ký trước đó hoặc không tồn tại ở chế độ mô phỏng.",
      });
    }
    return { data: signed, isDemoFallback: true };
  }
}
