import { Info } from "lucide-react";

export function MockPreviewBanner() {
  return (
    <div
      role="note"
      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-card px-3.5 py-2 text-xs text-muted-foreground"
    >
      <p className="flex min-w-0 items-center gap-2 leading-snug">
        <Info className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>
          Chế độ mô phỏng luồng (Roadmap Spec) · Dữ liệu minh họa hoạt động
          tương tác cục bộ — chưa kết nối API backend.
        </span>
      </p>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-subtle bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
        <code className="font-mono text-[10.5px]">whole_lot</code>
        <span aria-hidden="true">·</span>
        <span>MVP</span>
      </span>
    </div>
  );
}
