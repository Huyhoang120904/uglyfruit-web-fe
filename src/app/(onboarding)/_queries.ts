"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authKeys } from "@/app/(auth)/_queries";
import {
  fetchOnboardingStatus,
  submitFactoryOnboarding,
  submitGrowerOnboarding,
  submitProfileOnboarding,
} from "@/app/(onboarding)/_api";
import type { OnboardingStatus } from "@/app/(onboarding)/_schemas";

export const onboardingKeys = {
  all: ["onboarding"] as const,
  status: () => [...onboardingKeys.all, "status"] as const,
};

export function useOnboardingStatus() {
  return useQuery({
    queryKey: onboardingKeys.status(),
    queryFn: fetchOnboardingStatus,
    staleTime: 30 * 1000,
    retry: false,
  });
}

function useOnboardingMutation(
  fn: (payload: Record<string, unknown>) => Promise<OnboardingStatus>,
  successTitle: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      queryClient.setQueryData(onboardingKeys.status(), data);
      queryClient.setQueryData(authKeys.me(), data.user);
      toast.success(successTitle);
    },
    onError: (error) => {
      toast.error("Chưa lưu được hồ sơ thiết lập", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra lại thông tin đã nhập.",
      });
    },
  });
}

export function useCompleteGrowerOnboarding() {
  return useOnboardingMutation(
    submitGrowerOnboarding,
    "Đã lưu hồ sơ nhà vườn & điểm gom",
  );
}

export function useCompleteFactoryOnboarding() {
  return useOnboardingMutation(
    submitFactoryOnboarding,
    "Đã lưu hồ sơ nhà máy tiếp nhận",
  );
}

export function useCompleteProfileOnboarding() {
  return useOnboardingMutation(
    submitProfileOnboarding,
    "Đã xác nhận hồ sơ tài khoản",
  );
}
