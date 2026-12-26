import { NextResponse } from "next/server";
import { setAuthCookies, type TokenCookiePayload } from "@/lib/auth-cookies";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const upstream = await fetch(`${env.API_INTERNAL_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = (await upstream.json().catch(() => null)) as
      | (TokenCookiePayload & { user?: Record<string, unknown> })
      | Record<string, unknown>
      | null;

    if (!upstream.ok || !data || typeof data !== "object" || !("access_token" in data)) {
      return NextResponse.json(
        data ?? { status: upstream.status, title: "Đăng nhập thất bại" },
        { status: upstream.status || 401 },
      );
    }

    const tokenPayload = data as TokenCookiePayload & {
      user?: Record<string, unknown>;
    };
    const response = NextResponse.json({ user: tokenPayload.user ?? null });
    setAuthCookies(response, tokenPayload, request);
    return response;
  } catch {
    return NextResponse.json(
      {
        status: 502,
        title: "Không thể kết nối máy chủ xác thực",
        detail: "Vui lòng kiểm tra backend FastAPI đang hoạt động tại cổng 8000.",
      },
      { status: 502 },
    );
  }
}
