import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  hasStoredSession,
  setTokens,
} from "@/lib/auth-tokens";
import { fetchClient } from "@/lib/fetch-client";
import {
  tokenPairSchema,
  userReadSchema,
  type LoginFormValues,
  type RegisterFormValues,
  type UserRead,
} from "@/app/(auth)/_schemas";

export async function loginRequest(payload: LoginFormValues): Promise<UserRead> {
  const raw = await fetchClient.post<unknown>("/auth/login", payload, {
    skipAuth: true,
  });
  const parsed = tokenPairSchema.parse(raw);
  setTokens(parsed.access_token, parsed.refresh_token);

  if (parsed.user) {
    return parsed.user;
  }

  const meRaw = await fetchClient.get<unknown>("/auth/me", {
    cache: "no-store",
    skipAuthRedirect: true,
  });
  return userReadSchema.parse(meRaw);
}

export async function registerRequest(
  payload: RegisterFormValues,
): Promise<UserRead> {
  const regRaw = await fetchClient.post<unknown>(
    "/auth/register",
    {
      email: payload.email,
      password: payload.password,
      full_name: payload.full_name,
      phone: payload.phone?.trim() || null,
      role: payload.role,
    },
    { skipAuth: true },
  );
  const createdUser = userReadSchema.parse(regRaw);

  try {
    return await loginRequest({
      email: payload.email,
      password: payload.password,
    });
  } catch {
    return createdUser;
  }
}

export async function logoutRequest(): Promise<void> {
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();

  try {
    if (accessToken || refreshToken) {
      await fetchClient.post<unknown>(
        "/auth/logout",
        { refresh_token: refreshToken },
        { skipAuthRedirect: true },
      );
    }
  } finally {
    clearTokens();
  }
}

export async function fetchCurrentUser(): Promise<UserRead | null> {
  if (!hasStoredSession()) {
    return null;
  }

  try {
    const raw = await fetchClient.get<unknown>("/auth/me", {
      cache: "no-store",
      skipAuthRedirect: true,
    });
    return userReadSchema.parse(raw);
  } catch {
    return null;
  }
}
