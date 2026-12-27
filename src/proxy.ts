import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ONBOARDING_COOKIE,
  REFRESH_COOKIE,
  ROLE_COOKIE,
} from "@/lib/auth-cookies";
import { canRoleAccessPath, defaultPortalForRole } from "@/lib/roles";

const PROTECTED_PREFIXES = [
  "/grower",
  "/factory",
  "/qa",
  "/consolidation",
  "/onboarding",
];
const PORTAL_PREFIXES = ["/grower", "/factory", "/qa", "/consolidation"];
const AUTH_PAGES = ["/login", "/register"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const onboardingDone = request.cookies.get(ONBOARDING_COOKIE)?.value;
  const hasSession = Boolean(accessToken || refreshToken);

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected && !hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const isAuthPage = AUTH_PAGES.some(
    (authPath) => pathname === authPath || pathname.startsWith(`${authPath}/`),
  );

  if (isAuthPage && hasSession) {
    if (onboardingDone === "0") {
      return NextResponse.redirect(new URL("/onboarding", request.url));
    }
    if (role) {
      const target = defaultPortalForRole(role);
      if (target !== "/login") {
        return NextResponse.redirect(new URL(target, request.url));
      }
    }
  }

  const isPortalPage = PORTAL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isPortalPage && hasSession) {
    if (onboardingDone === "0") {
      return NextResponse.redirect(new URL("/onboarding", request.url));
    }
    if (role && !canRoleAccessPath(role, pathname)) {
      return NextResponse.redirect(
        new URL(defaultPortalForRole(role), request.url),
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/grower/:path*",
    "/factory/:path*",
    "/qa/:path*",
    "/consolidation/:path*",
    "/onboarding/:path*",
    "/login",
    "/register",
  ],
};
