"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  ChevronsUpDown,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Smartphone,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { UserAvatar } from "@/components/media/user-avatar";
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
  ADMIN_WORKSPACE_ORDER,
  WORKSPACES,
  getNavForWorkspace,
  getPageMeta,
  resolveWorkspace,
  type NavBadgeTone,
  type PortalNavItem,
} from "@/lib/portal-nav";
import {
  ROLE_LABELS,
  canRoleCreateLot,
  canRoleGradeOrSign,
  canRoleReserveLot,
} from "@/lib/roles";
import { useOpsUIStore } from "@/store/ops-ui-provider";
import { cn } from "@/lib/utils";

const BADGE_TONE_CLASSES: Record<NavBadgeTone, string> = {
  emerald: "bg-emerald-500 text-emerald-950",
  warn: "bg-amber-500/20 text-amber-300",
  err: "bg-red-500/20 text-red-300",
  neutral: "bg-zinc-800 text-zinc-300",
};

function isNavItemActive(pathname: string, item: PortalNavItem): boolean {
  if (item.external) return false;
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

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

  const activeWorkspaceKey = resolveWorkspace(user?.role, pathname);
  const workspace = getNavForWorkspace(activeWorkspaceKey);
  const isAdmin = user?.role === "admin";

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
    <div className="flex h-full flex-col justify-between bg-sidebar px-2.5 py-3.5 text-sidebar-foreground">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Link
          href="/"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-2 border-b border-sidebar-border pb-3",
            collapsed ? "justify-center px-0" : "px-2",
          )}
        >
          <BrandMark size="sm" />
          {!collapsed ? (
            <div className="min-w-0 leading-tight">
              <p className="truncate font-heading text-[14px] font-semibold tracking-[-0.02em] text-white">
                UglyFruit Supply
              </p>
              <p className="truncate text-[10.5px] text-sidebar-muted">
                Cổng vận hành chuỗi cung
              </p>
            </div>
          ) : null}
        </Link>

        <nav aria-label="Điều hướng cổng vận hành" className="mt-3 space-y-4">
          {isAdmin && !collapsed ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Chuyển không gian làm việc"
                  className="flex h-8.5 w-full items-center justify-between gap-2 rounded-md border border-sidebar-border bg-sidebar-card px-2.5 text-left text-xs font-medium text-white transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-1.5 shrink-0 rounded-full bg-emerald-500"
                      aria-hidden="true"
                    />
                    <span className="truncate">{workspace.shortLabel}</span>
                  </span>
                  <ChevronsUpDown
                    className="size-3.5 shrink-0 text-sidebar-muted"
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="bottom" align="start" className="w-52">
                <DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground">
                  Chuyển không gian (Admin)
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ADMIN_WORKSPACE_ORDER.map((key) => {
                  const target = WORKSPACES[key];
                  const selected = key === activeWorkspaceKey;
                  return (
                    <DropdownMenuItem
                      key={key}
                      onSelect={() => {
                        onNavigate?.();
                        router.push(target.defaultHref);
                      }}
                      className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium"
                    >
                      <span className="truncate">{target.shortLabel}</span>
                      {selected ? (
                        <Check
                          className="size-3.5 shrink-0 text-accent-ink"
                          aria-hidden="true"
                        />
                      ) : null}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}

          <div className="space-y-0.5">
            {!collapsed ? (
              <p className="mb-1 px-2.5 text-[10px] font-medium uppercase tracking-[0.07em] text-sidebar-muted/75">
                {workspace.sectionTitle}
              </p>
            ) : null}
            {workspace.items.map((item) => {
              const active = isNavItemActive(pathname, item);
              const Icon = item.Icon;
              return (
                <Link
                  key={`${workspace.key}-${item.href}`}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors",
                    collapsed ? "justify-center px-0" : "",
                    active
                      ? "bg-sidebar-primary font-semibold text-sidebar-primary-foreground"
                      : "font-medium text-sidebar-foreground/85 hover:bg-sidebar-card hover:text-white",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {!collapsed ? (
                    <>
                      <span className="min-w-0 flex-1 truncate">
                        {item.label}
                      </span>
                      {item.external ? (
                        <ArrowUpRight
                          className="size-3 shrink-0 text-sidebar-muted"
                          aria-hidden="true"
                        />
                      ) : item.badge ? (
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-1 font-mono text-[10px] font-medium leading-none tabular-nums",
                            BADGE_TONE_CLASSES[item.badge.tone],
                          )}
                        >
                          {item.badge.text}
                        </span>
                      ) : active ? (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-emerald-500"
                          aria-hidden="true"
                        />
                      ) : null}
                    </>
                  ) : null}
                </Link>
              );
            })}
          </div>

          <div className="space-y-0.5 border-t border-sidebar-border pt-3">
            {!collapsed ? (
              <p className="mb-1 px-2.5 text-[10px] font-medium uppercase tracking-[0.07em] text-sidebar-muted/75">
                Tổ chức &amp; Truy xuất
              </p>
            ) : null}
            {(() => {
              const orgActive =
                pathname === "/organization" ||
                pathname.startsWith("/organization/");
              return (
                <Link
                  href="/organization"
                  onClick={onNavigate}
                  aria-current={orgActive ? "page" : undefined}
                  title={collapsed ? "Hồ sơ tổ chức" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors",
                    collapsed ? "justify-center px-0" : "",
                    orgActive
                      ? "bg-sidebar-primary font-semibold text-sidebar-primary-foreground"
                      : "font-medium text-sidebar-foreground/80 hover:bg-sidebar-card hover:text-white",
                  )}
                >
                  <Building2 className="size-4 shrink-0" aria-hidden="true" />
                  {!collapsed ? (
                    <>
                      <span className="min-w-0 flex-1 truncate">
                        Hồ sơ tổ chức
                      </span>
                      {orgActive ? (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-emerald-500"
                          aria-hidden="true"
                        />
                      ) : null}
                    </>
                  ) : null}
                </Link>
              );
            })()}

            <Link
              href="/trace/LOT-DN-04"
              onClick={onNavigate}
              title={collapsed ? "QR công khai (Tầng 1)" : undefined}
              className={cn(
                "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-card hover:text-white",
                collapsed ? "justify-center px-0" : "",
              )}
            >
              <QrCode className="size-4 shrink-0" aria-hidden="true" />
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1 truncate">
                    QR công khai (Tầng 1)
                  </span>
                  <ArrowUpRight
                    className="size-3 shrink-0 text-sidebar-muted"
                    aria-hidden="true"
                  />
                </>
              ) : null}
            </Link>

            <Link
              href="/d/TRIP-2612-01"
              onClick={onNavigate}
              title={collapsed ? "Mobile ePOD tài xế" : undefined}
              className={cn(
                "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-card hover:text-white",
                collapsed ? "justify-center px-0" : "",
              )}
            >
              <Smartphone className="size-4 shrink-0" aria-hidden="true" />
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1 truncate">
                    Mobile ePOD tài xế
                  </span>
                  <ArrowUpRight
                    className="size-3 shrink-0 text-sidebar-muted"
                    aria-hidden="true"
                  />
                </>
              ) : null}
            </Link>

            <Link
              href="/"
              onClick={onNavigate}
              title={collapsed ? "Trang chủ" : undefined}
              className={cn(
                "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-sidebar-muted transition-colors hover:bg-sidebar-card hover:text-white",
                collapsed ? "justify-center px-0" : "",
              )}
            >
              <Home className="size-4 shrink-0" aria-hidden="true" />
              {!collapsed ? <span className="truncate">Trang chủ</span> : null}
            </Link>
          </div>
        </nav>
      </div>

      {user ? (
        <div className="border-t border-sidebar-border pt-2.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title={collapsed ? user.full_name : undefined}
                aria-label="Mở menu tài khoản"
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-sidebar-card focus-visible:outline-2 focus-visible:outline-sidebar-ring",
                  collapsed ? "mx-auto size-8 justify-center px-0 py-0" : "",
                )}
              >
                <UserAvatar
                  fullName={user.full_name}
                  avatarUrl={user.avatar_url}
                  size="sm"
                />
                {!collapsed ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold leading-tight text-white">
                        {user.full_name}
                      </p>
                      <p className="truncate text-[11px] leading-tight text-sidebar-muted">
                        {user.primary_org?.name ?? ROLE_LABELS[user.role]}
                      </p>
                    </div>
                    <ChevronsUpDown
                      className="size-3.5 shrink-0 text-sidebar-muted"
                      aria-hidden="true"
                    />
                  </>
                ) : null}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side={collapsed ? "right" : "top"}
              align={collapsed ? "end" : "start"}
              className="w-60"
            >
              <DropdownMenuLabel className="flex items-center gap-2.5">
                <UserAvatar
                  fullName={user.full_name}
                  avatarUrl={user.avatar_url}
                  size="md"
                />
                <div className="min-w-0 space-y-0.5">
                  <span className="block truncate text-sm font-semibold text-heading">
                    {user.full_name}
                  </span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                  <span className="block text-[11px] font-medium text-accent-ink">
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link
                  href="/organization"
                  onClick={onNavigate}
                  className="cursor-pointer"
                >
                  <Building2 className="mr-2 size-4" aria-hidden="true" />
                  Hồ sơ tổ chức
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => void handleLogout()}
                disabled={logoutMutation.isPending}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <LogOut className="mr-2 size-4" aria-hidden="true" />
                Đăng xuất
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}
    </div>
  );
}

export function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebarCollapsed = useOpsUIStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useOpsUIStore((state) => state.toggleSidebar);
  const { data: user } = useCurrentUser();

  const pageMeta = getPageMeta(pathname);

  const roleHint =
    pathname === "/grower"
      ? user && !canRoleCreateLot(user.role)
        ? "Chế độ chỉ xem — chỉ tài khoản Nhà vườn / HTX mới có thể khai báo lô."
        : null
      : pathname === "/qa"
        ? user && !canRoleGradeOrSign(user.role)
          ? "Chế độ chỉ xem — chỉ tài khoản Kiểm định QC/QA mới có thể lập và ký phiếu."
          : null
        : pathname === "/factory" && user && !canRoleReserveLot(user.role)
          ? "Chế độ chỉ xem — chỉ tài khoản Nhà máy chế biến mới có thể giữ chỗ lô."
          : null;

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border transition-[width] duration-200 lg:block",
          sidebarCollapsed ? "w-[58px]" : "w-[232px]",
        )}
      >
        <div className="sticky top-0 h-screen">
          <PortalSidebarContent collapsed={sidebarCollapsed} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2.5 border-b border-border-subtle bg-background/90 px-4 backdrop-blur-xs sm:px-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8 shrink-0 rounded-md lg:hidden"
                  aria-label="Mở menu cổng vận hành"
                >
                  <Menu className="size-4" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[248px] border-0 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Menu UglyFruit Supply</SheetTitle>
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
              className="hidden size-7 shrink-0 rounded-md text-muted-foreground hover:bg-surface-subtle hover:text-heading lg:inline-flex"
              onClick={toggleSidebar}
              aria-label={
                sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"
              }
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-3.5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-3.5" aria-hidden="true" />
              )}
            </Button>

            <div className="flex min-w-0 items-center gap-1.5">
              <span className="hidden truncate text-[12px] font-medium text-muted-foreground md:inline">
                {pageMeta.section}
              </span>
              <span
                className="hidden text-[12px] text-muted-foreground/60 md:inline"
                aria-hidden="true"
              >
                ›
              </span>
              <h1 className="truncate font-heading text-[14.5px] font-semibold leading-tight tracking-[-0.015em] text-heading">
                {pageMeta.title}
              </h1>
            </div>
          </div>

          {user ? (
            <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
              <span className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border-subtle bg-surface-subtle px-2.5 text-[11.5px] font-medium text-muted-foreground tabular-nums">
                <CalendarDays className="size-3 shrink-0" aria-hidden="true" />
                <span suppressHydrationWarning>
                  {new Intl.DateTimeFormat("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  }).format(new Date())}
                </span>
              </span>
              <span className="inline-flex h-7 items-center rounded-md border border-accent-border bg-accent-soft px-2.5 text-[11.5px] font-semibold text-accent-ink">
                {ROLE_LABELS[user.role]}
              </span>
            </div>
          ) : (
            <Button
              asChild
              variant="outline"
              className="h-7.5 rounded-md px-3 text-xs font-medium"
            >
              <Link href="/login">Đăng nhập</Link>
            </Button>
          )}
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col has-data-full-bleed:max-w-none gap-4 px-4 py-4 sm:px-5 lg:px-6"
        >
          {roleHint ? (
            <p
              role="status"
              className="rounded-md border border-status-warn-border bg-status-warn-bg px-3.5 py-2 text-xs font-medium text-status-warn"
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
