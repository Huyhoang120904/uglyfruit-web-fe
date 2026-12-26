import { nativeFetch } from "@/lib/fetch-client";
import {
  authSessionSchema,
  type LoginFormValues,
  type RegisterFormValues,
  type UserRead,
} from "@/app/(auth)/_schemas";

export async function loginRequest(payload: LoginFormValues): Promise<UserRead> {
  const raw = await nativeFetch<unknown>("/api/auth/login", {
    baseUrl: "",
    method: "POST",
    body: payload,
  });
  const parsed = authSessionSchema.parse(raw);
  if (!parsed.user) {
    throw new Error("Không nhận được thông tin tài khoản từ máy chủ.");
  }
  return parsed.user;
}

export async function registerRequest(
  payload: RegisterFormValues,
): Promise<UserRead> {
  const raw = await nativeFetch<unknown>("/api/auth/register", {
    baseUrl: "",
    method: "POST",
    body: payload,
  });
  const parsed = authSessionSchema.parse(raw);
  if (!parsed.user) {
    throw new Error("Đăng ký thành công nhưng chưa thể tải hồ sơ người dùng.");
  }
  return parsed.user;
}

export async function logoutRequest(): Promise<void> {
  await nativeFetch<unknown>("/api/auth/logout", {
    baseUrl: "",
    method: "POST",
  });
}

export async function fetchCurrentUser(): Promise<UserRead | null> {
  try {
    const raw = await nativeFetch<unknown>("/api/auth/me", {
      baseUrl: "",
      method: "GET",
      cache: "no-store",
    });
    const parsed = authSessionSchema.parse(raw);
    return parsed.user;
  } catch {
    return null;
  }
}
