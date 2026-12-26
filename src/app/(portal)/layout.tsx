import type { ReactNode } from "react";
import { PortalShell } from "@/app/(portal)/_components/portal-shell";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return <PortalShell>{children}</PortalShell>;
}
