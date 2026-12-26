import { NextResponse } from "next/server";
import { setAuthCookies, type TokenCookiePayload } from "@/lib/auth-cookies";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  try {
    const rawBody = (await request.json()) as Record<string, unknown>;
    const email = typeof rawBody.email === "string" ? rawBody.email : "";
    const password = typeof rawBody.password === "string" ? rawBody.password : "";

    const regUpstream = await fetch(`${env.API_INTERNAL_URL}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(rawBody),
      cache: "no-store",
    });

    const regData = await regUpstream.json().catch(() => null);
    if (!regUpstream.ok) {
      return NextResponse.json(
        regData ?? { status: regUpstream.status, title: "Đăng ký thất bại" },
        { status: regUpstream.status },
      );
    }

    const loginUpstream = await fetch(`${env.API_INTERNAL_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const loginData = (await loginUpstream.json().catch(() => null)) as
      | (TokenCookiePayload & { user?: Record<string, unknown> })
      | null;

    if (!loginUpstream.ok || !loginData || !loginData.access_token) {
      return NextResponse.json({ user: regData }, { status: 201 });
    }

    const response = NextResponse.json(
      { user: loginData.user ?? regData },
      { status: 201 },
    );
    setAuthCookies(response, loginData, request);
    return response;
  } catch {
    return NextResponse.json(
      {
        status: 502,
        title: "Không thể kết nối máy chủ đăng ký",
        detail: "Vui lòng kiểm tra backend FastAPI đang hoạt động tại cổng 8000.",
      },
      { status: 502 },
    );
  }
}
