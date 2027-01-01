export type UserRole = "grower" | "factory_buyer" | "factory_kcs" | "admin";

export const PUBLIC_SIGNUP_ROLES: readonly ("grower" | "factory_buyer")[] = [
  "grower",
  "factory_buyer",
];

export const ROLE_LABELS: Record<UserRole, string> = {
  grower: "Nhà vườn / HTX",
  factory_buyer: "Nhà máy chế biến",
  factory_kcs: "Kiểm định QC/QA",
  admin: "Quản trị hệ thống",
};

export type PortalKey = "grower" | "factory" | "qa";

export const PORTAL_LABELS: Record<PortalKey, string> = {
  grower: "Cổng HTX / Nhà vườn",
  factory: "Cổng Nhà máy chế biến",
  qa: "Cổng Kiểm định QC/QA",
};

export const PORTAL_PATHS: Record<PortalKey, string> = {
  grower: "/grower",
  factory: "/factory",
  qa: "/qa",
};

export function isUserRole(value: string | undefined | null): value is UserRole {
  return (
    value === "grower" ||
    value === "factory_buyer" ||
    value === "factory_kcs" ||
    value === "admin"
  );
}

export function isPublicSignupRole(
  value: string | undefined | null,
): value is "grower" | "factory_buyer" {
  return value === "grower" || value === "factory_buyer";
}

export function defaultPortalForRole(role: string | undefined | null): string {
  switch (role) {
    case "grower":
      return "/grower";
    case "factory_buyer":
      return "/factory";
    case "factory_kcs":
    case "admin":
      return "/qa";
    default:
      return "/login";
  }
}

export function canRoleAccessPath(
  role: string | undefined | null,
  pathname: string,
): boolean {
  if (!role || !isUserRole(role)) return false;

  const matches = (prefix: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);

  if (
    matches("/onboarding") ||
    matches("/consolidation") ||
    matches("/organization")
  ) {
    return true;
  }

  switch (role) {
    case "grower":
      return matches("/grower");
    case "factory_buyer":
      return matches("/factory");
    case "factory_kcs":
      return matches("/qa");
    case "admin":
      return (
        matches("/grower") ||
        matches("/factory") ||
        matches("/qa") ||
        matches("/admin") ||
        matches("/carrier")
      );
    default:
      return false;
  }
}

export function canRoleCreateLot(role: UserRole | undefined): boolean {
  return role === "grower" || role === "admin";
}

export function canRoleReserveLot(role: UserRole | undefined): boolean {
  return role === "factory_buyer" || role === "admin";
}

/** Chỉ vựa gửi lời chào và chỉ xưởng gửi lời mời; admin chỉ xem. */
export function canRoleSendOffer(
  role: UserRole | undefined,
  side: "grower" | "factory",
): boolean {
  return role === (side === "grower" ? "grower" : "factory_buyer");
}

export function canRoleGradeOrSign(role: UserRole | undefined): boolean {
  return role === "factory_kcs" || role === "admin";
}
