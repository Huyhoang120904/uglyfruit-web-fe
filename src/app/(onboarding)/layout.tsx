"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { useCurrentUser, useLogout } from "@/app/(auth)/_queries";
import { ROLE_LABELS } from "@/lib/roles";

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Cache cleared inside useLogout
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <BrandMark />
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-extrabold leading-tight text-white">
                UglyFruit Supply
              </p>
              <p className="truncate text-[11px] font-medium text-sidebar-muted">
                Thiết lập hồ sơ định danh &amp; đơn vị vận hành
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2.5">
            {user ? (
              <div className="hidden items-center gap-2 rounded-md border border-sidebar-border bg-sidebar-card px-2.5 py-1.5 text-xs sm:flex">
                <ShieldCheck
                  className="size-3.5 shrink-0 text-sidebar-muted"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="max-w-44 truncate font-bold text-white">
                    {user.full_name}
                  </p>
                  <p className="truncate font-mono text-[10px] text-sidebar-muted">
                    {ROLE_LABELS[user.role]}
                  </p>
                </div>
              </div>
            ) : null}

            <Button
              type="button"
              variant="outline"
              onClick={() => void handleLogout()}
              disabled={logoutMutation.isPending}
              className="h-9 gap-1.5 border-sidebar-border bg-transparent px-3 text-xs font-semibold text-white hover:bg-sidebar-card hover:text-white"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </Button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6"
      >
        {children}
      </main>
    </div>
  );
}
