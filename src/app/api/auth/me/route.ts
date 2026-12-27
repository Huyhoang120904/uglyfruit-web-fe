import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  REFRESH_COOKIE,
  setAuthCookies,
  setRoleAndOnboardingCookies,
  type TokenCookiePayload,
} from "@/lib/auth-cookies";
import { env } from "@/lib/env";

async function fetchMe(accessToken: string) {
  return fetch(`${env.API_INTERNAL_URL}/api/v1/auth/me`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });
}

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    return NextResponse.json(
      { status: 401, title: "Chưa đăng nhập" },
      { status: 401 },
    );
  }

  try {
    if (accessToken) {
      const meRes = await fetchMe(accessToken);
      if (meRes.ok) {
        const user = (await meRes.json()) as {
          role?: string;
          onboarding_completed?: boolean;
        };
        const response = NextResponse.json({ user });
        setRoleAndOnboardingCookies(response, user, request);
        return response;
      }
      if (meRes.status !== 401 || !refreshToken) {
        const res = NextResponse.json(
          { status: meRes.status, title: "Phiên đăng nhập không hợp lệ" },
          { status: meRes.status },
        );
        if (meRes.status === 401) clearAuthCookies(res, request);
        return res;
      }
    }

    if (!refreshToken) {
      return NextResponse.json(
        { status: 401, title: "Chưa đăng nhập" },
        { status: 401 },
      );
    }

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

    const refreshData = (await refreshRes.json().catch(() => null)) as
      | (TokenCookiePayload & { user?: Record<string, unknown> })
      | null;

    if (!refreshRes.ok || !refreshData || !refreshData.access_token) {
      const res = NextResponse.json(
        { status: 401, title: "Phiên đăng nhập đã hết hạn" },
        { status: 401 },
      );
      clearAuthCookies(res, request);
      return res;
    }

    let user = refreshData.user ?? null;
    if (!user) {
      const meRetry = await fetchMe(refreshData.access_token);
      if (meRetry.ok) {
        user = (await meRetry.json()) as Record<string, unknown>;
      }
    }

    const response = NextResponse.json({ user });
    setAuthCookies(response, refreshData, request);
    if (user && typeof user === "object") {
      setRoleAndOnboardingCookies(
        response,
        user as { role?: string; onboarding_completed?: boolean },
        request,
      );
    }
    return response;
  } catch {
    return NextResponse.json(
      { status: 502, title: "Không thể kết nối máy chủ xác thực" },
      { status: 502 },
    );
  }
}
