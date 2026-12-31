import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type KpiItem = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** `ok` tô số xanh, `warn` tô số cam. Chỉ dùng khi con số cần chú ý. */
  tone?: "default" | "ok" | "warn";
  /** Tô nền cả ô, dành cho việc đang tồn đọng. */
  highlight?: boolean;
};

const VALUE_TONE = {
  default: "text-heading",
  ok: "text-status-ok",
  warn: "text-status-warn",
} as const;

export function KpiStrip({
  label,
  items,
}: {
  label: string;
  items: KpiItem[];
}) {
  return (
    <dl
      aria-label={label}
      className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle md:grid-cols-4"
    >
      {items.map(({ label: name, value, hint, tone = "default", highlight }) => (
        <div
          key={name}
          className={cn("px-4 py-3", highlight ? "bg-status-warn-bg" : "bg-card")}
        >
          <dt
            className={cn(
              "text-xs font-medium",
              highlight ? "text-status-warn" : "text-muted-foreground",
            )}
          >
            {name}
          </dt>
          <dd
            className={cn(
              "mt-0.5 font-heading text-xl font-semibold leading-tight tracking-[-0.015em] tabular-nums",
              VALUE_TONE[tone],
            )}
          >
            {value}
          </dd>
          {hint ? (
            <dd
              className={cn(
                "mt-0.5 truncate text-[11.5px] tabular-nums",
                highlight ? "text-status-warn" : "text-muted-foreground",
              )}
            >
              {hint}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
