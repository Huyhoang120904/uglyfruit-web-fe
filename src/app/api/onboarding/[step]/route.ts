import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  REFRESH_COOKIE,
  setAuthCookies,
  setOnboardingCookie,
  setRoleAndOnboardingCookies,
  type TokenCookiePayload,
} from "@/lib/auth-cookies";
import { env } from "@/lib/env";

const ALLOWED_GET_STEPS = new Set(["status"]);
const ALLOWED_POST_STEPS = new Set(["grower", "factory", "profile"]);

async function callUpstream(
  step: string,
  method: "GET" | "POST",
  accessToken: string | undefined,
  bodyText: string | undefined,
) {
  const headers = new Headers();
  headers.set("Accept", "application/json");
  if (method === "POST") {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return fetch(`${env.API_INTERNAL_URL}/api/v1/onboarding/${step}`, {
    method,
    headers,
    body: method === "POST" && bodyText ? bodyText : undefined,
    cache: "no-store",
  });
}

async function handleOnboarding(
  request: Request,
  context: { params: Promise<{ step: string }> },
  method: "GET" | "POST",
) {
  const { step } = await context.params;
  if (
    (method === "GET" && !ALLOWED_GET_STEPS.has(step)) ||
    (method === "POST" && !ALLOWED_POST_STEPS.has(step))
  ) {
    return NextResponse.json(
      { status: 404, title: "Đường dẫn onboarding không hợp lệ" },
      { status: 404 },
    );
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const bodyText = method === "POST" ? await request.text() : undefined;

  if (!accessToken && !refreshToken) {
    return NextResponse.json(
      { status: 401, title: "Chưa đăng nhập" },
      { status: 401 },
    );
  }

  try {
    let upstream = await callUpstream(step, method, accessToken, bodyText);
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
          upstream = await callUpstream(
            step,
            method,
            refreshed.access_token,
            bodyText,
          );
        }
      } else {
        const failedText = await upstream.text();
        const res = new NextResponse(failedText, {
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

    const rawText = await upstream.text();
    const response = new NextResponse(rawText, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/json",
      },
    });

    if (rotatedTokens) {
      setAuthCookies(response, rotatedTokens, request);
    }

    if (upstream.ok && rawText) {
      try {
        const parsed = JSON.parse(rawText) as {
          onboarding_completed?: boolean;
          user?: { role?: string; onboarding_completed?: boolean };
        };
        if (parsed.user) {
          setRoleAndOnboardingCookies(response, parsed.user, request);
        } else if (typeof parsed.onboarding_completed === "boolean") {
          setOnboardingCookie(response, parsed.onboarding_completed, request);
        }
      } catch {
        // Ignore JSON parse fallback
      }
    }

    return response;
  } catch {
    return NextResponse.json(
      {
        status: 502,
        title: "Không thể kết nối máy chủ onboarding",
        detail: "Vui lòng kiểm tra backend FastAPI đang hoạt động tại cổng 8000.",
      },
      { status: 502 },
    );
  }
}

export function GET(
  request: Request,
  context: { params: Promise<{ step: string }> },
) {
  return handleOnboarding(request, context, "GET");
}

export function POST(
  request: Request,
  context: { params: Promise<{ step: string }> },
) {
  return handleOnboarding(request, context, "POST");
}
