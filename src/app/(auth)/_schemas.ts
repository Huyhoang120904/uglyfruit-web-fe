import { z } from "zod";
import { isUserRole, type UserRole } from "@/lib/roles";

export const userRoleSchema = z
  .string()
  .refine((value): value is UserRole => isUserRole(value), {
    message: "Vai trò không hợp lệ",
  });

export const organizationSummarySchema = z.object({
  id: z.string(),
  org_code: z.string(),
  name: z.string(),
  org_type: z.enum([
    "collection_point",
    "cooperative",
    "factory",
    "platform_ops",
  ]),
  tax_code: z.string().nullable().optional(),
  establishment_code: z.string().nullable().optional(),
  contact_phone: z.string().nullable().optional(),
  address_detail: z.string().nullable().optional(),
  province: z.string(),
  commune: z.string().nullable().optional(),
  is_verified: z.boolean(),
  status: z.enum(["pending_verification", "active", "suspended", "archived"]),
});

export type OrganizationSummary = z.infer<typeof organizationSummarySchema>;

export const membershipSummarySchema = z.object({
  id: z.string(),
  organization_id: z.string(),
  member_role: z.string(),
  scoped_factory_id: z.string().nullable().optional(),
  scoped_collection_point_id: z.string().nullable().optional(),
  is_primary: z.boolean(),
  is_active: z.boolean(),
});

export type MembershipSummary = z.infer<typeof membershipSummarySchema>;

export const userReadSchema = z.object({
  id: z.string(),
  email: z.email(),
  full_name: z.string(),
  phone: z.string().nullable().optional(),
  avatar_key: z.string().nullable().optional(),
  avatar_url: z.string().nullable().optional(),
  role: userRoleSchema,
  primary_org_id: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
  last_login_at: z.string().nullable().optional(),
  onboarding_completed: z.boolean().optional().default(false),
  onboarding_completed_at: z.string().nullable().optional(),
  primary_org: organizationSummarySchema.nullable().optional(),
  membership: membershipSummarySchema.nullable().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type UserRead = z.infer<typeof userReadSchema>;

export const tokenPairSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  token_type: z.string().optional().default("bearer"),
  expires_in: z.coerce.number().optional(),
  user: userReadSchema.nullable().optional(),
});

export type TokenPair = z.infer<typeof tokenPairSchema>;

export const authSessionSchema = z.object({
  user: userReadSchema.nullable(),
});

export type AuthSession = z.infer<typeof authSessionSchema>;

export const loginFormSchema = z.object({
  email: z.email("Vui lòng nhập địa chỉ email hợp lệ."),
  password: z.string().min(6, "Mật khẩu phải có tối thiểu 6 ký tự."),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerRoleSchema = z.enum(["grower", "factory_buyer"]);
export type RegisterRole = z.infer<typeof registerRoleSchema>;

export const registerFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập họ tên người đại diện (tối thiểu 2 ký tự).")
    .max(120, "Tên không vượt quá 120 ký tự."),
  phone: z
    .string()
    .trim()
    .max(24, "Số điện thoại không vượt quá 24 ký tự.")
    .optional(),
  email: z.email("Vui lòng nhập địa chỉ email hợp lệ."),
  password: z
    .string()
    .min(8, "Mật khẩu phải có tối thiểu 8 ký tự.")
    .max(128, "Mật khẩu không vượt quá 128 ký tự."),
  role: registerRoleSchema,
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
