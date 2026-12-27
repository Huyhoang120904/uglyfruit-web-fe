"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  fetchCurrentUser,
  loginRequest,
  logoutRequest,
  registerRequest,
} from "@/app/(auth)/_api";
import type { LoginFormValues, RegisterFormValues } from "@/app/(auth)/_schemas";

export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
};

export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: fetchCurrentUser,
    staleTime: 60 * 1000,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginFormValues) => loginRequest(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me(), user);
      toast.success(`Xin chào, ${user.full_name}`);
    },
    onError: (error) => {
      toast.error("Đăng nhập không thành công", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra email và mật khẩu.",
      });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterFormValues) => registerRequest(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me(), user);
      toast.success("Tạo tài khoản thành công", {
        description: `Tiếp tục hoàn thiện hồ sơ đơn vị cho ${user.full_name}.`,
      });
    },
    onError: (error) => {
      toast.error("Không thể đăng ký tài khoản", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra lại thông tin đã nhập.",
      });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      queryClient.setQueryData(authKeys.me(), null);
      queryClient.clear();
      toast.success("Đã đăng xuất an toàn");
    },
    onError: () => {
      queryClient.setQueryData(authKeys.me(), null);
      queryClient.clear();
    },
  });
}
