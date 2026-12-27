import { fetchClient } from "@/lib/fetch-client";
import {
  onboardingStatusSchema,
  type OnboardingStatus,
} from "@/app/(onboarding)/_schemas";

export async function fetchOnboardingStatus(): Promise<OnboardingStatus> {
  const raw = await fetchClient.get<unknown>("/onboarding/status", {
    cache: "no-store",
  });
  return onboardingStatusSchema.parse(raw);
}

export async function submitGrowerOnboarding(
  payload: Record<string, unknown>,
): Promise<OnboardingStatus> {
  const raw = await fetchClient.post<unknown>("/onboarding/grower", payload);
  return onboardingStatusSchema.parse(raw);
}

export async function submitFactoryOnboarding(
  payload: Record<string, unknown>,
): Promise<OnboardingStatus> {
  const raw = await fetchClient.post<unknown>("/onboarding/factory", payload);
  return onboardingStatusSchema.parse(raw);
}

export async function submitProfileOnboarding(
  payload: Record<string, unknown>,
): Promise<OnboardingStatus> {
  const raw = await fetchClient.post<unknown>("/onboarding/profile", payload);
  return onboardingStatusSchema.parse(raw);
}
