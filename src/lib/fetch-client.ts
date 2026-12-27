import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "@/lib/auth-tokens";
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

export interface FetchRequestOptions extends Omit<RequestInit, "body"> {
  baseUrl?: string;
  body?: unknown;
  timeoutMs?: number;
  query?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
  skipAuthRedirect?: boolean;
}

function resolveDefaultBaseUrl(): string {
  // Phía browser: gọi same-origin /api/v1 để Next.js rewrites() proxy sang FastAPI (không dính CORS)
  if (typeof window !== "undefined") {
    return "/api/v1";
  }
  // Phía server: gọi trực tiếp FastAPI nội bộ
  return `${env.API_INTERNAL_URL}/api/v1`;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: FetchRequestOptions["query"],
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const raw = `${normalizedBase}${normalizedPath}`;

  if (!query) {
    return raw;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${raw}${raw.includes("?") ? "&" : "?"}${qs}` : raw;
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

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(baseUrl: string): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  refreshInFlight = (async () => {
    try {
      const res = await fetch(buildUrl(baseUrl, "/auth/refresh"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
        cache: "no-store",
      });

      if (!res.ok) {
        clearTokens();
        return null;
      }

      const data = (await res.json().catch(() => null)) as {
        access_token?: unknown;
        refresh_token?: unknown;
      } | null;

      if (
        !data ||
        typeof data.access_token !== "string" ||
        typeof data.refresh_token !== "string"
      ) {
        clearTokens();
        return null;
      }

      setTokens(data.access_token, data.refresh_token);
      return data.access_token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

function redirectToLogin(): void {
  if (typeof window === "undefined") return;
  const { pathname, search } = window.location;
  if (pathname === "/login" || pathname === "/register" || pathname === "/") {
    return;
  }
  const next = encodeURIComponent(`${pathname}${search}`);
  window.location.replace(`/login?next=${next}`);
}

async function performFetch(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal | null,
): Promise<Response> {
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

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

/**
 * Native JS fetch wrapper (no axios) routing through Next.js /api/v1 rewrites,
 * attaching Bearer JWT tokens, single-flight refreshing on 401, and parsing RFC 7807 errors.
 */
export async function nativeFetch<T>(
  path: string,
  options: FetchRequestOptions = {},
): Promise<T> {
  const {
    baseUrl = resolveDefaultBaseUrl(),
    body,
    headers,
    timeoutMs = 7000,
    query,
    signal: externalSignal,
    credentials = "same-origin",
    skipAuth = false,
    skipAuthRedirect = false,
    ...rest
  } = options;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }
  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (!skipAuth && !requestHeaders.has("Authorization")) {
    const token = getAccessToken();
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  const url = buildUrl(baseUrl, path, query);
  const serializedBody = body !== undefined ? JSON.stringify(body) : undefined;

  try {
    let response = await performFetch(
      url,
      {
        ...rest,
        credentials,
        headers: requestHeaders,
        body: serializedBody,
      },
      timeoutMs,
      externalSignal,
    );

    if (
      response.status === 401 &&
      !skipAuth &&
      typeof window !== "undefined"
    ) {
      const hasRefresh = Boolean(getRefreshToken());
      const freshToken = hasRefresh ? await refreshAccessToken(baseUrl) : null;

      if (freshToken) {
        const retryHeaders = new Headers(requestHeaders);
        retryHeaders.set("Authorization", `Bearer ${freshToken}`);
        response = await performFetch(
          url,
          {
            ...rest,
            credentials,
            headers: retryHeaders,
            body: serializedBody,
          },
          timeoutMs,
          externalSignal,
        );
      } else {
        clearTokens();
        if (!skipAuthRedirect) {
          redirectToLogin();
        }
      }
    }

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
  }
}

export const fetchClient = {
  get: <T>(
    path: string,
    options?: Omit<FetchRequestOptions, "method" | "body">,
  ) => nativeFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<FetchRequestOptions, "method" | "body">,
  ) => nativeFetch<T>(path, { ...options, method: "POST", body }),
  put: <T>(
    path: string,
    body?: unknown,
    options?: Omit<FetchRequestOptions, "method" | "body">,
  ) => nativeFetch<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(
    path: string,
    body?: unknown,
    options?: Omit<FetchRequestOptions, "method" | "body">,
  ) => nativeFetch<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(
    path: string,
    options?: Omit<FetchRequestOptions, "method" | "body">,
  ) => nativeFetch<T>(path, { ...options, method: "DELETE" }),
};
