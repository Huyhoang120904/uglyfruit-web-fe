import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  clearAuthCookies,
  REFRESH_COOKIE,
  setAuthCookies,
  type TokenCookiePayload,
} from "@/lib/auth-cookies";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    const response = NextResponse.json(
      { status: 401, title: "Phiên đăng nhập đã hết hạn" },
      { status: 401 },
    );
    clearAuthCookies(response, request);
    return response;
  }

  try {
    const upstream = await fetch(`${env.API_INTERNAL_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });

    const data = (await upstream.json().catch(() => null)) as
      | (TokenCookiePayload & { user?: Record<string, unknown> })
      | null;

    if (!upstream.ok || !data || !data.access_token) {
      const response = NextResponse.json(
        data ?? { status: 401, title: "Không thể làm mới phiên" },
        { status: upstream.status || 401 },
      );
      clearAuthCookies(response, request);
      return response;
    }

    const response = NextResponse.json({ user: data.user ?? null });
    setAuthCookies(response, data, request);
    return response;
  } catch {
    return NextResponse.json(
      { status: 502, title: "Không thể kết nối máy chủ làm mới phiên" },
      { status: 502 },
    );
  }
}
