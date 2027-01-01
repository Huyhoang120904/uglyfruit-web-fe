import { Cpu, Gauge, Sprout, UserCheck } from "lucide-react";
import {
  GRADING_CARD_STATUS_LABELS,
  LOT_STATUS_LABELS,
  SOURCE_TYPE_LABELS,
  SPEC_STATUS_LABELS,
  type GradingCardStatus,
  type LotStatus,
  type SourceType,
  type SpecEvaluationStatus,
} from "@/lib/lot-contract";
import { cn } from "@/lib/utils";

type DotTone = "ok" | "warn" | "err" | "info" | "neutral";

const DOT_TONES: Record<DotTone, { text: string; dot: string }> = {
  ok: { text: "text-status-ok", dot: "bg-status-ok" },
  warn: { text: "text-status-warn", dot: "bg-status-warn" },
  err: { text: "text-status-err", dot: "bg-status-err-bar" },
  info: { text: "text-status-info", dot: "bg-status-info" },
  neutral: { text: "text-muted-foreground", dot: "bg-muted-foreground/60" },
};

/** Trạng thái = chấm 6px + chữ, không viền, không pill (Component Kit v2). */
export function StatusDot({
  tone,
  children,
  pulse = false,
  className,
}: {
  tone: DotTone;
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium",
        DOT_TONES[tone].text,
        className,
      )}
    >
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          DOT_TONES[tone].dot,
          pulse && "animate-pulse",
        )}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

const LOT_STATUS_TONE: Record<LotStatus, DotTone> = {
  draft: "neutral",
  syncing: "info",
  awaiting_qa: "warn",
  graded: "ok",
  partially_allocated: "info",
  fully_allocated: "ok",
  closed: "neutral",
  cancelled: "err",
};

export function LotStatusBadge({
  status,
  className,
}: {
  status: LotStatus;
  className?: string;
}) {
  return (
    <StatusDot
      tone={LOT_STATUS_TONE[status]}
      pulse={status === "syncing"}
      className={className}
    >
      {LOT_STATUS_LABELS[status]}
    </StatusDot>
  );
}

const CARD_STATUS_TONE: Record<GradingCardStatus, DotTone> = {
  draft: "warn",
  signed: "ok",
  superseded: "neutral",
};

export function GradingCardStatusBadge({
  status,
  revision,
}: {
  status: GradingCardStatus;
  revision?: number;
}) {
  return (
    <StatusDot
      tone={CARD_STATUS_TONE[status]}
      className={status === "superseded" ? "line-through" : undefined}
    >
      {revision ? `r${revision} · ` : ""}
      {GRADING_CARD_STATUS_LABELS[status]}
    </StatusDot>
  );
}

const SPEC_STATUS_TONE: Record<SpecEvaluationStatus, DotTone> = {
  eligible: "ok",
  awaiting_measurement: "warn",
  ineligible: "err",
};

export function SpecStatusBadge({
  status,
  label,
}: {
  status: SpecEvaluationStatus;
  label?: string;
}) {
  return (
    <StatusDot tone={SPEC_STATUS_TONE[status]}>
      {label ?? SPEC_STATUS_LABELS[status]}
    </StatusDot>
  );
}

const SOURCE_TYPE_ICON: Record<SourceType, typeof Cpu> = {
  ai_vision: Cpu,
  instrument: Gauge,
  qa: UserCheck,
  grower: Sprout,
};

export function SourceTypeBadge({ sourceType }: { sourceType: SourceType }) {
  const Icon = SOURCE_TYPE_ICON[sourceType];
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-border-subtle bg-card px-1.5 py-0.5 text-[11.5px] font-medium text-foreground">
      <Icon className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
      {SOURCE_TYPE_LABELS[sourceType]}
    </span>
  );
}
