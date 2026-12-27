import { nativeFetch } from "@/lib/fetch-client";
import {
  onboardingStatusSchema,
  type OnboardingStatus,
} from "@/app/(onboarding)/_schemas";

export async function fetchOnboardingStatus(): Promise<OnboardingStatus> {
  const raw = await nativeFetch<unknown>("/api/onboarding/status", {
    baseUrl: "",
    method: "GET",
    cache: "no-store",
  });
  return onboardingStatusSchema.parse(raw);
}

export async function submitGrowerOnboarding(
  payload: Record<string, unknown>,
): Promise<OnboardingStatus> {
  const raw = await nativeFetch<unknown>("/api/onboarding/grower", {
    baseUrl: "",
    method: "POST",
    body: payload,
  });
  return onboardingStatusSchema.parse(raw);
}

export async function submitFactoryOnboarding(
  payload: Record<string, unknown>,
): Promise<OnboardingStatus> {
  const raw = await nativeFetch<unknown>("/api/onboarding/factory", {
    baseUrl: "",
    method: "POST",
    body: payload,
  });
  return onboardingStatusSchema.parse(raw);
}

export async function submitProfileOnboarding(
  payload: Record<string, unknown>,
): Promise<OnboardingStatus> {
  const raw = await nativeFetch<unknown>("/api/onboarding/profile", {
    baseUrl: "",
    method: "POST",
    body: payload,
  });
  return onboardingStatusSchema.parse(raw);
}
