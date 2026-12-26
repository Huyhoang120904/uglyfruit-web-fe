export type UserRole =
  | "grower"
  | "qa_reviewer"
  | "dispatcher"
  | "buyer"
  | "gate_receiver"
  | "driver_token"
  | "admin";

export const ROLE_LABELS: Record<UserRole, string> = {
  grower: "Nhà vườn / HTX",
  qa_reviewer: "Kiểm định QA/QC",
  dispatcher: "Điều phối vận tải",
  buyer: "Nhà máy chế biến",
  gate_receiver: "Cổng nhận hàng",
  driver_token: "Tài xế (Token)",
  admin: "Quản trị điều hành",
};

export type PortalKey = "grower" | "factory" | "qa";

export const PORTAL_LABELS: Record<PortalKey, string> = {
  grower: "Cổng Nhà vườn",
  factory: "Cổng Nhà máy",
  qa: "Cổng QA/QC",
};

export const PORTAL_PATHS: Record<PortalKey, string> = {
  grower: "/grower",
  factory: "/factory",
  qa: "/qa",
};

export function isUserRole(value: string | undefined | null): value is UserRole {
  return (
    value === "grower" ||
    value === "qa_reviewer" ||
    value === "dispatcher" ||
    value === "buyer" ||
    value === "gate_receiver" ||
    value === "driver_token" ||
    value === "admin"
  );
}

export function defaultPortalForRole(role: string | undefined | null): string {
  switch (role) {
    case "grower":
      return "/grower";
    case "buyer":
    case "gate_receiver":
      return "/factory";
    case "qa_reviewer":
    case "dispatcher":
    case "admin":
      return "/qa";
    default:
      return "/qa";
  }
}

export function canRoleCreateLot(role: UserRole | undefined): boolean {
  return (
    role === "grower" ||
    role === "qa_reviewer" ||
    role === "dispatcher" ||
    role === "admin"
  );
}

export function canRoleReserveLot(role: UserRole | undefined): boolean {
  return role === "buyer" || role === "dispatcher" || role === "admin";
}

export function canRoleGradeOrSign(role: UserRole | undefined): boolean {
  return role === "qa_reviewer" || role === "admin";
}

export const DEMO_ACCOUNTS: Array<{
  email: string;
  password: string;
  role: UserRole;
  name: string;
  portalPath: string;
  hint: string;
}> = [
  {
    email: "grower@uglyfruit.vn",
    password: "UglyFruit@2027",
    role: "grower",
    name: "HTX Xoài Sạch Xuân Lộc",
    portalPath: "/grower",
    hint: "Tạo lô & theo dõi QA",
  },
  {
    email: "factory@uglyfruit.vn",
    password: "UglyFruit@2027",
    role: "buyer",
    name: "Nhà Máy Puree Sài Gòn",
    portalPath: "/factory",
    hint: "Soi spec & giữ chỗ kg",
  },
  {
    email: "qa@uglyfruit.vn",
    password: "UglyFruit@2027",
    role: "qa_reviewer",
    name: "Nguyễn Minh QA",
    portalPath: "/qa",
    hint: "Lập & ký SHA-256",
  },
  {
    email: "admin@uglyfruit.vn",
    password: "UglyFruit@2027",
    role: "admin",
    name: "Điều Hành UglyFruit",
    portalPath: "/qa",
    hint: "Toàn quyền 3 portal",
  },
];
