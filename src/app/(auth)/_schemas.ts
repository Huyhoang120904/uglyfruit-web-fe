import { z } from "zod";
import { isUserRole, type UserRole } from "@/lib/roles";

export const userRoleSchema = z
  .string()
  .refine((value): value is UserRole => isUserRole(value), {
    message: "Vai trò không hợp lệ",
  });

export const userReadSchema = z.object({
  id: z.string(),
  email: z.email(),
  full_name: z.string(),
  role: userRoleSchema,
  is_active: z.boolean().optional().default(true),
  created_at: z.string().optional(),
});

export type UserRead = z.infer<typeof userReadSchema>;

export const authSessionSchema = z.object({
  user: userReadSchema.nullable(),
});

export type AuthSession = z.infer<typeof authSessionSchema>;

export const loginFormSchema = z.object({
  email: z.email("Vui lòng nhập địa chỉ email hợp lệ."),
  password: z.string().min(6, "Mật khẩu phải có tối thiểu 6 ký tự."),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerRoleSchema = z.enum(["grower", "buyer", "qa_reviewer"]);
export type RegisterRole = z.infer<typeof registerRoleSchema>;

export const registerFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập họ tên hoặc tên đơn vị (tối thiểu 2 ký tự).")
    .max(120, "Tên không vượt quá 120 ký tự."),
  email: z.email("Vui lòng nhập địa chỉ email hợp lệ."),
  password: z
    .string()
    .min(8, "Mật khẩu phải có tối thiểu 8 ký tự.")
    .max(128, "Mật khẩu không vượt quá 128 ký tự."),
  role: registerRoleSchema,
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
