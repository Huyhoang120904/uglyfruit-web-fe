import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleAlert, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  ok: {
    box: "border-status-ok-border bg-status-ok-bg",
    text: "text-status-ok",
    Icon: CheckCircle2,
  },
  warn: {
    box: "border-status-warn-border bg-status-warn-bg",
    text: "text-status-warn",
    Icon: AlertTriangle,
  },
  err: {
    box: "border-status-err-border bg-status-err-bg",
    text: "text-status-err",
    Icon: CircleAlert,
  },
  info: {
    box: "border-status-info-border bg-status-info-bg",
    text: "text-status-info",
    Icon: Info,
  },
} as const;

/** Cảnh báo viền đủ 4 cạnh + icon dẫn đầu (Component Kit v2, mục 4). */
export function InlineAlert({
  tone,
  title,
  children,
  action,
  className,
}: {
  tone: keyof typeof TONES;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { box, text, Icon } = TONES[tone];
  return (
    <div
      role={tone === "err" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-[13px]",
        box,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", text)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={cn("font-semibold", text)}>{title}</p>
        {children ? (
          <div className="mt-0.5 text-xs text-foreground">{children}</div>
        ) : null}
      </div>
      {action}
    </div>
  );
}
