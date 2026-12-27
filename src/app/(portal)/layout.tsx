import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth-guard";
import { PortalShell } from "@/app/(portal)/_components/portal-shell";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard mode="portal">
      <PortalShell>{children}</PortalShell>
    </AuthGuard>
  );
}
