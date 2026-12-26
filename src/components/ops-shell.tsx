"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  ChevronDown,
  ClipboardCheck,
  LayoutGrid,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ThermometerSnowflake,
  Truck,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useBackendHealth } from "@/features/health/hooks";
import { CreateLotDialog } from "@/features/lots/components/create-lot-dialog";
import { computeFreshnessWindow } from "@/features/lots/freshness";
import { lotKeys } from "@/features/lots/query-keys";
import type { LotsListMeta, PaginatedLots } from "@/features/lots/types";
import { cn } from "@/lib/utils";
import { useOpsUIStore } from "@/store/ops-ui-provider";
import { ALL_USER_ROLES, ROLE_LABELS, type MatrixPreset } from "@/store/ops-ui-store";

const TRUCK_CAPACITY_KG = 2000;

interface SidebarNavItem {
  id: string;
  href: string;
  label: string;
  Icon: typeof LayoutGrid;
  preset?: MatrixPreset;
  pill?: string;
}

function useCachedLotsList(): LotsListMeta<PaginatedLots> | undefined {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => lotKeys.list({}), []);

  return useSyncExternalStore(
    (onStoreChange) => {
      let active = true;
      let queued = false;
      const unsubscribe = queryClient.getQueryCache().subscribe(() => {
        if (!queued && active) {
          queued = true;
          queueMicrotask(() => {
            queued = false;
            if (active) onStoreChange();
          });
        }
      });
      return () => {
        active = false;
        unsubscribe();
      };
    },
    () => queryClient.getQueryData<LotsListMeta<PaginatedLots>>(queryKey),
    // Trả về undefined ở server/hydration để tránh đăng ký query pending trước <HydrationBoundary>
    () => undefined,
  );
}

function SidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const matrixPreset = useOpsUIStore((state) => state.lotFilters.matrixPreset);
  const setLotFilters = useOpsUIStore((state) => state.setLotFilters);
  const cachedLots = useCachedLotsList();

  const summary = useMemo(() => {
    const items = cachedLots?.data.items ?? [];
    const totalCount = cachedLots?.data.total ?? items.length;
    const urgentCount = items.filter(
      (lot) => computeFreshnessWindow(lot).tone === "urgent",
    ).length;
    const allocatedKg = items.reduce(
      (sum, lot) =>
        sum + Math.max(0, lot.declared_weight_kg - lot.available_weight_kg),
      0,
    );
    const truckFillPct = Math.min(
      100,
      Math.round((allocatedKg / TRUCK_CAPACITY_KG) * 100),
    );
    return { totalCount, urgentCount, allocatedKg, truckFillPct };
  }, [cachedLots]);

  const navItems: SidebarNavItem[] = [
    {
      id: "matrix",
      href: "/",
      label: "Ma trận 3 Xưởng",
      Icon: LayoutGrid,
      preset: "all",
      pill: summary.totalCount > 0 ? String(summary.totalCount) : undefined,
    },
    {
      id: "freshness",
      href: "/",
      label: "Cửa sổ Độ tươi",
      Icon: ThermometerSnowflake,
      preset: "urgent",
      pill: summary.urgentCount > 0 ? `${summary.urgentCount} gấp` : undefined,
    },
    {
      id: "grading",
      href: "/lots",
      label: "Digital Grading Card",
      Icon: ClipboardCheck,
    },
    {
      id: "truck",
      href: "/lots",
      label: "Ghép xe 2 Tấn",
      Icon: Truck,
      pill: `${summary.truckFillPct}%`,
    },
    {
      id: "reconcile",
      href: "/lots",
      label: "Đối soát Cổng",
      Icon: BarChart3,
    },
  ];

  function isItemActive(item: SidebarNavItem): boolean {
    if (item.id === "matrix") {
      return pathname === "/" && matrixPreset !== "urgent";
    }
    if (item.id === "freshness") {
      return pathname === "/" && matrixPreset === "urgent";
    }
    if (item.id === "grading") {
      return pathname.startsWith("/lots");
    }
    return false;
  }

  return (
    <div className="flex h-full flex-col justify-between bg-sidebar px-4 py-5 text-sidebar-foreground">
      <div>
        <div
          className={cn(
            "flex items-center gap-2.5 border-b border-sidebar-border pb-4",
            collapsed ? "justify-center px-0" : "px-2",
          )}
        >
          <div className="flex size-[34px] shrink-0 items-center justify-center rounded-md bg-sidebar-primary font-heading text-sm font-extrabold text-sidebar-primary-foreground">
            UF
          </div>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-extrabold leading-tight text-white">
                UglyFruit QC
              </p>
              <p className="truncate text-[11px] font-medium text-sidebar-muted">
                Chuỗi Lạnh &amp; 3 Xưởng
              </p>
            </div>
          ) : null}
        </div>

        <nav aria-label="Điều hướng chính" className="mt-4 space-y-1">
          {navItems.map((item) => {
            const active = isItemActive(item);
            const Icon = item.Icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  if (item.preset) {
                    setLotFilters({ matrixPreset: item.preset });
                  }
                  onNavigate?.();
                }}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex h-11 items-center rounded-md text-sm transition-colors",
                  collapsed ? "justify-center px-0" : "justify-between px-3",
                  active
                    ? "bg-sidebar-primary font-bold text-white"
                    : "font-medium text-sidebar-foreground hover:bg-sidebar-card hover:text-white",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {!collapsed ? (
                    <span className="truncate">{item.label}</span>
                  ) : null}
                </span>
                {!collapsed && item.pill ? (
                  <span className="shrink-0 rounded-sm bg-white/16 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white">
                    {item.pill}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      {!collapsed ? (
        <div className="border-t border-sidebar-border pt-3.5">
          <div className="mb-2 rounded-md border border-sidebar-border bg-sidebar-card p-2.5 font-mono text-[11px] leading-relaxed text-[#E0F2FE] tabular-nums">
            <p className="font-semibold text-white">KHO MÁT XUÂN LỘC</p>
            <p>11,5°C · 88% RH</p>
            <p>
              XE 60C-482.19:{" "}
              {summary.allocatedKg.toLocaleString("vi-VN")} KG
            </p>
          </div>
          <p className="text-xs font-medium text-sidebar-muted">
            Đồng Nai · Tiền Giang
          </p>
        </div>
      ) : null}
    </div>
  );
}

function HealthStatusChip() {
  const healthQuery = useBackendHealth();
  const data = healthQuery.data;

  if (healthQuery.isLoading) {
    return (
      <span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 font-mono text-[11px] font-semibold text-muted-foreground">
        <Activity className="size-3.5 animate-pulse" aria-hidden="true" />
        <span className="hidden xl:inline">Đang kiểm tra API…</span>
      </span>
    );
  }

  if (data?.status === "connected") {
    return (
      <span className="status-pill inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-status-ok-border bg-status-ok-bg px-2.5 font-mono text-[11px] font-bold text-status-ok tabular-nums">
        <Activity className="size-3.5 shrink-0" aria-hidden="true" />
        <span>API</span>
        {data.latencyMs !== null ? (
          <span>{Math.round(data.latencyMs)}ms</span>
        ) : (
          <span>OK</span>
        )}
      </span>
    );
  }

  return (
    <span
      title="Chưa kết nối được FastAPI — đang hiển thị dữ liệu mô phỏng thí điểm"
      className="status-pill inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-status-warn-border bg-status-warn-bg px-2.5 font-mono text-[11px] font-bold text-status-warn"
    >
      <WifiOff className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="hidden xl:inline">Offline</span>
    </span>
  );
}

export function OpsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const sidebarCollapsed = useOpsUIStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useOpsUIStore((state) => state.toggleSidebar);
  const activeRolePreview = useOpsUIStore((state) => state.activeRolePreview);
  const setActiveRolePreview = useOpsUIStore(
    (state) => state.setActiveRolePreview,
  );

  const pageHeading = pathname.startsWith("/lots")
    ? "Danh sách Lô Xoài & Digital Grading Card"
    : "Ma Trận Tương Thích Xưởng & Cửa Sổ Độ Tươi";

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop cobalt-steel navigation rail (240px) */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border transition-[width] duration-200 lg:block",
          sidebarCollapsed ? "w-[72px]" : "w-60",
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent collapsed={sidebarCollapsed} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex min-h-[68px] flex-wrap items-center justify-between gap-2.5 border-b border-border bg-card px-4 py-2 sm:px-7 xl:flex-nowrap">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer trigger */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-11 shrink-0 rounded-md lg:hidden"
                  aria-label="Mở menu điều hướng"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-60 border-0 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Menu UglyFruit QC</SheetTitle>
                </SheetHeader>
                <SidebarContent
                  collapsed={false}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
              </SheetContent>
            </Sheet>

            {/* Desktop collapse button */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden size-8 shrink-0 rounded-md text-muted-foreground hover:bg-surface-subtle hover:text-heading lg:inline-flex"
              onClick={toggleSidebar}
              aria-label={
                sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"
              }
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-4" aria-hidden="true" />
              )}
            </Button>

            <h1 className="font-heading text-base font-extrabold leading-tight tracking-[-0.02em] text-heading sm:truncate sm:text-[19px] xl:text-[21px]">
              {pageHeading}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-accent-border bg-accent-soft px-2.5 font-mono text-[11px] font-bold text-accent-ink tabular-nums md:inline-flex">
              <ThermometerSnowflake className="size-3.5 shrink-0" aria-hidden="true" />
              <span>11,5°C · ≤ 36h</span>
            </div>

            <HealthStatusChip />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="hidden h-9 gap-1 rounded-md border-border px-2.5 text-xs font-semibold text-foreground sm:inline-flex"
                >
                  <span className="max-w-28 truncate">
                    {ROLE_LABELS[activeRolePreview]}
                  </span>
                  <ChevronDown
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  Xem trước phân quyền (7 vai trò)
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ALL_USER_ROLES.map((role) => (
                  <DropdownMenuItem
                    key={role}
                    onSelect={() => setActiveRolePreview(role)}
                    className={cn(
                      "min-h-9 cursor-pointer",
                      activeRolePreview === role && "font-bold text-heading",
                    )}
                  >
                    {ROLE_LABELS[role]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <CreateLotDialog />
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-4 px-4 py-5 sm:px-7"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
