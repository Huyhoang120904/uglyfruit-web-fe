import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  REFRESH_COOKIE,
} from "@/lib/auth-cookies";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  if (accessToken || refreshToken) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json",
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }
      await fetch(`${env.API_INTERNAL_URL}/api/v1/auth/logout`, {
        method: "POST",
        headers,
        body: JSON.stringify({ refresh_token: refreshToken ?? null }),
        cache: "no-store",
      });
    } catch {
      // Vẫn xoá cookie cục bộ ngay cả khi upstream logout tạm thời gián đoạn
    }
  }

  const response = NextResponse.json({ status: "ok" });
  clearAuthCookies(response, request);
  return response;
}
