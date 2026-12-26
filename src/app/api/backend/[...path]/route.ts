import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  REFRESH_COOKIE,
  setAuthCookies,
  type TokenCookiePayload,
} from "@/lib/auth-cookies";
import { env } from "@/lib/env";

async function forward(
  request: Request,
  pathSegments: string[],
  accessToken: string | undefined,
  bodyText: string | undefined,
): Promise<Response> {
  const incomingUrl = new URL(request.url);
  const safePath = pathSegments
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const targetUrl = `${env.API_INTERNAL_URL}/api/v1/${safePath}${incomingUrl.search}`;

  const headers = new Headers();
  const accept = request.headers.get("accept");
  if (accept) headers.set("Accept", accept);
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  return fetch(targetUrl, {
    method: request.method,
    headers,
    body:
      request.method !== "GET" &&
      request.method !== "HEAD" &&
      bodyText !== undefined &&
      bodyText.length > 0
        ? bodyText
        : undefined,
    cache: "no-store",
  });
}

async function handleProxy(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const bodyText =
    request.method !== "GET" && request.method !== "HEAD"
      ? await request.text()
      : undefined;

  try {
    let upstream = await forward(request, path, accessToken, bodyText);
    let rotatedTokens: TokenCookiePayload | null = null;

    if (upstream.status === 401 && refreshToken) {
      const refreshRes = await fetch(
        `${env.API_INTERNAL_URL}/api/v1/auth/refresh`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ refresh_token: refreshToken }),
          cache: "no-store",
        },
      );

      if (refreshRes.ok) {
        const refreshed = (await refreshRes.json().catch(() => null)) as
          | TokenCookiePayload
          | null;
        if (refreshed?.access_token) {
          rotatedTokens = refreshed;
          upstream = await forward(
            request,
            path,
            refreshed.access_token,
            bodyText,
          );
        }
      } else {
        const failedPayload = await upstream.text();
        const res = new NextResponse(failedPayload, {
          status: 401,
          headers: {
            "Content-Type":
              upstream.headers.get("content-type") ?? "application/json",
          },
        });
        clearAuthCookies(res, request);
        return res;
      }
    }

    const responseBody = upstream.status === 204 ? null : await upstream.text();
    const response = new NextResponse(responseBody, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/json",
      },
    });

    if (rotatedTokens) {
      setAuthCookies(response, rotatedTokens, request);
    }

    return response;
  } catch {
    return NextResponse.json(
      {
        status: 502,
        title: "Không thể kết nối máy chủ backend",
        detail: "Yêu cầu qua cổng BFF không nhận được phản hồi từ FastAPI.",
      },
      { status: 502 },
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
