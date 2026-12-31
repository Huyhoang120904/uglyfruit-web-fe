"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBrix, formatKg, formatVnd } from "@/lib/format";
import {
  MOCK_DEMANDS,
  MOCK_MATCH_CANDIDATES,
  type Cultivar,
  type DemandStatus,
  type MatchVerdict,
  type MockDemand,
  type MockMatchCandidate,
  type RipenessTier,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type DemandFilter = "all" | "matched" | "matching";
type CandidateTab = "all" | "locked" | "suggested" | "blocked";

const DEMAND_STATUS_META: Record<
  DemandStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  matched: {
    label: "Đã ghép",
    dotClass: "bg-status-ok",
    textClass: "text-status-ok",
  },
  waiting_htx: {
    label: "Chờ HTX",
    dotClass: "bg-status-warn",
    textClass: "text-status-warn",
  },
  matching: {
    label: "Đang tìm",
    dotClass: "bg-status-ok",
    textClass: "text-status-ok",
  },
  closed: {
    label: "Đã đóng",
    dotClass: "bg-muted-foreground",
    textClass: "text-muted-foreground",
  },
};

const PIPELINE_STEPS = [
  { step: 1, label: "Mở cầu" },
  { step: 2, label: "Smart Match" },
  { step: 3, label: "KCS r2" },
  { step: 4, label: "Chốt lô" },
  { step: 5, label: "Ghép xe 2T" },
  { step: 6, label: "Cổng xưởng" },
] as const;

const PRODUCT_LINES = [
  { label: "Puree", defaultBrix: 12.5, defaultDefect: 8, ripeness: "Chín mềm" as RipenessTier },
  { label: "Nước ép", defaultBrix: 13.0, defaultDefect: 6, ripeness: "Hườm / Cứng" as RipenessTier },
  { label: "Sấy dẻo", defaultBrix: 12.0, defaultDefect: 10, ripeness: "Hườm / Cứng" as RipenessTier },
] as const;

function ScoreMeter({ score }: { score: number }) {
  const filledCount = Math.max(1, Math.min(5, Math.round(score / 20)));
  const toneClass =
    score >= 85
      ? "bg-status-ok"
      : score >= 65
        ? "bg-status-warn"
        : "bg-status-err-bar";

  return (
    <div>
      <span
        className={cn(
          "block font-mono text-[13px] font-semibold",
          score >= 85
            ? "text-status-ok"
            : score >= 65
              ? "text-status-warn"
              : "text-status-err",
        )}
      >
        {score}
      </span>
      <span className="mt-1 flex gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((bar) => (
          <span
            key={bar}
            className={cn(
              "h-1 w-2 rounded-full",
              bar <= filledCount ? toneClass : "bg-border",
            )}
          />
        ))}
      </span>
    </div>
  );
}

function getCandidateStatusMeta(candidate: MockMatchCandidate): {
  label: string;
  dotClass: string;
  textClass: string;
} {
  if (candidate.acidLocked) {
    return {
      label: "Đã chốt",
      dotClass: "bg-status-ok",
      textClass: "text-status-ok",
    };
  }
  const map: Record<
    MatchVerdict,
    { label: string; dotClass: string; textClass: string }
  > = {
    MATCH: {
      label: "Đạt chuẩn",
      dotClass: "bg-status-ok",
      textClass: "text-status-ok",
    },
    REVIEW: {
      label: "Cần đo",
      dotClass: "bg-status-warn",
      textClass: "text-status-warn",
    },
    BLOCKED: {
      label: "Không đạt",
      dotClass: "bg-status-err-bar",
      textClass: "text-status-err",
    },
  };
  return map[candidate.verdict];
}

function getSegmentFillCount(demand: MockDemand): number {
  if (demand.targetKg <= 0) return 0;
  const ratio = demand.committedKg / demand.targetKg;
  if (ratio >= 0.9) return 4;
  if (ratio >= 0.65) return 3;
  if (ratio >= 0.35) return 2;
  if (ratio > 0) return 1;
  return 0;
}

export function DemandsWorkbench() {
  const [demands, setDemands] = useState<MockDemand[]>(MOCK_DEMANDS);
  const [candidates, setCandidates] = useState<MockMatchCandidate[]>(
    MOCK_MATCH_CANDIDATES,
  );
  const [demandFilter, setDemandFilter] = useState<DemandFilter>("all");
  const [selectedDemandCode, setSelectedDemandCode] = useState<string>(
    MOCK_DEMANDS[0]?.code ?? "DM-DN-108",
  );
  const [candidateTab, setCandidateTab] = useState<CandidateTab>("all");

  // ACID Lock / Reason dialog state
  const [lockTarget, setLockTarget] = useState<MockMatchCandidate | null>(null);
  const [detailTarget, setDetailTarget] = useState<MockMatchCandidate | null>(
    null,
  );
  const [simulateConflict, setSimulateConflict] = useState(false);

  // Create Demand dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [newLine, setNewLine] = useState<(typeof PRODUCT_LINES)[number]["label"]>("Puree");
  const [newCultivar, setNewCultivar] = useState<Cultivar>("Xoài Keo");
  const [newTargetKg, setNewTargetKg] = useState("2000");
  const [newMinLotKg, setNewMinLotKg] = useState("400");
  const [newShift, setNewShift] = useState("Ca sáng · 06:00–10:00");
  const [newMaxHours, setNewMaxHours] = useState("");
  const [minLotNotes, setMinLotNotes] = useState<Record<string, number>>({});

  const filteredDemands = useMemo(() => {
    if (demandFilter === "matched") {
      return demands.filter((d) => d.status === "matched");
    }
    if (demandFilter === "matching") {
      return demands.filter(
        (d) => d.status === "matching" || d.status === "waiting_htx",
      );
    }
    return demands;
  }, [demands, demandFilter]);

  const selectedDemand = useMemo(
    () =>
      demands.find((d) => d.code === selectedDemandCode) ??
      filteredDemands[0] ??
      demands[0] ??
      null,
    [demands, filteredDemands, selectedDemandCode],
  );

  const demandCandidates = useMemo(() => {
    if (!selectedDemand) return [];
    return candidates.filter((c) => c.demandCode === selectedDemand.code);
  }, [candidates, selectedDemand]);

  const tabCounts = useMemo(() => {
    return {
      all: demandCandidates.length,
      locked: demandCandidates.filter((c) => c.acidLocked).length,
      suggested: demandCandidates.filter(
        (c) => !c.acidLocked && c.verdict !== "BLOCKED",
      ).length,
      blocked: demandCandidates.filter((c) => c.verdict === "BLOCKED").length,
    };
  }, [demandCandidates]);

  const totalBlockedCount = useMemo(
    () => candidates.filter((c) => c.verdict === "BLOCKED").length,
    [candidates],
  );

  const visibleCandidates = useMemo(() => {
    switch (candidateTab) {
      case "locked":
        return demandCandidates.filter((c) => c.acidLocked);
      case "suggested":
        return demandCandidates.filter(
          (c) => !c.acidLocked && c.verdict !== "BLOCKED",
        );
      case "blocked":
        return demandCandidates.filter((c) => c.verdict === "BLOCKED");
      default:
        return demandCandidates;
    }
  }, [demandCandidates, candidateTab]);

  const committedPct =
    selectedDemand && selectedDemand.targetKg > 0
      ? Math.min(
          100,
          Math.round(
            (selectedDemand.committedKg / selectedDemand.targetKg) * 100,
          ),
        )
      : 0;
  const remainingKg = selectedDemand
    ? Math.max(0, selectedDemand.targetKg - selectedDemand.committedKg)
    : 0;

  function openAcidDialog(candidate: MockMatchCandidate) {
    setSimulateConflict(false);
    setLockTarget(candidate);
  }

  function handleConfirmAcidLock() {
    if (!lockTarget || simulateConflict) return;

    const nextVersion = lockTarget.dataVersion + 1;
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === lockTarget.id
          ? {
              ...c,
              acidLocked: true,
              verdict: "MATCH",
              dataVersion: nextVersion,
            }
          : c,
      ),
    );
    setDemands((prev) =>
      prev.map((d) =>
        d.code === lockTarget.demandCode
          ? {
              ...d,
              committedKg: Math.min(
                d.targetKg + 500,
                d.committedKg + (lockTarget.acidLocked ? 0 : lockTarget.weightKg),
              ),
              matchedLotCode: lockTarget.lotCode,
              status: "matched",
              pipelineStep: Math.max(d.pipelineStep, 4),
            }
          : d,
      ),
    );
    toast.success(
      `Đã chốt nguyên lô ${lockTarget.lotCode} cho ${lockTarget.demandCode}`,
      {
        description: `Khóa ACID tuần tự lot → demand → quote · data_version v${nextVersion}.`,
      },
    );
    setLockTarget(null);
    setSimulateConflict(false);
  }

  function handleRefreshAfterConflict() {
    if (!lockTarget) return;
    const bumpedVersion = lockTarget.dataVersion + 1;
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === lockTarget.id ? { ...c, dataVersion: bumpedVersion } : c,
      ),
    );
    setLockTarget((prev) =>
      prev ? { ...prev, dataVersion: bumpedVersion } : null,
    );
    setSimulateConflict(false);
    toast.info(`Đã tải lại phiên bản v${bumpedVersion} của ${lockTarget.lotCode}`);
  }

  function handleRequestMeasure(candidate: MockMatchCandidate) {
    toast.info(`Đã gửi yêu cầu đo bổ sung cho ${candidate.lotCode}`, {
      description: `Hiện có n=${candidate.sampleN}/${candidate.sampleTarget} mẫu — cần đạt ngưỡng Wilson n≥48.`,
    });
  }

  function handleJumpToBlocked() {
    const blockedInCurrent = demandCandidates.some(
      (c) => c.verdict === "BLOCKED",
    );
    if (!blockedInCurrent) {
      const demandWithBlocked = candidates.find(
        (c) => c.verdict === "BLOCKED",
      )?.demandCode;
      if (demandWithBlocked) {
        setSelectedDemandCode(demandWithBlocked);
      }
    }
    setCandidateTab("blocked");
  }

  function handleCreateDemand(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const targetKg = Number(newTargetKg);
    const minLotKg = Number(newMinLotKg);
    if (!Number.isFinite(targetKg) || targetKg <= 0) {
      toast.error("Vui lòng nhập mục tiêu khối lượng lớn hơn 0 kg.");
      return;
    }
    if (!Number.isFinite(minLotKg) || minLotKg <= 0) {
      toast.error("Vui lòng nhập khối lượng lô tối thiểu hợp lệ.");
      return;
    }

    const parsedMaxHours =
      newMaxHours.trim() === "" ? null : Number(newMaxHours.trim());
    if (
      parsedMaxHours !== null &&
      (!Number.isFinite(parsedMaxHours) || parsedMaxHours <= 0)
    ) {
      toast.error("Giờ cắt → nhận tối đa phải lớn hơn 0 hoặc để trống.");
      return;
    }

    const linePreset =
      PRODUCT_LINES.find((p) => p.label === newLine) ?? PRODUCT_LINES[0];
    const nextNum = 111 + (demands.length - MOCK_DEMANDS.length);
    const code = `DM-DN-${nextNum}`;
    const created: MockDemand = {
      id: `dm-${nextNum}`,
      code,
      productLine: `${linePreset.label} ${newCultivar}`,
      cultivar: newCultivar,
      factoryName: "Nhà máy Chế biến Thủ Đức",
      commune: "P. Linh Trung",
      district: "TP. Thủ Đức",
      province: "TP.HCM",
      targetKg: Math.round(targetKg),
      committedKg: 0,
      minBrix: linePreset.defaultBrix,
      maxDefectPct: linePreset.defaultDefect,
      ripeness: linePreset.ripeness,
      windowLabel: newShift,
      ttlLabel: "06:00",
      status: "matching",
      matchedLotCode: null,
      pipelineStep: 1,
      pipelineTotal: 6,
      maxHarvestToReceivingHours: parsedMaxHours,
      crateExchangeAvailable: null,
    };

    setDemands((prev) => [created, ...prev]);
    setMinLotNotes((prev) => ({ ...prev, [code]: Math.round(minLotKg) }));
    setSelectedDemandCode(code);
    setDemandFilter("all");
    setCandidateTab("all");
    setCreateOpen(false);
    setNewMaxHours("");
    toast.success(`Đã tạo nhu cầu thu mua ${code}`, {
      description: `${created.productLine} · ${formatKg(created.targetKg)} · tối thiểu ${formatKg(minLotKg)}/lô.`,
    });
  }

  const completedSteps = selectedDemand
    ? selectedDemand.status === "matched"
      ? selectedDemand.pipelineStep
      : selectedDemand.pipelineStep - 1
    : 0;
  const totalSteps = PIPELINE_STEPS.length;
  const activeTrackPct = Math.min(100, (completedSteps / (totalSteps - 1)) * 100);
  const lockedCandidate = demandCandidates.find((c) => c.acidLocked);
  const blockedCount =
    tabCounts.blocked > 0 ? tabCounts.blocked : totalBlockedCount;

  return (
    <div
      data-full-bleed
      className="-mx-4 -my-4 flex flex-1 flex-col sm:-mx-5 lg:-mx-6 lg:flex-row"
    >
      <aside
        aria-label="Danh sách nhu cầu thu mua"
        className="flex shrink-0 flex-col border-b border-border bg-card lg:w-[300px] lg:border-r lg:border-b-0"
      >
        <div className="border-b border-border px-4.5 pt-4.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-semibold text-heading">
              {demands.length} nhu cầu đang mở
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="gap-1"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Tạo nhu cầu
            </Button>
          </div>
          <div
            role="group"
            aria-label="Lọc trạng thái nhu cầu"
            className="mt-2 flex gap-4"
          >
            {(
              [
                { value: "all", label: "Tất cả" },
                { value: "matched", label: "Đã ghép" },
                { value: "matching", label: "Đang tìm" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={demandFilter === item.value}
                onClick={() => setDemandFilter(item.value)}
                className={cn(
                  "-mb-px h-9 border-b-2 text-[13px] transition-colors",
                  demandFilter === item.value
                    ? "border-status-ok font-semibold text-heading"
                    : "border-transparent text-muted-foreground hover:text-heading",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1">
          {filteredDemands.length === 0 ? (
            <p className="px-4.5 py-6 text-[13px] text-muted-foreground">
              Không có nhu cầu trong bộ lọc này.
            </p>
          ) : (
            filteredDemands.map((demand) => {
              const isActive = selectedDemand?.code === demand.code;
              const statusMeta = DEMAND_STATUS_META[demand.status];
              const filledSegs = getSegmentFillCount(demand);
              const minLotNote = minLotNotes[demand.code];
              const pct =
                demand.targetKg > 0
                  ? Math.min(
                      100,
                      Math.round((demand.committedKg / demand.targetKg) * 100),
                    )
                  : 0;

              return (
                <button
                  key={demand.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setSelectedDemandCode(demand.code);
                    setCandidateTab("all");
                  }}
                  className={cn(
                    "block w-full border-b px-4.5 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    isActive
                      ? "border-status-ok-border bg-accent-soft shadow-[inset_0_0_0_1px_var(--status-ok-border)]"
                      : "border-border bg-card hover:bg-surface-subtle/60",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12.5px] font-semibold text-heading">
                      {demand.code}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-xs font-medium",
                        statusMeta.textClass,
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn("size-1.5 rounded-full", statusMeta.dotClass)}
                      />
                      {statusMeta.label}
                      {demand.status === "waiting_htx" && demand.ttlLabel
                        ? ` · ${demand.ttlLabel}`
                        : null}
                    </span>
                  </span>
                  <span className="mt-1.5 block text-[13.5px] font-medium text-heading">
                    {demand.productLine}
                  </span>
                  <span className="mt-2 grid grid-cols-4 gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((seg) => (
                      <span
                        key={seg}
                        className={cn(
                          "h-1 rounded-full",
                          seg < filledSegs
                            ? "bg-primary"
                            : seg === filledSegs
                              ? statusMeta.dotClass
                              : "bg-border",
                        )}
                      />
                    ))}
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-foreground">
                      {demand.committedKg.toLocaleString("vi-VN")} /{" "}
                      {formatKg(demand.targetKg)}
                    </span>
                    <span
                      className={cn(
                        pct >= 90
                          ? "font-semibold text-status-ok"
                          : "text-muted-foreground",
                      )}
                    >
                      {pct}%
                    </span>
                  </span>
                  <span className="mt-1.5 block text-xs text-muted-foreground">
                    {demand.windowLabel}
                    {minLotNote ? ` · từ ${formatKg(minLotNote)}/lô` : null}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={handleJumpToBlocked}
          className="flex h-11 items-center justify-between border-t border-border px-4.5 text-[13px] text-muted-foreground transition-colors hover:bg-surface-subtle"
        >
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-status-err-bar"
            />
            Bị lọc: {blockedCount} lô không đạt
          </span>
          <span className="font-semibold text-status-ok">Xem</span>
        </button>
      </aside>

      <section
        aria-label="Chi tiết nhu cầu"
        className="flex min-w-0 flex-1 flex-col gap-5 p-4 sm:p-5 lg:p-7"
      >
        {selectedDemand ? (
          <>
            <div className="rounded-xl border border-border bg-card">
              <div className="flex flex-col gap-3 border-b border-border px-6 py-4.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="font-heading text-xl font-semibold tracking-[-0.015em] text-heading">
                    {selectedDemand.code} · {selectedDemand.productLine}
                  </h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {selectedDemand.windowLabel} · Hạn cắt đến nhận:{" "}
                    {selectedDemand.maxHarvestToReceivingHours !== null
                      ? `${selectedDemand.maxHarvestToReceivingHours} giờ`
                      : "Chờ xác nhận"}{" "}
                    · Đổi sọt:{" "}
                    {selectedDemand.crateExchangeAvailable === null
                      ? "Chờ xác nhận"
                      : selectedDemand.crateExchangeAvailable
                        ? "Có"
                        : "Không"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button asChild variant="outline">
                    <Link href="/consolidation">
                      <Truck className="size-4" aria-hidden="true" />
                      VietMap
                    </Link>
                  </Button>
                  {selectedDemand.matchedLotCode ? (
                    <Button asChild variant="outline">
                      <Link href={`/trace/${selectedDemand.matchedLotCode}`}>
                        <QrCode className="size-4" aria-hidden="true" />
                        QR lô
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-y-4 px-6 py-4.5 sm:grid-cols-4">
                {[
                  {
                    label: "Mục tiêu ca",
                    value: formatKg(selectedDemand.targetKg),
                    hint: `Từ ${selectedDemand.minBrix.toLocaleString("vi-VN")} °Brix, lỗi tối đa ${selectedDemand.maxDefectPct}%`,
                    tone: "text-heading",
                  },
                  {
                    label: "Đã chốt",
                    value: formatKg(selectedDemand.committedKg),
                    hint: `${committedPct}% mục tiêu`,
                    tone: "text-status-ok",
                  },
                  {
                    label: "Còn thiếu",
                    value: formatKg(remainingKg),
                    hint: remainingKg > 0 ? "Đang mở gợi ý" : "Đã đủ",
                    tone: remainingKg > 0 ? "text-status-warn" : "text-heading",
                  },
                  {
                    label: "Chốt sổ KCS",
                    value: "16:00",
                    hint: selectedDemand.ttlLabel
                      ? `Còn ${selectedDemand.ttlLabel}`
                      : "Đang mở",
                    tone: "text-heading",
                  },
                ].map((item, index) => (
                  <div
                    key={item.label}
                    className={cn(
                      index > 0 && "sm:border-l sm:border-border sm:pl-5",
                    )}
                  >
                    <dt className="text-[13px] text-muted-foreground">
                      {item.label}
                    </dt>
                    <dd
                      className={cn(
                        "mt-0.5 font-mono text-lg font-semibold",
                        item.tone,
                      )}
                    >
                      {item.value}
                    </dd>
                    <dd className="mt-0.5 text-xs text-muted-foreground">
                      {item.hint}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-xl border border-border bg-card px-6 py-4.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-heading text-[15px] font-semibold text-heading">
                  Tiến trình thực hiện
                  <span className="ml-2.5 font-mono text-xs font-normal text-muted-foreground">
                    {completedSteps} / {totalSteps} bước
                  </span>
                </h3>
                {lockedCandidate ? (
                  <p className="text-[13px] text-muted-foreground">
                    Lô đã chốt: {lockedCandidate.lotCode} (
                    {formatKg(lockedCandidate.weightKg)})
                  </p>
                ) : null}
              </div>
              <div className="mt-4 overflow-x-auto">
                <div className="relative min-w-[540px] pt-1">
                  <div
                    aria-hidden="true"
                    className="absolute top-[17px] right-[8.333%] left-[8.333%] h-0.5 bg-border"
                  >
                    <div
                      className="h-full bg-status-ok transition-[width] duration-300"
                      style={{ width: `${activeTrackPct}%` }}
                    />
                  </div>
                  <ol
                    aria-label="Tiến trình thực hiện nhu cầu"
                    className="relative grid grid-cols-6"
                  >
                    {PIPELINE_STEPS.map(({ step, label }) => {
                      const done = step <= completedSteps;
                      const current = step === completedSteps + 1;
                      return (
                        <li
                          key={step}
                          aria-current={current ? "step" : undefined}
                          className="flex flex-col items-center text-center"
                        >
                          <span
                            className={cn(
                              "flex size-7 items-center justify-center rounded-full border-2 font-mono text-[11px]",
                              done
                                ? "border-status-ok bg-status-ok text-white"
                                : current
                                  ? "border-status-ok bg-card"
                                  : "border-border bg-card text-muted-foreground",
                            )}
                          >
                            {done ? (
                              <Check
                                className="size-3.5"
                                strokeWidth={3}
                                aria-hidden="true"
                              />
                            ) : current ? (
                              <span
                                className="size-2.5 rounded-full bg-status-ok"
                                aria-hidden="true"
                              />
                            ) : (
                              step
                            )}
                          </span>
                          <span
                            className={cn(
                              "mt-2 text-[13px]",
                              current
                                ? "font-semibold text-status-ok"
                                : done
                                  ? "font-semibold text-heading"
                                  : "text-muted-foreground",
                            )}
                          >
                            {label}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {done ? "Hoàn tất" : current ? "Đang thực hiện" : "Chưa tới"}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-border px-6">
                <div
                  role="group"
                  aria-label="Phân nhóm lô ứng viên"
                  className="flex flex-wrap gap-x-5"
                >
                  {(
                    [
                      { value: "all", label: "Tất cả", count: tabCounts.all },
                      { value: "locked", label: "Đã chốt", count: tabCounts.locked },
                      { value: "suggested", label: "Gợi ý", count: tabCounts.suggested },
                      { value: "blocked", label: "Đã loại", count: tabCounts.blocked },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.value}
                      type="button"
                      aria-pressed={candidateTab === tab.value}
                      onClick={() => setCandidateTab(tab.value)}
                      className={cn(
                        "-mb-px h-12 border-b-2 text-[13.5px] transition-colors",
                        candidateTab === tab.value
                          ? "border-status-ok font-semibold text-heading"
                          : "border-transparent text-muted-foreground hover:text-heading",
                      )}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  ))}
                </div>
                <p className="py-2 text-xs text-muted-foreground">
                  Dữ liệu mẫu, chưa nối API
                </p>
              </div>

              {visibleCandidates.length === 0 ? (
                <p className="px-6 py-10 text-center text-[13px] text-muted-foreground">
                  Chưa có lô nào trong mục này cho {selectedDemand.code}.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="min-w-[760px]">
                    <TableHeader>
                      <TableRow className="border-b border-border bg-surface-subtle hover:bg-surface-subtle">
                        {["Lô hàng và HTX", "Điểm ghép", "Khối lượng", "Chất lượng và ghi chú", "Trạng thái"].map(
                          (head, index) => (
                            <TableHead
                              key={head}
                              className={cn(
                                "h-9 px-3 text-xs font-medium text-muted-foreground",
                                index === 0 && "pl-6",
                              )}
                            >
                              {head}
                            </TableHead>
                          ),
                        )}
                        <TableHead className="h-9 pr-6 pl-3 text-right text-xs font-medium text-muted-foreground">
                          Thao tác
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleCandidates.map((cand) => {
                        const statusMeta = getCandidateStatusMeta(cand);
                        const lowSample = cand.sampleN < 48;
                        const blocked = cand.verdict === "BLOCKED";
                        const overKg = cand.weightKg - remainingKg;
                        return (
                          <TableRow
                            key={cand.id}
                            className={cn(
                              "border-b border-border",
                              cand.acidLocked
                                ? "bg-accent-soft hover:bg-accent-soft"
                                : blocked
                                  ? "bg-surface-subtle hover:bg-surface-subtle"
                                  : "bg-card hover:bg-surface-subtle/40",
                            )}
                          >
                            <TableCell className="py-3.5 pr-3 pl-6">
                              <button
                                type="button"
                                onClick={() => setDetailTarget(cand)}
                                className="block font-mono text-[13px] font-semibold text-heading underline-offset-4 hover:underline"
                              >
                                {cand.lotCode}
                              </button>
                              <span className="block text-[13px] text-muted-foreground">
                                {cand.coopName}
                              </span>
                            </TableCell>
                            <TableCell className="px-3 py-3.5">
                              {blocked ? (
                                <span className="text-muted-foreground">
                                  <span aria-hidden="true">–</span>
                                  <span className="sr-only">Không tính điểm</span>
                                </span>
                              ) : (
                                <ScoreMeter score={cand.score} />
                              )}
                            </TableCell>
                            <TableCell className="px-3 py-3.5">
                              <span
                                className={cn(
                                  "block font-mono text-[13px]",
                                  blocked
                                    ? "text-muted-foreground"
                                    : "font-semibold text-heading",
                                )}
                              >
                                {formatKg(cand.weightKg)}
                              </span>
                              {!cand.acidLocked && !blocked && overKg > 0 ? (
                                <span className="block text-xs text-status-warn">
                                  Dư {formatKg(overKg)}
                                </span>
                              ) : (
                                <span className="block text-xs text-muted-foreground">
                                  {cand.crates} sọt
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="px-3 py-3.5">
                              <span className="block text-[13px] text-foreground">
                                {formatBrix(cand.brix)} ·{" "}
                                {cand.defectPct.toLocaleString("vi-VN")}% lỗi
                              </span>
                              <span
                                className={cn(
                                  "block text-xs",
                                  lowSample
                                    ? "text-status-warn"
                                    : "text-muted-foreground",
                                )}
                              >
                                {lowSample ? "Thiếu mẫu: " : "Mẫu kiểm: "}
                                {cand.sampleN}/{cand.sampleTarget}
                              </span>
                            </TableCell>
                            <TableCell className="px-3 py-3.5">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 text-[13px] font-medium",
                                  statusMeta.textClass,
                                )}
                              >
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    "size-1.5 rounded-full",
                                    statusMeta.dotClass,
                                  )}
                                />
                                {statusMeta.label}
                              </span>
                            </TableCell>
                            <TableCell className="py-3.5 pr-6 pl-3 text-right">
                              {cand.acidLocked || blocked ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    cand.acidLocked
                                      ? openAcidDialog(cand)
                                      : setDetailTarget(cand)
                                  }
                                  className={cn(
                                    "h-8 text-[13px] font-medium underline-offset-4 hover:underline",
                                    cand.acidLocked
                                      ? "text-status-ok"
                                      : "text-muted-foreground",
                                  )}
                                >
                                  {cand.acidLocked ? "Chi tiết" : "Lý do"}
                                </button>
                              ) : cand.verdict === "REVIEW" && lowSample ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleRequestMeasure(cand)}
                                >
                                  Yêu cầu đo
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => openAcidDialog(cand)}
                                >
                                  Chốt nguyên lô
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
              <p className="bg-surface-subtle px-6 py-3 text-[13px] text-muted-foreground">
                Mỗi lô được chốt nguyên lô, không tách lẻ.
              </p>
            </div>
          </>
        ) : null}
      </section>

      {/* Interactive ACID Lock Dialog (6B.3) */}
      <Dialog
        open={Boolean(lockTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setLockTarget(null);
            setSimulateConflict(false);
          }
        }}
      >
        <DialogContent className="max-w-lg rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading text-base font-semibold text-heading">
              <Lock className="size-4 text-status-ok" aria-hidden="true" />
              <span>Khóa chốt nguyên lô (ACID)</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Hệ thống khóa theo thứ tự cố định để chống tranh chấp đồng thời và
              đảm bảo không gán trùng lô.
            </DialogDescription>
          </DialogHeader>

          {lockTarget ? (
            <div className="space-y-3.5">
              {/* Lock sequence pills */}
              <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-border-subtle bg-surface-subtle/60 px-3 py-2 text-xs">
                <span className="text-muted-foreground">Thứ tự khóa:</span>
                <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-heading">
                  1. lot
                </span>
                <ArrowRight
                  className="size-3 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-heading">
                  2. demand
                </span>
                <ArrowRight
                  className="size-3 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-heading">
                  3. quote
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">Khóa chống trùng:</span>
                <code className="rounded border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-heading">
                  idem_{lockTarget.demandCode.toLowerCase()}_
                  {lockTarget.lotCode.toLowerCase()}_v{lockTarget.dataVersion}
                </code>
              </div>

              {/* 5-row tabular impact summary */}
              <dl className="space-y-2 rounded-md border border-border-subtle bg-surface-subtle/40 px-3.5 py-3 text-xs">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">Lô nguyên liệu · Vùng</dt>
                  <dd className="text-right font-medium text-heading">
                    <span className="font-mono">{lockTarget.lotCode}</span> ·{" "}
                    {lockTarget.commune}, {lockTarget.province}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Khối lượng chốt (whole_lot)
                  </dt>
                  <dd className="font-medium text-heading tabular-nums">
                    {formatKg(lockTarget.weightKg)} ({lockTarget.crates} sọt)
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Giá trị nguyên lô (Tier 2)
                  </dt>
                  <dd className="font-semibold text-heading tabular-nums">
                    {formatVnd(lockTarget.weightKg * lockTarget.pricePerKgVnd)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Cước ghép 2T / Cắt → nhận
                  </dt>
                  <dd className="text-right font-medium text-heading tabular-nums">
                    {formatVnd(lockTarget.estimatedFreightSharedVnd)} ·{" "}
                    {lockTarget.maxHarvestToReceivingHours !== null
                      ? `${lockTarget.maxHarvestToReceivingHours} giờ`
                      : "Chờ xác nhận"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2">
                  <dt className="font-semibold text-heading">
                    Phiên bản dữ liệu
                  </dt>
                  <dd className="font-mono text-[11.5px] font-semibold text-status-ok tabular-nums">
                    v{lockTarget.dataVersion} → v{lockTarget.dataVersion + 1}
                  </dd>
                </div>
              </dl>

              {/* Simulate 409 Conflict toggle */}
              <div className="flex items-center justify-between rounded-md border border-border-subtle bg-card px-3 py-2 text-xs">
                <span className="font-medium text-heading">
                  Mô phỏng 409 Conflict
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={simulateConflict}
                  onClick={() => setSimulateConflict((prev) => !prev)}
                  className={cn(
                    "inline-flex h-6 items-center rounded-full border px-2.5 text-[11px] font-medium transition-colors",
                    simulateConflict
                      ? "border-status-err-border bg-status-err-bg text-status-err"
                      : "border-border bg-surface-subtle text-muted-foreground hover:text-heading",
                  )}
                >
                  {simulateConflict ? "Đang bật" : "Đang tắt"}
                </button>
              </div>

              {simulateConflict ? (
                <div className="space-y-2">
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-md border border-status-warn-border bg-status-warn-bg p-3 text-xs text-status-warn"
                  >
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Xung đột phiên bản (
                        <code className="font-mono text-[11px]">
                          data_version
                        </code>{" "}
                        đã tăng)
                      </p>
                      <p>
                        Lô vừa được cập nhật thông tin từ{" "}
                        <code className="font-mono text-[11px]">
                          v{lockTarget.dataVersion}
                        </code>{" "}
                        lên{" "}
                        <code className="font-mono text-[11px]">
                          v{lockTarget.dataVersion + 1}
                        </code>
                        . Phiếu kiểm định cũ cần xác nhận lại trước khi khóa.
                      </p>
                    </div>
                  </div>

                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-md border border-status-err-border bg-status-err-bg p-3 text-xs text-status-err"
                  >
                    <ShieldAlert
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="space-y-1.5">
                      <p className="font-semibold">
                        Trùng báo giá đã chốt (
                        <code className="font-mono text-[11px]">
                          unique_accepted_quote
                        </code>
                        )
                      </p>
                      <p>
                        Một yêu cầu chốt khác đã giữ nguyên lô này trước đó. Hệ
                        thống từ chối ghi đè để bảo vệ giao dịch nguyên lô.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleRefreshAfterConflict}
                        className="h-7 gap-1.5 rounded-md border-status-err-border bg-card px-2.5 text-[11.5px] text-status-err hover:bg-status-err-bg"
                      >
                        <RefreshCw className="size-3" aria-hidden="true" />
                        <span>Làm mới phiên bản &amp; mở khóa</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setLockTarget(null);
                setSimulateConflict(false);
              }}
              className="h-9 rounded-md px-4 text-xs"
            >
              Đóng
            </Button>
            <Button
              type="button"
              disabled={simulateConflict || !lockTarget}
              onClick={handleConfirmAcidLock}
              className="h-9 gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-45"
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span>Xác nhận chốt nguyên lô</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Candidate Detail / Blocked Reason Dialog */}
      <Dialog
        open={Boolean(detailTarget)}
        onOpenChange={(open) => !open && setDetailTarget(null)}
      >
        <DialogContent className="max-w-md rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold text-heading">
              {detailTarget?.verdict === "BLOCKED"
                ? "Lý do loại khỏi Smart Match"
                : "Chi tiết lô ứng viên"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {detailTarget ? (
                <>
                  Lô{" "}
                  <span className="font-mono font-semibold text-heading">
                    {detailTarget.lotCode}
                  </span>{" "}
                  · {detailTarget.coopName}
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          {detailTarget ? (
            <div className="space-y-3 text-xs">
              <div
                className={cn(
                  "rounded-md border p-3 leading-relaxed",
                  detailTarget.verdict === "BLOCKED"
                    ? "border-status-err-border bg-status-err-bg text-status-err"
                    : "border-status-warn-border bg-status-warn-bg text-status-warn",
                )}
              >
                {detailTarget.reason}
              </div>
              <dl className="space-y-1.5 rounded-md border border-border-subtle bg-surface-subtle/40 p-3">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Độ ngọt / Khuyết tật</dt>
                  <dd className="font-medium text-heading tabular-nums">
                    {formatBrix(detailTarget.brix)} · {detailTarget.defectPct}%
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Số mẫu kiểm định</dt>
                  <dd className="font-medium text-heading tabular-nums">
                    {detailTarget.sampleN}/{detailTarget.sampleTarget}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Phí trung chuyển</dt>
                  <dd className="font-medium text-heading tabular-nums">
                    {detailTarget.feederFeeVnd > 0
                      ? formatVnd(detailTarget.feederFeeVnd)
                      : "0 đ"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Cắt → nhận tối đa</dt>
                  <dd className="font-medium text-heading">
                    {detailTarget.maxHarvestToReceivingHours !== null
                      ? `${detailTarget.maxHarvestToReceivingHours} giờ`
                      : "Chờ xác nhận"}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDetailTarget(null)}
              className="h-8 rounded-md px-4 text-xs"
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Interactive Create Demand Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold text-heading">
              Tạo nhu cầu thu mua mới
            </DialogTitle>
            <DialogDescription className="text-xs">
              Khai báo nhu cầu nguyên liệu chế biến. Thời gian cắt → nhận có thể
              để trống nếu chưa chốt.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateDemand} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="demand-line" className="text-xs">
                  Dây chuyền
                </Label>
                <select
                  id="demand-line"
                  value={newLine}
                  onChange={(e) =>
                    setNewLine(
                      e.target.value as (typeof PRODUCT_LINES)[number]["label"],
                    )
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
                >
                  {PRODUCT_LINES.map((p) => (
                    <option key={p.label} value={p.label}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="demand-cultivar" className="text-xs">
                  Giống xoài
                </Label>
                <select
                  id="demand-cultivar"
                  value={newCultivar}
                  onChange={(e) => setNewCultivar(e.target.value as Cultivar)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="Xoài Keo">Xoài Keo</option>
                  <option value="Xoài Đài Loan">Xoài Đài Loan</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="demand-target-kg" className="text-xs">
                  Mục tiêu (kg)
                </Label>
                <Input
                  id="demand-target-kg"
                  type="number"
                  min="100"
                  step="50"
                  value={newTargetKg}
                  onChange={(e) => setNewTargetKg(e.target.value)}
                  className="h-9 text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="demand-min-lot-kg" className="text-xs">
                  Tối thiểu mỗi lô (kg)
                </Label>
                <Input
                  id="demand-min-lot-kg"
                  type="number"
                  min="50"
                  step="10"
                  value={newMinLotKg}
                  onChange={(e) => setNewMinLotKg(e.target.value)}
                  className="h-9 text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="demand-shift" className="text-xs">
                Ca tiếp nhận
              </Label>
              <select
                id="demand-shift"
                value={newShift}
                onChange={(e) => setNewShift(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
              >
                <option value="Ca sáng · 06:00–10:00">
                  Ca sáng · 06:00–10:00
                </option>
                <option value="Ca chiều · 13:30–17:00">
                  Ca chiều · 13:30–17:00
                </option>
                <option value="Ngày mai · 07:00–11:00">
                  Ngày mai · 07:00–11:00
                </option>
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="demand-max-hours" className="text-xs">
                Cắt → nhận tối đa (giờ, tùy chọn)
              </Label>
              <Input
                id="demand-max-hours"
                type="number"
                min="1"
                step="1"
                placeholder="Để trống nếu chờ xác nhận"
                value={newMaxHours}
                onChange={(e) => setNewMaxHours(e.target.value)}
                className="h-9 text-xs tabular-nums"
              />
            </div>

            <DialogFooter className="gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="h-9 rounded-md px-4 text-xs"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                className="h-9 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
              >
                Tạo nhu cầu
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
