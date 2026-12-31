"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogOut, Route } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { UserAvatar } from "@/components/media/user-avatar";
import { Button } from "@/components/ui/button";
import { useCurrentUser, useLogout } from "@/app/(auth)/_queries";
import { ROLE_LABELS, defaultPortalForRole } from "@/lib/roles";

export function ConsolidationTopBar() {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();
  const backHref = defaultPortalForRole(user?.role);
  const backTarget = backHref === "/login" ? "/" : backHref;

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
    <header className="z-30 flex min-h-12 w-full shrink-0 flex-wrap items-center justify-between gap-2 border-b border-sidebar-border bg-sidebar px-3 py-1.5 text-sidebar-foreground sm:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
        <Link
          href={backTarget}
          className="flex min-w-0 items-center gap-2 rounded-md pr-1 focus-visible:outline-2 focus-visible:outline-sidebar-ring"
        >
          <BrandMark size="sm" />
          <span className="truncate font-heading text-[15px] font-semibold tracking-[-0.02em] text-[#fffdf8] sm:text-base">
            UglyFruit Supply
          </span>
        </Link>

        <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-sidebar-border bg-sidebar-primary px-2.5 text-[11px] font-semibold tracking-wide text-emerald-400">
          <Route className="size-3" aria-hidden="true" />
          VietMap
        </span>

        <Link
          href={backTarget}
          className="inline-flex h-7.5 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-sidebar-border bg-sidebar-card px-2.5 text-xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-primary hover:text-[#fffdf8]"
        >
          <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Về cổng vận hành</span>
        </Link>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {user ? (
          <>
            <div className="hidden min-w-0 items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-card/80 py-0.5 pl-1 pr-3 sm:flex">
              <UserAvatar
                fullName={user.full_name}
                avatarUrl={user.avatar_url}
                size="xs"
              />
              <span className="max-w-36 truncate text-xs font-medium text-[#fffdf8]">
                {user.full_name}
              </span>
              <span className="text-sidebar-muted" aria-hidden="true">·</span>
              <span className="shrink-0 text-[11px] text-sidebar-muted">
                {ROLE_LABELS[user.role]}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleLogout()}
              disabled={logoutMutation.isPending}
              className="h-7.5 gap-1.5 rounded-md border-sidebar-border bg-transparent px-2.5 text-xs font-medium text-[#fffdf8] hover:bg-sidebar-card hover:text-[#fffdf8]"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </Button>
          </>
        ) : (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-7.5 rounded-md border-sidebar-border bg-transparent px-3 text-xs font-medium text-[#fffdf8] hover:bg-sidebar-card hover:text-[#fffdf8]"
          >
            <Link href="/login">Đăng nhập</Link>
          </Button>
        )}
      </div>
    </header>
  );
}
