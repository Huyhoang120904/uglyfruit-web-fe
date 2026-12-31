import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-subtle text-muted-foreground">
        <Inbox className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-heading">{title}</p>
        {children ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{children}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
