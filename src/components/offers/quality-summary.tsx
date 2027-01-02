import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { QUALITY_LABELS, type Quality } from "@/lib/offer-contract";
import { cn } from "@/lib/utils";

const TONES = {
  pass: {
    box: "border-status-ok-border bg-status-ok-bg",
    text: "text-status-ok",
    Icon: CheckCircle2,
  },
  awaiting: {
    box: "border-status-warn-border bg-status-warn-bg",
    text: "text-status-warn",
    Icon: Clock,
  },
  fail: {
    box: "border-status-err-border bg-status-err-bg",
    text: "text-status-err",
    Icon: XCircle,
  },
} as const;

/** Kết luận chất lượng bằng chữ, kèm lý do và lưu ý do máy chủ trả về. */
export function QualitySummary({
  quality,
  blocksConfirm = false,
}: {
  quality: Quality;
  /** Xưởng đang chờ chốt nhưng chất lượng chưa cho phép. */
  blocksConfirm?: boolean;
}) {
  const { box, text, Icon } = TONES[quality.status];
  return (
    <div className={cn("flex items-start gap-2 rounded-md border px-3 py-2", box)}>
      <Icon className={cn("mt-0.5 size-3.5 shrink-0", text)} aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-0.5 text-xs">
        <p className={cn("font-semibold", text)}>
          {blocksConfirm ? "Chưa thể chốt. " : ""}Chất lượng:{" "}
          {QUALITY_LABELS[quality.status]}
        </p>
        {quality.reasons.map((reason) => (
          <p key={reason} className="break-words text-foreground">
            {reason}
          </p>
        ))}
        {quality.warnings.map((warning) => (
          <p key={warning} className="break-words text-foreground">
            Lưu ý: {warning}
          </p>
        ))}
      </div>
    </div>
  );
}
