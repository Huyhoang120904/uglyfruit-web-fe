"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ClipboardCheck,
  Factory,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sprout,
  ThermometerSnowflake,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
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
} from "@/components/animate-ui/components/radix/sheet";
import { useCurrentUser, useLogout } from "@/app/(auth)/_queries";
import {
  ROLE_LABELS,
  canRoleCreateLot,
  canRoleGradeOrSign,
  canRoleReserveLot,
} from "@/lib/roles";
import { useOpsUIStore } from "@/store/ops-ui-provider";
import { cn } from "@/lib/utils";

const PORTAL_NAV = [
  {
    href: "/grower",
    label: "Nhà vườn / HTX",
    sub: "Khai báo & theo dõi lô",
    Icon: Sprout,
  },
  {
    href: "/factory",
    label: "Nhà máy chế biến",
    sub: "Soi spec & giữ chỗ kg",
    Icon: Factory,
  },
  {
    href: "/qa",
    label: "Kiểm định QA/QC",
    sub: "Ma trận 3 xưởng & ký số",
    Icon: ClipboardCheck,
  },
];

function PortalSidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Cache đã được xoá trong useLogout onError
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="flex h-full flex-col justify-between bg-sidebar px-4 py-5 text-sidebar-foreground">
      <div>
        <Link
          href="/"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-2.5 border-b border-sidebar-border pb-4",
            collapsed ? "justify-center px-0" : "px-1",
          )}
        >
          <BrandMark />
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
        </Link>

        <nav aria-label="Điều hướng cổng vận hành" className="mt-4 space-y-1">
          {PORTAL_NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.Icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                  collapsed ? "justify-center px-0" : "",
                  active
                    ? "bg-sidebar-primary font-bold text-white"
                    : "font-medium text-sidebar-foreground hover:bg-sidebar-card hover:text-white",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {!collapsed ? (
                  <span className="min-w-0">
                    <span className="block truncate leading-tight">
                      {item.label}
                    </span>
                    <span
                      className={cn(
                        "block truncate text-[11px]",
                        active ? "text-white/85" : "text-sidebar-muted",
                      )}
                    >
                      {item.sub}
                    </span>
                  </span>
                ) : null}
              </Link>
            );
          })}

          <Link
            href="/"
            onClick={onNavigate}
            title={collapsed ? "Trang chủ" : undefined}
            className={cn(
              "mt-3 flex min-h-10 items-center gap-2.5 rounded-md border border-sidebar-border px-3 text-xs font-semibold text-sidebar-muted transition-colors hover:bg-sidebar-card hover:text-white",
              collapsed ? "justify-center px-0" : "",
            )}
          >
            <Home className="size-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>Trang chủ giới thiệu</span> : null}
          </Link>
        </nav>
      </div>

      {!collapsed ? (
        <div className="space-y-3 border-t border-sidebar-border pt-3.5">
          <div className="rounded-md border border-sidebar-border bg-sidebar-card p-2.5 font-mono text-[11px] leading-relaxed text-[#E0F2FE] tabular-nums">
            <p className="font-semibold text-white">KHO MÁT XUÂN LỘC</p>
            <p>11,5°C · 88% RH · ≤ 36H</p>
            <p>Đồng Nai · Tiền Giang</p>
          </div>

          {user ? (
            <div className="space-y-2 rounded-md border border-sidebar-border bg-sidebar-card/70 p-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">
                  {user.full_name}
                </p>
                <p className="truncate font-mono text-[10px] text-sidebar-muted">
                  {ROLE_LABELS[user.role]}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleLogout()}
                disabled={logoutMutation.isPending}
                className="h-9 w-full gap-1.5 border-sidebar-border bg-transparent text-xs font-semibold text-white hover:bg-sidebar hover:text-white"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span>Đăng xuất</span>
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebarCollapsed = useOpsUIStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useOpsUIStore((state) => state.toggleSidebar);
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();

  const heading = pathname.startsWith("/grower")
    ? "Cổng Nhà vườn / HTX"
    : pathname.startsWith("/factory")
      ? "Cổng Nhà máy chế biến"
      : "Ma Trận Tương Thích Xưởng & Cửa Sổ Độ Tươi";

  const roleHint = pathname.startsWith("/grower")
    ? user && !canRoleCreateLot(user.role)
      ? "Chế độ xem (cần quyền grower / qa / admin để tạo lô)"
      : null
    : pathname.startsWith("/factory")
      ? user && !canRoleReserveLot(user.role)
        ? "Chế độ xem (cần quyền buyer / dispatcher / admin để giữ chỗ kg)"
        : null
      : user && !canRoleGradeOrSign(user.role)
        ? "Chế độ xem (cần quyền qa_reviewer / admin để lập & ký phiếu)"
        : null;

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Cache đã được xoá trong useLogout onError
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border transition-[width] duration-200 lg:block",
          sidebarCollapsed ? "w-[72px]" : "w-60",
        )}
      >
        <div className="sticky top-0 h-screen">
          <PortalSidebarContent collapsed={sidebarCollapsed} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[68px] flex-wrap items-center justify-between gap-2.5 border-b border-border bg-card px-4 py-2 sm:px-7 xl:flex-nowrap">
          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-11 shrink-0 rounded-md lg:hidden"
                  aria-label="Mở menu cổng vận hành"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 border-0 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Menu UglyFruit QC</SheetTitle>
                </SheetHeader>
                <PortalSidebarContent
                  collapsed={false}
                  onNavigate={() => setMobileOpen(false)}
                />
              </SheetContent>
            </Sheet>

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
              {heading}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-accent-border bg-accent-soft px-2.5 font-mono text-[11px] font-bold text-accent-ink tabular-nums md:inline-flex">
              <ThermometerSnowflake className="size-3.5 shrink-0" aria-hidden="true" />
              <span>11,5°C · ≤ 36h</span>
            </div>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-9 gap-1.5 rounded-md border-border px-2.5 text-xs font-semibold text-heading"
                  >
                    <span className="max-w-32 truncate">{user.full_name}</span>
                    <ChevronDown
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="space-y-0.5">
                    <span className="block text-sm font-bold text-heading">
                      {user.full_name}
                    </span>
                    <span className="block font-mono text-[11px] font-normal text-muted-foreground">
                      {user.email} · {ROLE_LABELS[user.role]}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/grower" className="cursor-pointer">
                      <Sprout className="mr-2 size-4" aria-hidden="true" />
                      Cổng Nhà vườn / HTX
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/factory" className="cursor-pointer">
                      <Factory className="mr-2 size-4" aria-hidden="true" />
                      Cổng Nhà máy chế biến
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/qa" className="cursor-pointer">
                      <ClipboardCheck className="mr-2 size-4" aria-hidden="true" />
                      Cổng Kiểm định QA/QC
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => void handleLogout()}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 size-4" aria-hidden="true" />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                asChild
                variant="outline"
                className="h-9 rounded-md px-3 text-xs font-semibold"
              >
                <Link href="/login">Đăng nhập</Link>
              </Button>
            )}
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-4 px-4 py-5 sm:px-7"
        >
          {roleHint ? (
            <p
              role="status"
              className="rounded-md border border-status-warn-border bg-status-warn-bg px-3.5 py-2 text-xs font-semibold text-status-warn"
            >
              {roleHint}
            </p>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
