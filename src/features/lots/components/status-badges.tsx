"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  FilePenLine,
  Gauge,
  History,
  Lock,
  RefreshCw,
  ShieldCheck,
  Truck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  GRADING_CARD_STATUS_LABELS,
  LOT_STATUS_LABELS,
  SOURCE_TYPE_LABELS,
  SPEC_STATUS_LABELS,
  type GradingCardStatus,
  type LotStatus,
  type SourceType,
  type SpecEvaluationStatus,
} from "@/features/lots/types";
import { cn } from "@/lib/utils";

const LOT_STATUS_STYLE: Record<
  LotStatus,
  { className: string; Icon: typeof Clock }
> = {
  draft: {
    className: "border-border bg-muted text-foreground",
    Icon: FilePenLine,
  },
  syncing: {
    className:
      "border-status-info/30 bg-status-info-bg text-status-info",
    Icon: RefreshCw,
  },
  awaiting_qa: {
    className:
      "border-status-warn/30 bg-status-warn-bg text-status-warn",
    Icon: Clock,
  },
  graded: {
    className:
      "border-status-ok/30 bg-status-ok-bg text-status-ok",
    Icon: ShieldCheck,
  },
  partially_allocated: {
    className:
      "border-status-info/30 bg-status-info-bg text-status-info",
    Icon: Truck,
  },
  fully_allocated: {
    className:
      "border-status-ok/30 bg-status-ok-bg text-status-ok",
    Icon: CheckCircle2,
  },
  closed: {
    className: "border-border bg-secondary text-muted-foreground",
    Icon: Lock,
  },
};

export function LotStatusBadge({
  status,
  className,
}: {
  status: LotStatus;
  className?: string;
}) {
  const { className: tone, Icon } = LOT_STATUS_STYLE[status];
  return (
    <Badge
      variant="outline"
      className={cn(
        "status-pill inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 text-xs font-medium",
        tone,
        className,
      )}
    >
      <Icon
        className={cn("size-3.5 shrink-0", status === "syncing" && "animate-spin")}
        aria-hidden="true"
      />
      <span>{LOT_STATUS_LABELS[status]}</span>
    </Badge>
  );
}

const CARD_STATUS_STYLE: Record<
  GradingCardStatus,
  { className: string; Icon: typeof Clock }
> = {
  draft: {
    className: "border-status-warn/30 bg-status-warn-bg text-status-warn",
    Icon: FilePenLine,
  },
  signed: {
    className: "border-status-ok/30 bg-status-ok-bg text-status-ok",
    Icon: ShieldCheck,
  },
  superseded: {
    className: "border-border bg-muted text-muted-foreground line-through",
    Icon: History,
  },
};

export function GradingCardStatusBadge({
  status,
  revision,
}: {
  status: GradingCardStatus;
  revision?: number;
}) {
  const { className: tone, Icon } = CARD_STATUS_STYLE[status];
  return (
    <Badge
      variant="outline"
      className={cn(
        "status-pill inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-0.5 text-xs font-medium",
        tone,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>
        {revision ? `r${revision} · ` : ""}
        {GRADING_CARD_STATUS_LABELS[status]}
      </span>
    </Badge>
  );
}

const SPEC_STATUS_STYLE: Record<
  SpecEvaluationStatus,
  { className: string; Icon: typeof CheckCircle2 }
> = {
  eligible: {
    className: "border-status-ok/30 bg-status-ok-bg text-status-ok",
    Icon: CheckCircle2,
  },
  awaiting_measurement: {
    className: "border-status-warn/30 bg-status-warn-bg text-status-warn",
    Icon: AlertTriangle,
  },
  ineligible: {
    className: "border-status-err/30 bg-status-err-bg text-status-err",
    Icon: XCircle,
  },
};

export function SpecStatusBadge({
  status,
  prefix,
  compact = false,
}: {
  status: SpecEvaluationStatus;
  prefix?: string;
  compact?: boolean;
}) {
  const { className: tone, Icon } = SPEC_STATUS_STYLE[status];
  const label = compact
    ? status === "eligible"
      ? "Đạt"
      : status === "awaiting_measurement"
        ? "Chờ đo"
        : "Loại"
    : SPEC_STATUS_LABELS[status];

  return (
    <Badge
      variant="outline"
      className={cn(
        "status-pill inline-flex items-center gap-1 whitespace-nowrap px-2 py-0.5 text-xs font-medium",
        tone,
      )}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span>
        {prefix ? `${prefix}: ` : ""}
        {label}
      </span>
    </Badge>
  );
}

const SOURCE_TYPE_STYLE: Record<
  SourceType,
  { className: string; Icon: typeof Cpu }
> = {
  ai_vision: {
    className: "border-status-info/25 bg-status-info-bg text-status-info",
    Icon: Cpu,
  },
  instrument: {
    className: "border-border bg-secondary text-foreground",
    Icon: Gauge,
  },
  qa: {
    className: "border-status-ok/25 bg-status-ok-bg text-status-ok",
    Icon: UserCheck,
  },
};

export function SourceTypeBadge({ sourceType }: { sourceType: SourceType }) {
  const { className: tone, Icon } = SOURCE_TYPE_STYLE[sourceType];
  return (
    <Badge
      variant="outline"
      className={cn(
        "status-pill inline-flex items-center gap-1 whitespace-nowrap px-2 py-0.5 text-[11px] font-medium",
        tone,
      )}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span>{SOURCE_TYPE_LABELS[sourceType]}</span>
    </Badge>
  );
}
