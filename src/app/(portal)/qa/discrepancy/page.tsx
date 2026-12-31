"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  MessageSquarePlus,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MOCK_DISCREPANCIES,
  type MockDiscrepancy,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type SeverityFilter = "all" | "err" | "pending_ai" | "sent";

const FEEDBACK_TAGS = [
  "Ánh sáng tại điểm gom làm sai lệch ước lượng màu/độ chín",
  "Cần bổ sung mẫu hiệu chỉnh °Brix theo giống xoài",
  "Sai số do bao bì sọt hoặc bóng râm khi chụp ảnh",
  "Đề xuất gắn cờ kiểm tra lại mẫu trước khi ký số",
];

function parseNumericDelta(label: string): number {
  const normalized = label.replace("−", "-").replace("%", "").trim();
  const val = Number.parseFloat(normalized);
  return Number.isFinite(val) ? Math.abs(val) : 0;
}

function getSeverityBarPct(item: MockDiscrepancy): number {
  const mag = parseNumericDelta(item.deltaLabel);
  if (item.metric === "°Brix") {
    return Math.min(100, Math.round((mag / 2.5) * 100));
  }
  return Math.min(100, Math.round((mag / 5) * 100));
}

export default function QADiscrepancyPage() {
  const [items, setItems] = useState<MockDiscrepancy[]>(MOCK_DISCREPANCIES);
  const [filter, setFilter] = useState<SeverityFilter>("all");
  const [activeTarget, setActiveTarget] = useState<MockDiscrepancy | null>(null);
  const [selectedTag, setSelectedTag] = useState(FEEDBACK_TAGS[0]);
  const [note, setNote] = useState("");

  const stats = useMemo(() => {
    const percentDeltas = items
      .filter((item) => item.deltaLabel.includes("%"))
      .map((item) => parseNumericDelta(item.deltaLabel));
    const avgPct =
      percentDeltas.length > 0
        ? percentDeltas.reduce((sum, v) => sum + v, 0) / percentDeltas.length
        : 0;
    const alertCount = items.filter((item) => item.severity === "err").length;
    const pendingFeedback = items.filter((item) => !item.feedbackSent).length;
    const sentFeedback = items.filter((item) => item.feedbackSent).length;

    return {
      avgPct,
      alertCount,
      pendingFeedback,
      sentFeedback,
      pctCount: percentDeltas.length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === "err") return items.filter((item) => item.severity === "err");
    if (filter === "pending_ai")
      return items.filter((item) => !item.feedbackSent);
    if (filter === "sent") return items.filter((item) => item.feedbackSent);
    return items;
  }, [filter, items]);

  function openFeedbackDialog(item: MockDiscrepancy) {
    setActiveTarget(item);
    setSelectedTag(FEEDBACK_TAGS[0]);
    setNote("");
  }

  function handleSendFeedback() {
    if (!activeTarget) return;
    setItems((prev) =>
      prev.map((item) =>
        item.id === activeTarget.id ? { ...item, feedbackSent: true } : item,
      ),
    );
    toast.success(
      `Đã gửi phản hồi hiệu chỉnh AI Vision cho ${activeTarget.lotCode} (${activeTarget.metric}).`,
    );
    setActiveTarget(null);
  }

  const filterChips: Array<{ id: SeverityFilter; label: string; count: number }> = [
    { id: "all", label: "Tất cả", count: items.length },
    { id: "err", label: "Lệch lớn", count: stats.alertCount },
    { id: "pending_ai", label: "Chờ phản hồi AI", count: stats.pendingFeedback },
    { id: "sent", label: "Đã gửi AI", count: stats.sentFeedback },
  ];

  return (
    <div className="flex flex-col gap-4">
      <MockPreviewBanner />

      <dl
        aria-label="Chỉ số sai lệch kiểm định từ xa và cổng xưởng"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle lg:grid-cols-4"
      >
        <div className="bg-card px-4 py-3">
          <dt className="text-xs font-medium text-muted-foreground">
            Độ lệch % trung bình
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {stats.avgPct.toLocaleString("vi-VN", {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}
            %
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
            Tính trên {stats.pctCount} chỉ tiêu phần trăm
          </p>
        </div>

        <div
          className={cn(
            "px-4 py-3",
            stats.alertCount > 0 ? "bg-status-err-bg" : "bg-card",
          )}
        >
          <dt className="text-xs font-medium text-muted-foreground">
            Cảnh báo lệch lớn
          </dt>
          <dd
            className={cn(
              "mt-1 font-heading text-xl font-semibold tabular-nums",
              stats.alertCount > 0 ? "text-status-err" : "text-heading",
            )}
          >
            {stats.alertCount} chỉ tiêu
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Cần đối chiếu mẫu lưu cổng
          </p>
        </div>

        <div
          className={cn(
            "px-4 py-3",
            stats.pendingFeedback > 0 ? "bg-status-warn-bg" : "bg-card",
          )}
        >
          <dt className="text-xs font-medium text-muted-foreground">
            Chờ phản hồi AI Vision
          </dt>
          <dd
            className={cn(
              "mt-1 font-heading text-xl font-semibold tabular-nums",
              stats.pendingFeedback > 0 ? "text-status-warn" : "text-heading",
            )}
          >
            {stats.pendingFeedback} mục
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Đưa vào tập hiệu chỉnh mô hình
          </p>
        </div>

        <div
          className={cn(
            "px-4 py-3",
            stats.sentFeedback > 0 ? "bg-status-ok-bg" : "bg-card",
          )}
        >
          <dt className="text-xs font-medium text-muted-foreground">
            Đã gửi hiệu chỉnh AI
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-status-ok tabular-nums">
            {stats.sentFeedback} mục
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Không thay đổi phiếu ký lịch sử
          </p>
        </div>
      </dl>

      <section
        aria-label="Bảng đối chiếu KCS từ xa và thực đo tại cổng"
        className="overflow-hidden rounded-xl border border-border bg-card"
      >
        <div className="flex flex-col gap-2.5 border-b border-border-subtle px-4 py-3 md:flex-row md:items-center md:justify-between">
          <h2 className="font-heading text-sm font-semibold text-heading">
            Đối chiếu KCS từ xa và thực cân tại cổng
          </h2>

          <div
            role="group"
            aria-label="Lọc theo mức độ sai lệch"
            className="flex flex-wrap items-center gap-1.5"
          >
            {filterChips.map((chip) => {
              const active = filter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(chip.id)}
                  className={cn(
                    "inline-flex h-7 items-center rounded-md border px-2.5 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle",
                  )}
                >
                  {chip.label} ({chip.count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[820px]">
            <TableCaption className="sr-only">
              So sánh ước lượng AI Vision, KCS từ xa và thực đo cổng nhà máy.
            </TableCaption>
            <TableHeader>
              <TableRow className="border-b border-border-subtle bg-surface-subtle/75 hover:bg-surface-subtle/75">
                <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                  Lô · Chuyến
                </TableHead>
                <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                  Chỉ tiêu
                </TableHead>
                <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                  AI Vision
                </TableHead>
                <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                  KCS từ xa
                </TableHead>
                <TableHead className="px-3 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                  Thực đo cổng
                </TableHead>
                <TableHead className="w-48 px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                  Độ lệch thực tế
                </TableHead>
                <TableHead className="px-4 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                  Hiệu chỉnh AI
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => {
                const barPct = getSeverityBarPct(item);
                const severityColor =
                  item.severity === "err"
                    ? "text-status-err"
                    : item.severity === "warn"
                      ? "text-status-warn"
                      : "text-status-ok";
                const barColor =
                  item.severity === "err"
                    ? "bg-status-err-bar"
                    : item.severity === "warn"
                      ? "bg-status-warn"
                      : "bg-status-ok";

                return (
                  <TableRow
                    key={item.id}
                    className={cn(
                      "border-b border-border-subtle transition-colors",
                      item.severity === "err"
                        ? "bg-status-err-bg/45 hover:bg-status-err-bg/70"
                        : "bg-card hover:bg-surface-subtle/50",
                    )}
                  >
                    <TableCell className="px-4 py-3 align-middle">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[12.5px] font-semibold text-heading tabular-nums">
                          {item.lotCode}
                        </span>
                        <span className="rounded-[5px] border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground tabular-nums">
                          {item.tripCode}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                        {item.cultivar}
                      </p>
                    </TableCell>

                    <TableCell className="px-3 py-3 align-middle text-[13px] font-medium text-heading">
                      {item.metric}
                    </TableCell>

                    <TableCell className="px-3 py-3 align-middle">
                      {item.aiEstimate === "—" ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-[5px] border border-status-info-border bg-status-info-bg px-2 py-0.5 font-mono text-xs font-medium text-status-info tabular-nums">
                          <Cpu className="size-3 shrink-0" aria-hidden="true" />
                          {item.aiEstimate}
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-right align-middle font-mono text-[13px] text-foreground tabular-nums">
                      {item.remoteKcs}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-right align-middle font-mono text-[13px] font-semibold text-heading tabular-nums">
                      {item.gateMeasured}
                    </TableCell>

                    <TableCell className="px-3 py-3 align-middle">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "font-mono text-xs font-semibold tabular-nums",
                              severityColor,
                            )}
                          >
                            {item.deltaLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <span
                              className={cn("size-1.5 rounded-full", barColor)}
                              aria-hidden="true"
                            />
                            {item.severity === "err"
                              ? "Lệch lớn"
                              : item.severity === "warn"
                                ? "Theo dõi"
                                : "Đạt chuẩn"}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              barColor,
                            )}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right align-middle">
                      {item.feedbackSent ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-status-ok">
                          <CheckCircle2
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          Đã gửi AI
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => openFeedbackDialog(item)}
                          className="h-7 gap-1 rounded-md border-border bg-card px-2.5 text-xs font-medium text-heading shadow-2xs hover:bg-surface-subtle"
                        >
                          <MessageSquarePlus
                            className="size-3"
                            aria-hidden="true"
                          />
                          Gửi phản hồi AI
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-col gap-1 border-t border-border-subtle bg-surface-subtle/40 px-4 py-2 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            Phản hồi sai lệch chỉ phục vụ hiệu chỉnh mô hình AI Vision định kỳ,
            không sửa đổi dữ liệu gốc trên phiếu kiểm định đã ký.
          </p>
          <p className="shrink-0 tabular-nums">
            Hiển thị {filtered.length} / {items.length} chỉ tiêu
          </p>
        </div>
      </section>

      <Dialog
        open={Boolean(activeTarget)}
        onOpenChange={(open) => {
          if (!open) setActiveTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-heading">
              Gửi phản hồi hiệu chỉnh AI Vision
            </DialogTitle>
            <DialogDescription className="text-xs">
              Lô <span className="font-mono">{activeTarget?.lotCode}</span> ·{" "}
              {activeTarget?.metric} (AI: {activeTarget?.aiEstimate} · Cổng:{" "}
              {activeTarget?.gateMeasured})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-heading">
                Nguyên nhân nghi ngờ
              </legend>
              <div className="space-y-1.5">
                {FEEDBACK_TAGS.map((tag) => {
                  const checked = selectedTag === tag;
                  return (
                    <label
                      key={tag}
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-xs transition-colors",
                        checked
                          ? "border-primary bg-surface-subtle text-heading"
                          : "border-border-subtle bg-card text-foreground hover:bg-surface-subtle/60",
                      )}
                    >
                      <input
                        type="radio"
                        name="ai-feedback-tag"
                        checked={checked}
                        onChange={() => setSelectedTag(tag)}
                        className="mt-0.5 accent-primary"
                      />
                      <span>{tag}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1">
              <Label htmlFor="ai-feedback-note" className="text-xs">
                Ghi chú cho đội dữ liệu (tùy chọn)
              </Label>
              <Input
                id="ai-feedback-note"
                placeholder="VD: Ảnh chụp trong nhà kho thiếu sáng lúc 07:00…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="h-9 rounded-md text-[13px]"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveTarget(null)}
              className="h-8 rounded-md px-3 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleSendFeedback}
              className="h-8 gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Send className="size-3.5" aria-hidden="true" />
              Gửi phản hồi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
