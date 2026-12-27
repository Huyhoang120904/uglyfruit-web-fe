"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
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
    <AuthGuard mode="onboarding">
      <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex min-h-12 max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="sm" />
            <div className="min-w-0">
              <p className="truncate font-heading text-[15px] font-semibold tracking-[-0.02em] leading-tight text-[#fffdf8]">
                UglyFruit Supply
              </p>
              <p className="truncate text-[11px] font-medium text-sidebar-muted">
                Thiết lập hồ sơ đơn vị
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2.5">
            {user ? (
              <div className="hidden items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-card/80 px-3.5 py-1.5 text-xs sm:flex">
                <ShieldCheck
                  className="size-3.5 shrink-0 text-[#f2bf56]"
                  aria-hidden="true"
                />
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="max-w-44 truncate font-medium text-[#fffdf8]">
                    {user.full_name}
                  </span>
                  <span className="text-sidebar-muted" aria-hidden="true">·</span>
                  <span className="truncate text-[11px] text-sidebar-muted">
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>
              </div>
            ) : null}

            <Button
              type="button"
              variant="outline"
              onClick={() => void handleLogout()}
              disabled={logoutMutation.isPending}
              className="h-8 gap-1.5 rounded-md border-sidebar-border bg-transparent px-3 text-xs font-medium text-[#fffdf8] hover:bg-sidebar-card hover:text-[#fffdf8]"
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
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6"
      >
        {children}
      </main>
      </div>
    </AuthGuard>
  );
}
