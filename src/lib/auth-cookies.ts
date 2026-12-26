import type { NextResponse } from "next/server";

export const ACCESS_COOKIE = "uf_access_token";
export const REFRESH_COOKIE = "uf_refresh_token";
export const ROLE_COOKIE = "uf_user_role";

const DEFAULT_ACCESS_MAX_AGE = 60 * 30;
const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;

export function isSecureRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) {
    return proto.split(",")[0]?.trim() === "https";
  }
  return request.url.startsWith("https://");
}

export interface TokenCookiePayload {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  user?: {
    role?: string;
  };
}

export function setAuthCookies(
  response: NextResponse,
  tokens: TokenCookiePayload,
  request: Request,
) {
  const secure = isSecureRequest(request);
  const accessMaxAge =
    typeof tokens.expires_in === "number" && tokens.expires_in > 0
      ? tokens.expires_in
      : DEFAULT_ACCESS_MAX_AGE;

  response.cookies.set(ACCESS_COOKIE, tokens.access_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: accessMaxAge,
  });

  response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: REFRESH_MAX_AGE,
  });

  if (tokens.user?.role) {
    response.cookies.set(ROLE_COOKIE, tokens.user.role, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure,
      maxAge: REFRESH_MAX_AGE,
    });
  }
}

export function clearAuthCookies(response: NextResponse, request: Request) {
  const secure = isSecureRequest(request);
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, ROLE_COOKIE]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure,
      maxAge: 0,
    });
  }
}
