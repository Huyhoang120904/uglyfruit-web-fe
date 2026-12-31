"use client";

import { useMemo, useState } from "react";
import { Check, Pencil, SlidersHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MOCK_SPECS, type MockProcessorSpec } from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type TriBool = "null" | "true" | "false";

export default function FactorySpecsPage() {
  const [specs, setSpecs] = useState<MockProcessorSpec[]>(MOCK_SPECS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftBrix, setDraftBrix] = useState("");
  const [draftDefect, setDraftDefect] = useState("");
  const [draftHours, setDraftHours] = useState("");
  const [draftExchange, setDraftExchange] = useState<TriBool>("null");

  const stats = useMemo(() => {
    const activeCount = specs.filter((s) => s.active).length;
    const avgBrix =
      specs.length > 0
        ? specs.reduce((acc, s) => acc + s.minBrix, 0) / specs.length
        : 0;
    const pendingHours = specs.filter(
      (s) => s.maxHarvestToReceivingHours === null,
    ).length;
    return { activeCount, avgBrix, pendingHours };
  }, [specs]);

  function startEdit(spec: MockProcessorSpec) {
    setEditingId(spec.id);
    setDraftBrix(String(spec.minBrix));
    setDraftDefect(String(spec.maxDefectPct));
    setDraftHours(
      spec.maxHarvestToReceivingHours === null
        ? ""
        : String(spec.maxHarvestToReceivingHours),
    );
    setDraftExchange(
      spec.crateExchangeAvailable === null
        ? "null"
        : spec.crateExchangeAvailable
          ? "true"
          : "false",
    );
  }

  function saveEdit(spec: MockProcessorSpec) {
    const brix = Number(draftBrix);
    const defect = Number(draftDefect);
    const hours = draftHours.trim() === "" ? null : Number(draftHours.trim());

    if (!Number.isFinite(brix) || brix <= 0 || brix > 30) {
      toast.error("Ngưỡng °Brix phải nằm trong khoảng 0–30.");
      return;
    }
    if (!Number.isFinite(defect) || defect < 0 || defect > 100) {
      toast.error("Tỷ lệ khuyết tật phải nằm trong khoảng 0–100%.");
      return;
    }
    if (hours !== null && (!Number.isFinite(hours) || hours <= 0)) {
      toast.error("Giờ cắt → nhận tối đa phải lớn hơn 0 hoặc để trống.");
      return;
    }

    const exchangeVal =
      draftExchange === "null" ? null : draftExchange === "true";

    setSpecs((prev) =>
      prev.map((item) =>
        item.id === spec.id
          ? {
              ...item,
              minBrix: brix,
              maxDefectPct: defect,
              maxHarvestToReceivingHours: hours,
              crateExchangeAvailable: exchangeVal,
              updatedAt: "29/12/2026",
            }
          : item,
      ),
    );
    setEditingId(null);
    toast.success(`Đã cập nhật tiêu chuẩn ${spec.productLine}`, {
      description:
        hours === null
          ? `Ngưỡng ${brix.toFixed(1)} °Brix · Cắt → nhận: Chờ xác nhận.`
          : `Ngưỡng ${brix.toFixed(1)} °Brix · Cắt → nhận tối đa: ${hours} giờ.`,
    });
  }

  function toggleActive(spec: MockProcessorSpec) {
    const next = !spec.active;
    setSpecs((prev) =>
      prev.map((item) =>
        item.id === spec.id
          ? { ...item, active: next, updatedAt: "29/12/2026" }
          : item,
      ),
    );
    toast.info(
      next
        ? `Đã kích hoạt lại tiêu chuẩn ${spec.productLine}`
        : `Đã tạm ngưng tiêu chuẩn ${spec.productLine}`,
    );
  }

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-semibold text-heading">
            Tiêu chuẩn chế biến (
            <code className="font-mono text-sm">processor_specs</code>)
          </h2>
          <p className="text-xs text-muted-foreground">
            Điều chỉnh ngưỡng độ ngọt, khuyết tật và thời gian cắt → nhận cho
            từng dây chuyền.
          </p>
        </div>
        <span className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md border border-border-subtle bg-card px-2.5 text-xs text-muted-foreground">
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          <span>{stats.activeCount} dây chuyền áp dụng</span>
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle sm:grid-cols-3">
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Tiêu chuẩn đang hoạt động
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-status-ok tabular-nums">
            {stats.activeCount} / {specs.length}
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Ngưỡng °Brix trung bình
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-heading tabular-nums">
            {stats.avgBrix.toFixed(1)} °Brix
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Chờ xác nhận cắt → nhận
          </dt>
          <dd className="mt-1 font-heading text-lg font-semibold text-status-warn tabular-nums">
            {stats.pendingHours} dây chuyền
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {specs.map((spec) => {
          const isEditing = editingId === spec.id;
          return (
            <section
              key={spec.id}
              className="flex flex-col rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-start justify-between gap-2 border-b border-border-subtle pb-3">
                <div className="min-w-0">
                  <h3 className="font-heading text-sm font-semibold text-heading">
                    {spec.productLine}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {spec.cultivar} · {spec.ripeness}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={spec.active}
                  onClick={() => toggleActive(spec)}
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-medium transition-colors",
                    spec.active
                      ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                      : "border-border bg-surface-subtle text-muted-foreground",
                  )}
                >
                  {spec.active ? "Đang bật" : "Tạm ngưng"}
                </button>
              </div>

              {isEditing ? (
                <div className="flex-1 space-y-3 py-3 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label htmlFor={`brix-${spec.id}`} className="text-[11px]">
                        °Brix tối thiểu
                      </Label>
                      <Input
                        id={`brix-${spec.id}`}
                        type="number"
                        step="0.1"
                        min="1"
                        max="30"
                        value={draftBrix}
                        onChange={(e) => setDraftBrix(e.target.value)}
                        className="h-8 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor={`defect-${spec.id}`}
                        className="text-[11px]"
                      >
                        Khuyết tật tối đa (%)
                      </Label>
                      <Input
                        id={`defect-${spec.id}`}
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={draftDefect}
                        onChange={(e) => setDraftDefect(e.target.value)}
                        className="h-8 text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`hours-${spec.id}`} className="text-[11px]">
                      Cắt → nhận tối đa (giờ, để trống nếu chưa xác nhận)
                    </Label>
                    <Input
                      id={`hours-${spec.id}`}
                      type="number"
                      step="1"
                      min="1"
                      placeholder="Chờ xác nhận"
                      value={draftHours}
                      onChange={(e) => setDraftHours(e.target.value)}
                      className="h-8 text-xs tabular-nums"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor={`exchange-${spec.id}`}
                      className="text-[11px]"
                    >
                      Đổi sọt nhựa 1:1 tại cổng
                    </Label>
                    <select
                      id={`exchange-${spec.id}`}
                      value={draftExchange}
                      onChange={(e) =>
                        setDraftExchange(e.target.value as TriBool)
                      }
                      className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
                    >
                      <option value="null">Chờ xác nhận</option>
                      <option value="true">Có hỗ trợ đổi 1:1</option>
                      <option value="false">Không hỗ trợ</option>
                    </select>
                  </div>
                </div>
              ) : (
                <dl className="flex-1 space-y-2 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">°Brix tối thiểu</dt>
                    <dd className="font-semibold text-heading tabular-nums">
                      ≥ {spec.minBrix.toFixed(1)} °Brix
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">Khuyết tật tối đa</dt>
                    <dd className="font-semibold text-heading tabular-nums">
                      ≤ {spec.maxDefectPct}%
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">Quy cách sọt</dt>
                    <dd className="font-medium text-heading tabular-nums">
                      {spec.crateWeightKg} kg / sọt
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">
                      Cắt → nhận tối đa
                    </dt>
                    <dd
                      className={cn(
                        "font-medium tabular-nums",
                        spec.maxHarvestToReceivingHours === null
                          ? "text-status-warn"
                          : "text-heading",
                      )}
                    >
                      {spec.maxHarvestToReceivingHours === null
                        ? "Chờ xác nhận"
                        : `${spec.maxHarvestToReceivingHours} giờ`}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">
                      Đổi sọt 1:1 tại cổng
                    </dt>
                    <dd
                      className={cn(
                        "font-medium",
                        spec.crateExchangeAvailable === null
                          ? "text-status-warn"
                          : spec.crateExchangeAvailable
                            ? "text-status-ok"
                            : "text-muted-foreground",
                      )}
                    >
                      {spec.crateExchangeAvailable === null
                        ? "Chờ xác nhận"
                        : spec.crateExchangeAvailable
                          ? "Có hỗ trợ"
                          : "Không hỗ trợ"}
                    </dd>
                  </div>
                </dl>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  Cập nhật {spec.updatedAt}
                </span>
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingId(null)}
                      className="h-7 gap-1 px-2 text-xs"
                    >
                      <X className="size-3" aria-hidden="true" />
                      <span>Hủy</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => saveEdit(spec)}
                      className="h-7 gap-1 bg-primary px-2.5 text-xs text-primary-foreground hover:bg-primary-hover"
                    >
                      <Check className="size-3" aria-hidden="true" />
                      <span>Lưu</span>
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => startEdit(spec)}
                    className="h-7 gap-1 px-2.5 text-xs"
                  >
                    <Pencil className="size-3" aria-hidden="true" />
                    <span>Chỉnh sửa</span>
                  </Button>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
