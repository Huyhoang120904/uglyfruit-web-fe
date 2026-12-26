import { env } from "@/lib/env";

export interface ProblemDetail {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  code?: string;
  request_id?: string;
  errors?: Array<{
    field?: string;
    message?: string;
    loc?: Array<string | number>;
    msg?: string;
    type?: string;
  }>;
}

export class ApiProblemError extends Error {
  readonly status: number;
  readonly problem: ProblemDetail;
  readonly isNetworkError: boolean;

  constructor(
    problem: ProblemDetail,
    options?: { isNetworkError?: boolean; cause?: unknown },
  ) {
    super(
      problem.detail ||
        problem.title ||
        `Yêu cầu API thất bại (HTTP ${problem.status})`,
      { cause: options?.cause },
    );
    this.name = "ApiProblemError";
    this.status = problem.status;
    this.problem = problem;
    this.isNetworkError = options?.isNetworkError ?? false;
  }

  get requestId(): string | undefined {
    return this.problem.request_id;
  }

  get code(): string | undefined {
    return this.problem.code;
  }
}

export function isNetworkUnreachable(error: unknown): boolean {
  if (error instanceof ApiProblemError) {
    return error.isNetworkError;
  }
  return error instanceof TypeError;
}

type AuthTokenGetter = () => string | null | undefined;

let authTokenGetter: AuthTokenGetter = () => null;

export function registerAuthTokenGetter(getter: AuthTokenGetter) {
  authTokenGetter = getter;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  baseUrl?: string;
  body?: unknown;
  timeoutMs?: number;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: ApiRequestOptions["query"],
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${baseUrl}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

async function parseProblem(response: Response): Promise<ProblemDetail> {
  const fallback: ProblemDetail = {
    status: response.status,
    title: response.statusText || "Lỗi máy chủ",
    detail: `Không thể hoàn tất yêu cầu (mã HTTP ${response.status}).`,
    request_id: response.headers.get("X-Request-ID") ?? undefined,
  };

  try {
    const data: unknown = await response.json();
    if (data && typeof data === "object") {
      const record = data as Record<string, unknown>;
      return {
        type: typeof record.type === "string" ? record.type : undefined,
        title: typeof record.title === "string" ? record.title : fallback.title,
        status:
          typeof record.status === "number" ? record.status : response.status,
        detail:
          typeof record.detail === "string" ? record.detail : fallback.detail,
        code: typeof record.code === "string" ? record.code : undefined,
        request_id:
          typeof record.request_id === "string"
            ? record.request_id
            : fallback.request_id,
        errors: Array.isArray(record.errors)
          ? (record.errors as ProblemDetail["errors"])
          : undefined,
      };
    }
  } catch {
    // Response không phải JSON
  }

  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    baseUrl = env.NEXT_PUBLIC_API_URL,
    body,
    headers,
    timeoutMs = 6000,
    query,
    signal: externalSignal,
    ...rest
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }
  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const token = authTokenGetter();
  if (token && !requestHeaders.has("Authorization")) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  try {
    const response = await fetch(buildUrl(baseUrl, path, query), {
      ...rest,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      const problem = await parseProblem(response);
      throw new ApiProblemError(problem);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiProblemError) {
      throw error;
    }

    const isAbort = error instanceof DOMException && error.name === "AbortError";
    throw new ApiProblemError(
      {
        status: 0,
        title: isAbort ? "Quá thời gian chờ API" : "Không thể kết nối API",
        detail: isAbort
          ? `Máy chủ không phản hồi sau ${Math.round(timeoutMs / 1000)} giây.`
          : "Không thể kết nối tới máy chủ backend UglyFruit Supply.",
        code: isAbort ? "REQUEST_TIMEOUT" : "NETWORK_UNREACHABLE",
      },
      { isNetworkError: true, cause: error },
    );
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<ApiRequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) => apiRequest<T>(path, { ...options, method: "POST", body }),
  patch: <T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) => apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(
    path: string,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) => apiRequest<T>(path, { ...options, method: "DELETE" }),
};
