import type { LucideIcon } from "lucide-react";
import {
  CalendarRange,
  ClipboardCheck,
  Coins,
  Factory,
  FileCheck2,
  FileSpreadsheet,
  Handshake,
  History,
  Layers,
  LayoutDashboard,
  PackageCheck,
  ReceiptText,
  Route,
  Scale,
  ScanLine,
  ShieldAlert,
  SlidersHorizontal,
  Sprout,
  Tag,
  Truck,
} from "lucide-react";
import type { UserRole } from "@/lib/roles";

export type WorkspaceKey = "grower" | "factory" | "qa" | "admin" | "carrier";

export type NavBadgeTone = "emerald" | "warn" | "err" | "neutral";

export interface PortalNavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
  exact?: boolean;
  external?: boolean;
  isPreview?: boolean;
  badge?: {
    text: string;
    tone: NavBadgeTone;
  };
}

export interface WorkspaceDefinition {
  key: WorkspaceKey;
  label: string;
  shortLabel: string;
  defaultHref: string;
  sectionTitle: string;
  items: PortalNavItem[];
}

export const WORKSPACES: Record<WorkspaceKey, WorkspaceDefinition> = {
  grower: {
    key: "grower",
    label: "Nhà vườn / HTX",
    shortLabel: "HTX / Vựa",
    defaultHref: "/grower",
    sectionTitle: "Điểm gom · HTX",
    items: [
      {
        href: "/grower",
        label: "Tổng quan & Báo lô",
        Icon: Sprout,
        exact: true,
      },
      {
        href: "/grower/demands",
        label: "Nhu cầu nhà máy",
        Icon: Layers,
      },
      {
        href: "/grower/offers",
        label: "Chào giá nguyên lô",
        Icon: Tag,
        isPreview: true,
        badge: { text: "2", tone: "emerald" },
      },
      {
        href: "/grower/calendar",
        label: "Lịch thu hoạch dự kiến",
        Icon: CalendarRange,
        isPreview: true,
        badge: { text: "1", tone: "neutral" },
      },
      {
        href: "/grower/trips",
        label: "Lịch ghép chuyến & Cước",
        Icon: Truck,
        isPreview: true,
        badge: { text: "1", tone: "neutral" },
      },
      {
        href: "/grower/settlement",
        label: "Sổ sọt nhựa & Đối soát",
        Icon: ReceiptText,
        isPreview: true,
      },
      {
        href: "/consolidation",
        label: "Gom chuyến VietMap",
        Icon: Route,
        external: true,
      },
    ],
  },
  factory: {
    key: "factory",
    label: "Nhà máy chế biến",
    shortLabel: "Nhà máy",
    defaultHref: "/factory",
    sectionTitle: "Nhà máy · Thu mua",
    items: [
      {
        href: "/factory",
        label: "Tổng quan thu mua",
        Icon: Factory,
        exact: true,
      },
      {
        href: "/factory/demands",
        label: "Nhu cầu thu mua",
        Icon: Layers,
      },
      {
        href: "/factory/specs",
        label: "Tiêu chuẩn chế biến",
        Icon: SlidersHorizontal,
        isPreview: true,
      },
      {
        href: "/factory/offers",
        label: "Chào giá chờ chốt",
        Icon: Handshake,
        isPreview: true,
        badge: { text: "2", tone: "neutral" },
      },
      {
        href: "/factory/inbound",
        label: "Lịch xe về cổng",
        Icon: Truck,
        isPreview: true,
      },
      {
        href: "/factory/settlement",
        label: "Nghiệm thu & ESG",
        Icon: FileCheck2,
        isPreview: true,
      },
      {
        href: "/consolidation",
        label: "Gom chuyến VietMap",
        Icon: Route,
        external: true,
      },
    ],
  },
  qa: {
    key: "qa",
    label: "Kiểm định QC/QA",
    shortLabel: "KCS",
    defaultHref: "/qa",
    sectionTitle: "Kiểm định · KCS xưởng",
    items: [
      {
        href: "/qa",
        label: "Hàng đợi duyệt KCS",
        Icon: ClipboardCheck,
        exact: true,
        badge: { text: "16:00", tone: "warn" },
      },
      {
        href: "/qa/gate",
        label: "Nghiệm thu cổng xưởng",
        Icon: ScanLine,
        isPreview: true,
        badge: { text: "2", tone: "neutral" },
      },
      {
        href: "/qa/history",
        label: "Lịch sử & Phiếu bị hủy",
        Icon: History,
        isPreview: true,
        badge: { text: "1", tone: "warn" },
      },
      {
        href: "/qa/discrepancy",
        label: "Lệch QC–Cổng & AI",
        Icon: Scale,
        isPreview: true,
      },
      {
        href: "/consolidation",
        label: "Gom chuyến VietMap",
        Icon: Route,
        external: true,
      },
    ],
  },
  admin: {
    key: "admin",
    label: "Quản trị & Tuân thủ",
    shortLabel: "Quản trị",
    defaultHref: "/admin",
    sectionTitle: "Quản trị & Tuân thủ",
    items: [
      {
        href: "/admin",
        label: "Trung tâm điều hành",
        Icon: LayoutDashboard,
        exact: true,
        isPreview: true,
      },
      {
        href: "/admin/disputes",
        label: "Tranh chấp & Tạm giữ 10%",
        Icon: ShieldAlert,
        isPreview: true,
        badge: { text: "3", tone: "err" },
      },
      {
        href: "/admin/fees",
        label: "Phí dịch vụ & Khung giá",
        Icon: Coins,
        isPreview: true,
        badge: { text: "2", tone: "neutral" },
      },
      {
        href: "/admin/compliance",
        label: "Tổ chức & Tuân thủ FLW",
        Icon: FileSpreadsheet,
        isPreview: true,
      },
      {
        href: "/consolidation",
        label: "Cổng Logistics VietMap",
        Icon: Route,
        external: true,
      },
    ],
  },
  carrier: {
    key: "carrier",
    label: "Nhà xe · Đội xe",
    shortLabel: "Nhà xe",
    defaultHref: "/carrier",
    sectionTitle: "Nhà xe · Đội xe",
    items: [
      {
        href: "/carrier",
        label: "Chuyến & Thu cước",
        Icon: Truck,
        exact: true,
        isPreview: true,
        badge: { text: "3", tone: "emerald" },
      },
      {
        href: "/carrier/vehicles",
        label: "Đội xe & Sổ sọt",
        Icon: PackageCheck,
        isPreview: true,
      },
      {
        href: "/consolidation",
        label: "Bản đồ VietMap",
        Icon: Route,
        external: true,
      },
    ],
  },
};

export const ADMIN_WORKSPACE_ORDER: WorkspaceKey[] = [
  "admin",
  "factory",
  "grower",
  "qa",
  "carrier",
];

export function resolveWorkspace(
  role: UserRole | undefined,
  pathname: string,
): WorkspaceKey {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/carrier")) return "carrier";
  if (pathname.startsWith("/factory")) return "factory";
  if (pathname.startsWith("/grower")) return "grower";
  if (pathname.startsWith("/qa")) return "qa";

  switch (role) {
    case "grower":
      return "grower";
    case "factory_buyer":
      return "factory";
    case "factory_kcs":
      return "qa";
    case "admin":
    default:
      return "admin";
  }
}

export function getNavForWorkspace(key: WorkspaceKey): WorkspaceDefinition {
  return WORKSPACES[key];
}

const PAGE_META_MAP: Record<string, { section: string; title: string }> = {
  "/grower": { section: "Điểm gom · HTX", title: "Tổng quan & Báo lô" },
  "/grower/demands": {
    section: "Điểm gom · HTX",
    title: "Nhu cầu nhà máy đang mở",
  },
  "/grower/offers": {
    section: "Chào giá nguyên lô",
    title: "LOT-DN-04 · 540 kg · Xoài Keo",
  },
  "/grower/calendar": {
    section: "Điểm gom · HTX",
    title: "Lịch thu hoạch dự kiến",
  },
  "/grower/trips": {
    section: "Điểm gom · HTX",
    title: "Lịch ghép chuyến & Cước",
  },
  "/grower/settlement": {
    section: "Điểm gom · HTX",
    title: "Sổ sọt nhựa & Đối soát",
  },
  "/factory": { section: "Nhà máy · Thu mua", title: "Tổng quan thu mua" },
  "/factory/demands": {
    section: "Nhà máy · Thu mua",
    title: "Nhu cầu thu mua",
  },
  "/factory/demands/preview": {
    section: "Nhu cầu thu mua",
    title: "DM-DN-108 · Smart Match",
  },
  "/factory/specs": {
    section: "Nhà máy · Thu mua",
    title: "Tiêu chuẩn chế biến",
  },
  "/factory/offers": {
    section: "Nhà máy · Thu mua",
    title: "Chào giá nguyên lô chờ chốt",
  },
  "/factory/inbound": {
    section: "Nhà máy · Thu mua",
    title: "Lịch xe về cổng",
  },
  "/factory/settlement": {
    section: "Nhà máy · Thu mua",
    title: "Nghiệm thu & ESG",
  },
  "/qa": { section: "Kiểm định · KCS", title: "Hàng đợi duyệt KCS" },
  "/qa/gate": { section: "Kiểm định · KCS", title: "Nghiệm thu cổng xưởng" },
  "/qa/history": {
    section: "Kiểm định · KCS",
    title: "Lịch sử & Phiếu bị hủy",
  },
  "/qa/discrepancy": {
    section: "Kiểm định · KCS",
    title: "Đối chiếu lệch QC–Cổng & AI",
  },
  "/admin": { section: "Quản trị hệ thống", title: "Trung tâm điều hành" },
  "/admin/disputes": {
    section: "Quản trị hệ thống",
    title: "Tranh chấp & Tạm giữ 10%",
  },
  "/admin/fees": {
    section: "Quản trị hệ thống",
    title: "Phí dịch vụ & Khung giá",
  },
  "/admin/compliance": {
    section: "Quản trị hệ thống",
    title: "Tổ chức & Tuân thủ FLW",
  },
  "/carrier": { section: "Nhà xe · Đội xe", title: "Chuyến & Thu cước" },
  "/carrier/vehicles": {
    section: "Nhà xe · Đội xe",
    title: "Đội xe & Sổ sọt",
  },
  "/organization": { section: "Tổ chức", title: "Hồ sơ tổ chức" },
};

export function getPageMeta(pathname: string): {
  section: string;
  title: string;
} {
  if (PAGE_META_MAP[pathname]) return PAGE_META_MAP[pathname];
  const matched = Object.keys(PAGE_META_MAP)
    .sort((a, b) => b.length - a.length)
    .find((key) => pathname.startsWith(`${key}/`));
  const meta = matched ? PAGE_META_MAP[matched] : undefined;
  if (meta) return meta;
  return { section: "UglyFruit Supply", title: "Cổng vận hành" };
}
