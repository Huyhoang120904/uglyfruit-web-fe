"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useCurrentUser } from "@/app/(auth)/_queries";
import { canRoleAccessPath, defaultPortalForRole } from "@/lib/roles";

export function AuthGuard({
  mode,
  children,
}: {
  mode: "portal" | "onboarding" | "guest";
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, isLoading } = useCurrentUser();

  useEffect(() => {
    if (isLoading) return;

    if (mode === "portal") {
      if (!user) {
        const next = encodeURIComponent(pathname || "/grower");
        router.replace(`/login?next=${next}`);
        return;
      }
      if (!user.onboarding_completed) {
        router.replace("/onboarding");
        return;
      }
      if (!canRoleAccessPath(user.role, pathname)) {
        router.replace(defaultPortalForRole(user.role));
      }
      return;
    }

    if (mode === "onboarding") {
      if (!user) {
        router.replace("/login?next=/onboarding");
        return;
      }
      if (
        user.onboarding_completed &&
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("mode") === "edit"
      ) {
        router.replace("/organization");
      }
      return;
    }

    if (mode === "guest" && user) {
      router.replace(
        user.onboarding_completed
          ? defaultPortalForRole(user.role)
          : "/onboarding",
      );
    }
  }, [isLoading, mode, pathname, router, user]);

  if (mode === "guest") {
    if (!isLoading && user) {
      return null;
    }
    return <>{children}</>;
  }

  const blocked =
    mode === "portal"
      ? isLoading ||
        !user ||
        !user.onboarding_completed ||
        !canRoleAccessPath(user.role, pathname)
      : isLoading || !user;

  if (blocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        <div className="inline-flex items-center gap-2 text-sm font-medium">
          <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
          <span>Đang kiểm tra phiên đăng nhập…</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
