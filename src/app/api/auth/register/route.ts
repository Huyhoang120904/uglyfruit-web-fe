import { NextResponse } from "next/server";
import { setAuthCookies, type TokenCookiePayload } from "@/lib/auth-cookies";
import { env } from "@/lib/env";
import { isPublicSignupRole } from "@/lib/roles";

export async function POST(request: Request) {
  try {
    const rawBody = (await request.json()) as Record<string, unknown>;
    const requestedRole =
      typeof rawBody.role === "string" ? rawBody.role : "grower";

    if (!isPublicSignupRole(requestedRole)) {
      return NextResponse.json(
        {
          status: 403,
          title: "Vai trò không được phép tự đăng ký",
          code: "SELF_SIGNUP_ROLE_FORBIDDEN",
          detail:
            "Đăng ký công khai chỉ chấp nhận Nhà vườn / HTX (grower) hoặc Nhà máy / Thu mua (factory_buyer).",
        },
        { status: 403 },
      );
    }

    const email = typeof rawBody.email === "string" ? rawBody.email : "";
    const password =
      typeof rawBody.password === "string" ? rawBody.password : "";
    const full_name =
      typeof rawBody.full_name === "string" ? rawBody.full_name : "";
    const phone =
      typeof rawBody.phone === "string" && rawBody.phone.trim().length > 0
        ? rawBody.phone.trim()
        : null;

    const regUpstream = await fetch(
      `${env.API_INTERNAL_URL}/api/v1/auth/register`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          full_name,
          phone,
          role: requestedRole,
        }),
        cache: "no-store",
      },
    );

    const regData = await regUpstream.json().catch(() => null);
    if (!regUpstream.ok) {
      return NextResponse.json(
        regData ?? { status: regUpstream.status, title: "Đăng ký thất bại" },
        { status: regUpstream.status },
      );
    }

    const loginUpstream = await fetch(
      `${env.API_INTERNAL_URL}/api/v1/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      },
    );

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
        detail:
          "Vui lòng kiểm tra backend FastAPI đang hoạt động tại cổng 8000.",
      },
      { status: 502 },
    );
  }
}
