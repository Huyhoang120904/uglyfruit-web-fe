"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  QrCode,
  RotateCcw,
  Scale,
  Search,
  XCircle,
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
  MOCK_GATE_INSPECTIONS,
  type MockGateInspection,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type GateStatus = MockGateInspection["status"] | "rejected";

interface GateRowState extends MockGateInspection {
  gateStatus: GateStatus;
  weightInput: string;
  rejectionReason: string | null;
}

const REJECTION_REASONS = [
  "Độ ngọt °Brix tại cổng không đạt ngưỡng tối thiểu",
  "Tỷ lệ dập và lỗi vỏ vượt mức chấp nhận",
  "Hao hụt khối lượng thực cân vượt 5%",
  "Thiếu sọt hoặc sai quy cách bàn giao tại cổng",
];

const QUICK_LOOKUP_CODES = ["TRIP-2612-01", "LOT-DN-04"];

const STATUS_META: Record<
  GateStatus,
  { label: string; dot: string; text: string }
> = {
  waiting_scale: {
    label: "Chờ cân cổng",
    dot: "bg-status-warn",
    text: "text-status-warn",
  },
  passed: {
    label: "Đã nhận nguyên lô",
    dot: "bg-status-ok",
    text: "text-status-ok",
  },
  flagged: {
    label: "Cảnh báo sai lệch",
    dot: "bg-status-err-bar",
    text: "text-status-err",
  },
  rejected: {
    label: "Đã từ chối nguyên lô",
    dot: "bg-status-err-bar",
    text: "text-status-err",
  },
};

function computeVariance(declaredKg: number, weightInput: string) {
  const parsed = Number.parseFloat(weightInput.replace(",", "."));
  if (!Number.isFinite(parsed) || parsed <= 0 || declaredKg <= 0) {
    return null;
  }
  const deltaKg = parsed - declaredKg;
  const deltaPct = (deltaKg / declaredKg) * 100;
  return {
    weighedKg: parsed,
    deltaKg,
    deltaPct,
    absPct: Math.abs(deltaPct),
  };
}

function formatSignedNumber(val: number, decimals = 1): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toLocaleString("vi-VN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export default function QAGatePage() {
  const [rows, setRows] = useState<GateRowState[]>(() =>
    MOCK_GATE_INSPECTIONS.map((item) => ({
      ...item,
      gateStatus: item.status,
      weightInput: item.weighedKg > 0 ? String(item.weighedKg) : "",
      rejectionReason: null,
    })),
  );
  const [lookupQuery, setLookupQuery] = useState("");
  const [rejectTarget, setRejectTarget] = useState<GateRowState | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(
    REJECTION_REASONS[0] ?? "",
  );
  const [customNote, setCustomNote] = useState("");

  const stats = useMemo(() => {
    const waiting = rows.filter((r) => r.gateStatus === "waiting_scale").length;
    const passed = rows.filter((r) => r.gateStatus === "passed").length;
    const alerted = rows.filter(
      (r) => r.gateStatus === "flagged" || r.gateStatus === "rejected",
    ).length;
    return { total: rows.length, waiting, passed, alerted };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) =>
        row.tripCode.toLowerCase().includes(q) ||
        row.lotCode.toLowerCase().includes(q) ||
        row.coopName.toLowerCase().includes(q),
    );
  }, [lookupQuery, rows]);

  function handleWeightChange(id: string, value: string) {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, weightInput: value } : row)),
    );
  }

  function handleAcceptWholeLot(row: GateRowState) {
    const variance = computeVariance(row.declaredKg, row.weightInput);
    if (!variance) {
      toast.error("Vui lòng nhập thực cân cổng hợp lệ trước khi nhận lô.");
      return;
    }

    setRows((prev) =>
      prev.map((item) =>
        item.id === row.id
          ? {
              ...item,
              weighedKg: variance.weighedKg,
              gateStatus: "passed",
              rejectionReason: null,
            }
          : item,
      ),
    );

    const suffix =
      variance.absPct > 5
        ? ` (lưu ý chênh lệch ${formatSignedNumber(variance.deltaPct)}%)`
        : "";
    toast.success(
      `Đã nhận nguyên lô ${row.lotCode} · ${variance.weighedKg.toLocaleString("vi-VN")} kg${suffix}.`,
    );
  }

  function openRejectDialog(row: GateRowState) {
    setRejectTarget(row);
    setSelectedReason(REJECTION_REASONS[0] ?? "");
    setCustomNote("");
  }

  function handleConfirmReject() {
    if (!rejectTarget) return;
    const reasonText = customNote.trim()
      ? `${selectedReason} — ${customNote.trim()}`
      : selectedReason;

    setRows((prev) =>
      prev.map((item) =>
        item.id === rejectTarget.id
          ? {
              ...item,
              gateStatus: "rejected",
              rejectionReason: reasonText,
            }
          : item,
      ),
    );

    toast.warning(
      `Đã từ chối nguyên lô ${rejectTarget.lotCode}. Lý do đã được lưu vào biên bản cổng.`,
    );
    setRejectTarget(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <MockPreviewBanner />

      <dl
        aria-label="Tổng quan nghiệm thu cổng xưởng"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle lg:grid-cols-4"
      >
        <div className="bg-card px-4 py-3">
          <dt className="text-xs font-medium text-muted-foreground">
            Tổng lô tại cổng
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {stats.total} lô
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Nghiệm thu độc lập từng lô
          </p>
        </div>

        <div
          className={cn(
            "px-4 py-3",
            stats.waiting > 0 ? "bg-status-warn-bg" : "bg-card",
          )}
        >
          <dt className="text-xs font-medium text-muted-foreground">
            Chờ cân cổng
          </dt>
          <dd
            className={cn(
              "mt-1 font-heading text-xl font-semibold tabular-nums",
              stats.waiting > 0 ? "text-status-warn" : "text-heading",
            )}
          >
            {stats.waiting} lô
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Cần nhập số cân thực tế
          </p>
        </div>

        <div
          className={cn(
            "px-4 py-3",
            stats.passed > 0 ? "bg-status-ok-bg" : "bg-card",
          )}
        >
          <dt className="text-xs font-medium text-muted-foreground">
            Đã nhận nguyên lô
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-status-ok tabular-nums">
            {stats.passed} lô
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Khớp đối soát bàn giao
          </p>
        </div>

        <div
          className={cn(
            "px-4 py-3",
            stats.alerted > 0 ? "bg-status-err-bg" : "bg-card",
          )}
        >
          <dt className="text-xs font-medium text-muted-foreground">
            Cảnh báo / Từ chối
          </dt>
          <dd
            className={cn(
              "mt-1 font-heading text-xl font-semibold tabular-nums",
              stats.alerted > 0 ? "text-status-err" : "text-heading",
            )}
          >
            {stats.alerted} lô
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Không ảnh hưởng lô khác trên xe
          </p>
        </div>
      </dl>

      <section
        aria-label="Tra cứu QR chuyến xe hoặc mã lô"
        className="rounded-xl border border-border bg-card p-3.5"
      >
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <div className="relative flex-1">
            <QrCode
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Label htmlFor="gate-qr-lookup" className="sr-only">
              Quét mã QR chuyến hoặc tìm mã lô
            </Label>
            <Input
              id="gate-qr-lookup"
              type="search"
              placeholder="Quét hoặc nhập mã chuyến / mã lô / tên HTX…"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              className="h-9 rounded-md bg-background pl-8.5 text-[13px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Search className="size-3.5" aria-hidden="true" />
              Mở nhanh:
            </span>
            {QUICK_LOOKUP_CODES.map((code) => {
              const active = lookupQuery.trim().toUpperCase() === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLookupQuery(active ? "" : code)}
                  className={cn(
                    "inline-flex h-7 items-center rounded-md border px-2.5 font-mono text-[11.5px] font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle",
                  )}
                >
                  {code}
                </button>
              );
            })}
            {lookupQuery.trim() ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setLookupQuery("")}
                className="h-7 gap-1 rounded-md px-2.5 text-xs"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                Tất cả
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      {filteredRows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center">
          <p className="text-sm font-semibold text-heading">
            Không tìm thấy lô phù hợp tại cổng
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Kiểm tra lại mã QR chuyến xe hoặc bấm &ldquo;Tất cả&rdquo; để xem
            danh sách đang chờ cân.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredRows.map((row) => {
            const meta = STATUS_META[row.gateStatus];
            const variance = computeVariance(row.declaredKg, row.weightInput);
            const isOverThreshold = variance ? variance.absPct > 5 : false;
            const isWarnThreshold =
              variance ? variance.absPct > 2 && variance.absPct <= 5 : false;
            const barWidth = variance
              ? Math.min(100, Math.round((variance.absPct / 10) * 100))
              : 0;

            return (
              <article
                key={row.id}
                className={cn(
                  "overflow-hidden rounded-lg border bg-card transition-colors",
                  row.gateStatus === "rejected" || row.gateStatus === "flagged"
                    ? "border-status-err-border"
                    : row.gateStatus === "passed"
                      ? "border-status-ok-border"
                      : "border-border",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/50 px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[5px] border border-border bg-card px-2 py-0.5 font-mono text-xs font-semibold text-heading tabular-nums">
                      {row.lotCode}
                    </span>
                    <span className="rounded-[5px] border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {row.tripCode}
                    </span>
                    <span className="text-[13px] font-medium text-heading">
                      {row.coopName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {row.cultivar} · đến cổng{" "}
                      <span className="tabular-nums">{row.arrivedAt}</span>
                    </span>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-medium",
                      meta.text,
                    )}
                  >
                    <span
                      className={cn("size-1.5 rounded-full", meta.dot)}
                      aria-hidden="true"
                    />
                    {meta.label}
                  </span>
                </div>

                <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <p className="text-[11.5px] font-medium text-muted-foreground">
                        KCS duyệt từ xa
                      </p>
                      <p className="font-mono text-base font-semibold text-heading tabular-nums">
                        {row.declaredKg.toLocaleString("vi-VN")} kg
                      </p>
                      <p className="text-[11.5px] text-muted-foreground tabular-nums">
                        {row.remoteBrix.toLocaleString("vi-VN")} °Brix · lỗi{" "}
                        {row.remoteDefectPct.toLocaleString("vi-VN")}%
                      </p>
                    </div>

                    <div className="space-y-1">
                      <Label
                        htmlFor={`weigh-${row.id}`}
                        className="flex items-center gap-1 text-[11.5px] font-medium text-muted-foreground"
                      >
                        <Scale className="size-3.5" aria-hidden="true" />
                        Thực cân tại cổng (kg)
                      </Label>
                      <Input
                        id={`weigh-${row.id}`}
                        type="number"
                        step="0.5"
                        min="0"
                        inputMode="decimal"
                        placeholder="Nhập kg cân…"
                        value={row.weightInput}
                        onChange={(e) =>
                          handleWeightChange(row.id, e.target.value)
                        }
                        className="h-9 rounded-md bg-background font-mono text-[13px] font-medium tabular-nums"
                      />
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Sọt hoàn trả: {row.cratesReturned}/{row.cratesExpected}{" "}
                        sọt
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[11.5px] font-medium text-muted-foreground">
                        Chênh lệch cân (ngưỡng 5%)
                      </p>
                      {variance ? (
                        <>
                          <p
                            className={cn(
                              "flex items-center gap-1.5 font-mono text-base font-semibold tabular-nums",
                              isOverThreshold
                                ? "text-status-err"
                                : isWarnThreshold
                                  ? "text-status-warn"
                                  : "text-status-ok",
                            )}
                          >
                            {isOverThreshold ? (
                              <AlertTriangle
                                className="size-4 shrink-0"
                                aria-hidden="true"
                              />
                            ) : null}
                            {formatSignedNumber(variance.deltaKg)} kg
                            <span className="text-xs font-medium">
                              ({formatSignedNumber(variance.deltaPct)}%)
                            </span>
                          </p>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                isOverThreshold
                                  ? "bg-status-err-bar"
                                  : isWarnThreshold
                                    ? "bg-status-warn"
                                    : "bg-status-ok",
                              )}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                        </>
                      ) : (
                        <p className="text-[13px] font-medium text-muted-foreground">
                          Chờ nhập thực cân
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-md border border-border-subtle bg-surface-subtle/50 p-3 text-xs">
                    <div>
                      <p className="text-muted-foreground">°Brix cổng</p>
                      <p
                        className={cn(
                          "mt-0.5 font-mono text-[13px] font-semibold tabular-nums",
                          row.gateBrix > 0 && row.gateBrix < row.remoteBrix - 1
                            ? "text-status-err"
                            : "text-heading",
                        )}
                      >
                        {row.gateBrix > 0
                          ? `${row.gateBrix.toLocaleString("vi-VN")}°`
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Lỗi vỏ cổng</p>
                      <p
                        className={cn(
                          "mt-0.5 font-mono text-[13px] font-semibold tabular-nums",
                          row.gateDefectPct > row.remoteDefectPct + 2
                            ? "text-status-err"
                            : "text-heading",
                        )}
                      >
                        {row.gateDefectPct > 0
                          ? `${row.gateDefectPct.toLocaleString("vi-VN")}%`
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Nguyên tắc lô</p>
                      <p className="mt-0.5 font-medium text-heading">
                        Nguyên lô
                      </p>
                    </div>
                  </div>
                </div>

                {row.rejectionReason ? (
                  <div className="mx-4 mb-3 flex items-start gap-2 rounded-md border border-status-err-border bg-status-err-bg px-3 py-2 text-xs text-status-err">
                    <AlertTriangle
                      className="mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>Lý do từ chối:</strong> {row.rejectionReason}
                    </span>
                  </div>
                ) : isOverThreshold ? (
                  <div className="mx-4 mb-3 flex items-start gap-2 rounded-md border border-status-warn-border bg-status-warn-bg px-3 py-2 text-xs text-status-warn">
                    <AlertTriangle
                      className="mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Độ lệch cân vượt ngưỡng cảnh báo 5%. Vui lòng đối chiếu
                      phiếu cân và ảnh thùng xe trước khi chốt biên bản cổng.
                    </span>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle px-4 py-2.5">
                  <Link
                    href={`/trace/${row.lotCode}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-heading"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    Xem QR truy xuất {row.lotCode}
                  </Link>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openRejectDialog(row)}
                      className="h-8 gap-1.5 rounded-md border-border bg-card px-3 text-xs font-medium text-status-err shadow-2xs hover:bg-status-err-bg hover:text-status-err"
                    >
                      <XCircle className="size-3.5" aria-hidden="true" />
                      Từ chối kèm lý do
                    </Button>
                    <Button
                      type="button"
                      onClick={() => handleAcceptWholeLot(row)}
                      variant="confirm"
                      className="px-3 text-xs"
                    >
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Nhận nguyên lô
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-heading">
              Từ chối nguyên lô{" "}
              <span className="font-mono">{rejectTarget?.lotCode}</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Hệ thống nghiệm thu độc lập từng lô — các lô khác trên cùng chuyến
              xe không bị ảnh hưởng.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-heading">
                Chọn lý do từ chối
              </legend>
              <div className="space-y-1.5">
                {REJECTION_REASONS.map((reason) => {
                  const checked = selectedReason === reason;
                  return (
                    <label
                      key={reason}
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-xs transition-colors",
                        checked
                          ? "border-primary bg-surface-subtle text-heading"
                          : "border-border-subtle bg-card text-foreground hover:bg-surface-subtle/60",
                      )}
                    >
                      <input
                        type="radio"
                        name="reject-reason"
                        checked={checked}
                        onChange={() => setSelectedReason(reason)}
                        className="mt-0.5 accent-primary"
                      />
                      <span>{reason}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1">
              <Label htmlFor="gate-reject-note" className="text-xs">
                Ghi chú biên bản (tùy chọn)
              </Label>
              <Input
                id="gate-reject-note"
                placeholder="VD: Đã chụp ảnh đối chiếu tại cổng cân 1…"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className="h-9 rounded-md text-[13px]"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectTarget(null)}
              className="h-8 rounded-md px-3 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmReject}
              className="h-8 rounded-md px-3 text-xs font-medium"
            >
              Xác nhận từ chối lô
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
