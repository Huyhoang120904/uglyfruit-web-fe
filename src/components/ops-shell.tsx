"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  Leaf,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  Truck,
  WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";
import { useOpsUIStore } from "@/store/ops-ui-provider";
import { ALL_USER_ROLES, ROLE_LABELS } from "@/store/ops-ui-store";

interface NavItem {
  href: string;
  label: string;
  Icon: typeof LayoutDashboard;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Bàn điều hành", Icon: LayoutDashboard },
  { href: "/lots", label: "Lô xoài & QA", Icon: ClipboardCheck },
];

function SidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-4">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
          <Leaf className="size-4" aria-hidden="true" />
        </div>
        {!collapsed ? (
          <div className="min-w-0">
            <p className="truncate font-heading text-sm font-bold leading-tight text-sidebar-foreground">
              UglyFruit Supply
            </p>
            <p className="truncate font-mono text-[10px] text-sidebar-foreground/70">
              Vận hành thu mua B2B
            </p>
          </div>
        ) : null}
      </div>

      <nav aria-label="Điều hướng chính" className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {!collapsed ? <span className="truncate">{label}</span> : null}
            </Link>
          );
        })}

        {!collapsed ? (
          <div className="pt-5">
            <p className="px-3 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-sidebar-foreground/55">
              Phân hệ kế tiếp
            </p>
            <div className="space-y-1 px-3 py-1.5 text-xs text-sidebar-foreground/65">
              <div className="flex items-center gap-2.5 py-1">
                <Truck className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Chuyến xe & cổng cân</span>
              </div>
              <div className="flex items-center gap-2.5 py-1">
                <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Đối soát sai lệch TT17</span>
              </div>
            </div>
          </div>
        ) : null}
      </nav>

      {!collapsed ? (
        <div className="border-t border-sidebar-border p-4 text-[11px] text-sidebar-foreground/70">
          <p className="font-mono">MVP v0.1 · Đồng Nai / Tiền Giang</p>
        </div>
      ) : null}
    </div>
  );
}

function HealthStatusPill() {
  const healthQuery = useBackendHealth();
  const data = healthQuery.data;

  if (healthQuery.isLoading) {
    return (
      <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs">
        <Activity className="size-3.5 animate-pulse" aria-hidden="true" />
        <span>Đang kiểm tra API…</span>
      </Badge>
    );
  }

  if (data?.status === "connected") {
    return (
      <Badge
        variant="outline"
        className="status-pill gap-1.5 border-status-ok/30 bg-status-ok-bg px-2.5 py-1 text-xs text-status-ok"
      >
        <Activity className="size-3.5" aria-hidden="true" />
        <span>
          API sẵn sàng
          {data.latencyMs !== null ? ` · ${Math.round(data.latencyMs)}ms` : ""}
        </span>
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="status-pill gap-1.5 border-status-warn/30 bg-status-warn-bg px-2.5 py-1 text-xs text-status-warn"
    >
      <WifiOff className="size-3.5" aria-hidden="true" />
      <span>Chế độ thí điểm (Offline)</span>
    </Badge>
  );
}

export function OpsShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const sidebarCollapsed = useOpsUIStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useOpsUIStore((state) => state.toggleSidebar);
  const activeRolePreview = useOpsUIStore((state) => state.activeRolePreview);
  const setActiveRolePreview = useOpsUIStore(
    (state) => state.setActiveRolePreview,
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop rail */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border transition-[width] duration-200 md:block",
          sidebarCollapsed ? "w-16" : "w-60",
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent collapsed={sidebarCollapsed} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-2">
            {/* Mobile drawer trigger */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 md:hidden"
                  aria-label="Mở menu điều hướng"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 border-0 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Menu UglyFruit Supply</SheetTitle>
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
              className="hidden size-10 md:inline-flex"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-4" aria-hidden="true" />
              )}
            </Button>

            <HealthStatusPill />
          </div>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="min-h-10 gap-2 text-xs sm:text-sm">
                  <span className="hidden text-muted-foreground sm:inline">
                    Vai trò:
                  </span>
                  <span className="font-semibold">
                    {ROLE_LABELS[activeRolePreview]}
                  </span>
                  <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Xem trước phân quyền (7 vai trò)</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ALL_USER_ROLES.map((role) => (
                  <DropdownMenuItem
                    key={role}
                    onSelect={() => setActiveRolePreview(role)}
                    className={cn(
                      "min-h-9 cursor-pointer",
                      activeRolePreview === role && "font-semibold",
                    )}
                  >
                    {ROLE_LABELS[role]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
