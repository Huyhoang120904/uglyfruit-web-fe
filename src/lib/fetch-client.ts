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
}

function resolveDefaultBaseUrl(): string {
  // Phía browser: dùng same-origin BFF proxy (/api/backend) để gửi HttpOnly cookie an toàn, không lộ token
  if (typeof window !== "undefined") {
    return "/api/backend";
  }
  // Phía server (RSC / Route Handler): gọi trực tiếp FastAPI nội bộ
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

/**
 * Native JS fetch wrapper (no axios) supporting RFC 7807 ProblemDetail,
 * AbortController timeout, query serialization, and same-origin BFF cookies.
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

  try {
    const response = await fetch(buildUrl(baseUrl, path, query), {
      ...rest,
      credentials,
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
