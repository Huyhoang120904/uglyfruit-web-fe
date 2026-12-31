"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lock,
  Scale,
  Unlock,
} from "lucide-react";
import { toast } from "sonner";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MOCK_DISPUTES,
  type MockDispute,
} from "@/lib/mock-flow-data";
import { formatKg, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

const EVIDENCE_META: Record<
  string,
  {
    kcsActor: string;
    kcsHash: string;
    epodDriver: string;
    epodHash: string;
    gateActor: string;
    gateHash: string;
  }
> = {
  "dp-1": {
    kcsActor: "Trần Minh Khoa (KCS)",
    kcsHash: "3a19...e40c",
    epodDriver: "Đặng Hữu Tâm (60C-331.05)",
    epodHash: "5d02...19fa",
    gateActor: "Bàn cân cổng 1 · Thủ Đức",
    gateHash: "8b71...c204",
  },
  "dp-2": {
    kcsActor: "Lê Thu Hà (KCS)",
    kcsHash: "7c22...a81d",
    epodDriver: "Nguyễn Văn Bình (60H-148.22)",
    epodHash: "4e90...d318",
    gateActor: "Bàn cân cổng 1 · Thủ Đức",
    gateHash: "6f14...b02a",
  },
  "dp-3": {
    kcsActor: "Trần Minh Khoa (KCS)",
    kcsHash: "2b84...f511",
    epodDriver: "Phạm Quốc Huy (63C-092.41)",
    epodHash: "9a33...e719",
    gateActor: "Bàn cân cổng 2 · Biên Hòa",
    gateHash: "1d56...a90c",
  },
};

const STATUS_META: Record<
  MockDispute["status"],
  { label: string; className: string; dotClass: string }
> = {
  open: {
    label: "Đang mở",
    className: "border-status-err-border bg-status-err-bg text-status-err",
    dotClass: "bg-status-err",
  },
  reviewing: {
    label: "Đang xem xét",
    className: "border-status-warn-border bg-status-warn-bg text-status-warn",
    dotClass: "bg-status-warn",
  },
  resolved: {
    label: "Đã xử lý",
    className: "border-status-ok-border bg-status-ok-bg text-status-ok",
    dotClass: "bg-status-ok",
  },
};

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<MockDispute[]>(MOCK_DISPUTES);
  const [selectedId, setSelectedId] = useState<string>(
    MOCK_DISPUTES[0]?.id ?? "",
  );
  const [memoOpen, setMemoOpen] = useState(false);
  const [memoDraft, setMemoDraft] = useState("");

  const activeItem =
    disputes.find((item) => item.id === selectedId) ?? disputes[0];
  if (!activeItem) return null;
  const active: MockDispute = activeItem;

  const meta = EVIDENCE_META[active.id] ?? {
    kcsActor: "Kiểm định KCS",
    kcsHash: "—",
    epodDriver: "Tài xế chuyến",
    epodHash: "—",
    gateActor: "Bàn cân cổng xưởng",
    gateHash: "—",
  };

  const weightDeltaKg =
    active.gateEvidence.weightKg - active.kcsEvidence.weightKg;
  const weightVariancePct =
    active.kcsEvidence.weightKg > 0
      ? (Math.abs(weightDeltaKg) / active.kcsEvidence.weightKg) * 100
      : 0;
  const defectDeltaPct =
    active.gateEvidence.defectPct - active.kcsEvidence.defectPct;
  const exceedsFivePct =
    weightVariancePct > 5 || active.gateEvidence.defectPct > 5;

  const maxWeight = Math.max(
    active.kcsEvidence.weightKg,
    active.epodEvidence.weightKg,
    active.gateEvidence.weightKg,
    1,
  );
  const epodPct = Math.round((active.epodEvidence.weightKg / maxWeight) * 100);
  const gatePct = Math.round((active.gateEvidence.weightKg / maxWeight) * 100);
  const kcsPct = Math.round((active.kcsEvidence.weightKg / maxWeight) * 100);

  function updateStatus(
    status: MockDispute["status"],
    note: string,
    feedbackTitle: string,
    feedbackDesc: string,
    kind: "success" | "info",
  ) {
    setDisputes((prev) =>
      prev.map((item) =>
        item.id === active.id
          ? { ...item, status, resolutionNote: note }
          : item,
      ),
    );
    if (kind === "success") {
      toast.success(feedbackTitle, { description: feedbackDesc });
    } else {
      toast.info(feedbackTitle, { description: feedbackDesc });
    }
  }

  function handleReleaseHoldback() {
    updateStatus(
      "resolved",
      `Đã giải ngân toàn bộ quỹ tạm giữ ${formatVnd(active.holdbackVnd)} cho ${active.coopName}.`,
      `Đã giải ngân 10% (${active.code})`,
      `Hoàn tất giải tỏa ${formatVnd(active.holdbackVnd)} (mô phỏng cục bộ).`,
      "success",
    );
  }

  function handleDeductByAccepted() {
    const ratio = active.gateEvidence.weightKg / active.kcsEvidence.weightKg;
    const released = Math.round(active.holdbackVnd * ratio);
    const deducted = active.holdbackVnd - released;
    updateStatus(
      "resolved",
      `Đã khấu trừ ${formatVnd(deducted)} theo khối lượng nhận ròng ${formatKg(active.gateEvidence.weightKg)}; giải ngân phần còn lại ${formatVnd(released)}.`,
      `Đã khấu trừ theo net_accepted (${active.code})`,
      `Khấu trừ ${formatVnd(deducted)} · Chi trả ${formatVnd(released)}.`,
      "success",
    );
  }

  function handleSubmitMemo() {
    const cleanNote = memoDraft.trim() || "Đã mở biên bản đối chiếu 3 bên và tạm khóa giải ngân.";
    updateStatus(
      "reviewing",
      cleanNote,
      `Đã mở biên bản (${active.code})`,
      "Trạng thái chuyển sang Đang xem xét để bổ sung chứng từ.",
      "info",
    );
    setMemoDraft("");
    setMemoOpen(false);
  }

  const activeStatus = STATUS_META[active.status];

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      {/* Dispute Selector Tabs / List */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {disputes.map((item) => {
          const isSelected = item.id === active.id;
          const st = STATUS_META[item.status];
          const wVar =
            (Math.abs(item.gateEvidence.weightKg - item.kcsEvidence.weightKg) /
              item.kcsEvidence.weightKg) *
            100;
          const flagGt5 = wVar > 5 || item.gateEvidence.defectPct > 5;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={cn(
                "flex flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors",
                isSelected
                  ? "border-status-ok-border bg-accent-soft"
                  : "border-border-subtle bg-card hover:bg-surface-subtle/70",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-heading">
                  {item.code}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] font-medium leading-none",
                    st.className,
                  )}
                >
                  <span
                    className={cn("size-1.5 rounded-full", st.dotClass)}
                    aria-hidden="true"
                  />
                  {st.label}
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-heading">
                  {item.coopName}
                </p>
                <p className="text-[11.5px] text-muted-foreground">
                  {item.cultivar} ·{" "}
                  <span className="font-mono text-[11px]">{item.lotCode}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/80 pt-2 text-[11px]">
                <span className="font-medium text-heading tabular-nums">
                  Tạm giữ {formatVnd(item.holdbackVnd)}
                </span>
                {flagGt5 ? (
                  <span className="inline-flex items-center gap-1 rounded border border-status-err-border bg-status-err-bg px-1.5 py-0.5 font-medium text-status-err tabular-nums">
                    <AlertTriangle className="size-3" aria-hidden="true" />
                    &gt;5%
                  </span>
                ) : (
                  <span className="text-muted-foreground tabular-nums">
                    Lệch {wVar.toFixed(1).replace(".", ",")}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Dispute Summary Header */}
      <Card>
        <CardHeader className="border-b border-border-subtle pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="font-mono text-base font-semibold">
                  {active.code}
                </CardTitle>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium",
                    activeStatus.className,
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      activeStatus.dotClass,
                    )}
                    aria-hidden="true"
                  />
                  {activeStatus.label}
                </span>
                {exceedsFivePct ? (
                  <span className="inline-flex items-center gap-1 rounded border border-status-err-border bg-status-err-bg px-2 py-0.5 text-[11px] font-medium text-status-err tabular-nums">
                    Ngưỡng cảnh báo &gt;5%
                  </span>
                ) : null}
              </div>
              <CardDescription className="text-xs">
                {active.coopName} → {active.factoryName} · Chuyến{" "}
                <span className="font-mono text-[11px] text-heading">
                  {active.tripCode}
                </span>{" "}
                · Lô{" "}
                <span className="font-mono text-[11px] text-heading">
                  {active.lotCode}
                </span>{" "}
                · Mở lúc {active.openedAt}
              </CardDescription>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-right">
              <p className="text-[11px] text-muted-foreground">
                Khoản tạm giữ 10%
              </p>
              <p className="font-heading text-lg font-semibold text-heading tabular-nums">
                {formatVnd(active.holdbackVnd)}
              </p>
            </div>
          </div>
        </CardHeader>

        {/* 3-Column Side-by-Side Evidence Compare (NO one-sided color stripes) */}
        <CardContent className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {/* Column 1: Remote KCS */}
          <div className="flex flex-col rounded-xl border border-border-subtle bg-card p-4">
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-md border border-border-subtle bg-surface-subtle text-heading">
                  <ClipboardCheck className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-heading">
                    1. KCS duyệt từ xa
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {active.kcsEvidence.signedAt}
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-3 flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Khối lượng khai/ký</dt>
                <dd className="font-semibold text-heading tabular-nums">
                  {formatKg(active.kcsEvidence.weightKg)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Độ ngọt</dt>
                <dd className="font-medium text-heading tabular-nums">
                  {active.kcsEvidence.brix.toFixed(1).replace(".", ",")} °Brix
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Tỷ lệ khuyết tật</dt>
                <dd className="font-medium text-heading tabular-nums">
                  {active.kcsEvidence.defectPct.toFixed(1).replace(".", ",")}%
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Chứng cứ</dt>
                <dd className="text-right text-heading">
                  {active.kcsEvidence.label}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Người duyệt</dt>
                <dd className="text-right text-heading">{meta.kcsActor}</dd>
              </div>
            </dl>

            <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-2.5 text-[11px]">
              <span className="text-muted-foreground">SHA-256</span>
              <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-heading">
                {meta.kcsHash}
              </span>
            </div>
          </div>

          {/* Column 2: Driver ePOD */}
          <div className="flex flex-col rounded-xl border border-border-subtle bg-card p-4">
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-md border border-border-subtle bg-surface-subtle text-heading">
                  <Camera className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-heading">
                    2. ePOD tài xế tại vựa
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {active.epodEvidence.capturedAt}
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-3 flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Khối lượng bốc xếp</dt>
                <dd className="font-semibold text-heading tabular-nums">
                  {formatKg(active.epodEvidence.weightKg)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Số sọt xác nhận</dt>
                <dd className="font-medium text-heading tabular-nums">
                  {active.epodEvidence.crates} sọt
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Ảnh bắt buộc</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-status-ok tabular-nums">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {active.epodEvidence.photoCount} ảnh (Phiếu cân &amp; Thùng xe)
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Chứng cứ</dt>
                <dd className="text-right text-heading">
                  {active.epodEvidence.label}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Tài xế</dt>
                <dd className="text-right text-heading">{meta.epodDriver}</dd>
              </div>
            </dl>

            <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-2.5 text-[11px]">
              <span className="text-muted-foreground">SHA-256</span>
              <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-heading">
                {meta.epodHash}
              </span>
            </div>
          </div>

          {/* Column 3: Factory Gate Scale */}
          <div className="flex flex-col rounded-xl border border-border-subtle bg-card p-4">
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-md border border-border-subtle bg-surface-subtle text-heading">
                  <Scale className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-heading">
                    3. Cân &amp; Nghiệm thu cổng xưởng
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {active.gateEvidence.weighedAt}
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-3 flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Khối lượng cân cổng</dt>
                <dd className="font-semibold text-heading tabular-nums">
                  {formatKg(active.gateEvidence.weightKg)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Độ ngọt tại cổng</dt>
                <dd
                  className={cn(
                    "font-medium tabular-nums",
                    active.gateEvidence.brix < active.kcsEvidence.brix - 0.5
                      ? "text-status-err"
                      : "text-heading",
                  )}
                >
                  {active.gateEvidence.brix.toFixed(1).replace(".", ",")} °Brix
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Tỷ lệ khuyết tật</dt>
                <dd
                  className={cn(
                    "font-medium tabular-nums",
                    active.gateEvidence.defectPct > 5
                      ? "text-status-err"
                      : "text-heading",
                  )}
                >
                  {active.gateEvidence.defectPct.toFixed(1).replace(".", ",")}%{" "}
                  <span className="text-[11px] text-muted-foreground">
                    ({defectDeltaPct >= 0 ? "+" : ""}
                    {defectDeltaPct.toFixed(1).replace(".", ",")}%)
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Chứng cứ</dt>
                <dd className="text-right text-heading">
                  {active.gateEvidence.label}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Điểm tiếp nhận</dt>
                <dd className="text-right text-heading">{meta.gateActor}</dd>
              </div>
            </dl>

            <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-2.5 text-[11px]">
              <span className="text-muted-foreground">SHA-256</span>
              <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-heading">
                {meta.gateHash}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Variance Bar + Holdback 10% Resolution */}
      <Card>
        <CardHeader className="border-b border-border-subtle pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-semibold">
                Biểu đồ chênh lệch khối lượng &amp; Xử lý tạm giữ 10%
              </CardTitle>
              <CardDescription className="text-xs">
                So sánh 3 mốc cân KCS → ePOD → Cổng xưởng (đường chuẩn tham chiếu
                KCS 100%).
              </CardDescription>
            </div>
            <span
              className={cn(
                "rounded border px-2 py-0.5 text-xs font-medium tabular-nums",
                weightVariancePct > 5
                  ? "border-status-err-border bg-status-err-bg text-status-err"
                  : weightVariancePct > 2
                    ? "border-status-warn-border bg-status-warn-bg text-status-warn"
                    : "border-status-ok-border bg-status-ok-bg text-status-ok",
              )}
            >
              Chênh lệch cân: {weightDeltaKg > 0 ? "+" : ""}
              {weightDeltaKg} kg ({weightVariancePct.toFixed(1).replace(".", ",")}
              %)
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">1. KCS duyệt từ xa</span>
                <span className="font-medium text-heading tabular-nums">
                  {formatKg(active.kcsEvidence.weightKg)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${kcsPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">2. ePOD tài xế</span>
                <span className="font-medium text-heading tabular-nums">
                  {formatKg(active.epodEvidence.weightKg)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full rounded-full bg-status-info transition-all"
                  style={{ width: `${epodPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  3. Cân cổng xưởng (ghi nhận thực tế)
                </span>
                <span className="font-medium text-heading tabular-nums">
                  {formatKg(active.gateEvidence.weightKg)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    exceedsFivePct ? "bg-status-err-bar" : "bg-status-ok",
                  )}
                  style={{ width: `${gatePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-xs text-foreground">
            <span className="font-semibold text-heading">Ghi chú xử lý: </span>
            {active.resolutionNote}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border-subtle pt-3">
            <p className="text-xs text-muted-foreground">
              Thao tác sẽ cập nhật trạng thái hồ sơ tranh chấp cục bộ ngay lập
              tức.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMemoDraft(active.resolutionNote);
                  setMemoOpen(true);
                }}
              >
                <FileText className="size-3.5" aria-hidden="true" />
                Mở biên bản
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDeductByAccepted}
              >
                <Lock className="size-3.5" aria-hidden="true" />
                Khấu trừ theo{" "}
                <code className="font-mono text-[11px]">net_accepted</code>
              </Button>
              <Button size="sm" onClick={handleReleaseHoldback}>
                <Unlock className="size-3.5" aria-hidden="true" />
                Giải ngân 10%
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={memoOpen} onOpenChange={setMemoOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mở biên bản đối chiếu · {active.code}</DialogTitle>
            <DialogDescription>
              Ghi nhận nội dung yêu cầu xác minh bổ sung giữa HTX, nhà xe và bàn
              cân cổng xưởng.
            </DialogDescription>
          </DialogHeader>
          <textarea
            value={memoDraft}
            onChange={(e) => setMemoDraft(e.target.value)}
            rows={4}
            placeholder="Nhập nội dung biên bản đối chiếu..."
            className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setMemoOpen(false)}>
              Hủy
            </Button>
            <Button size="sm" onClick={handleSubmitMemo}>
              Lưu &amp; chuyển Đang xem xét
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
