"use client";

import { useState } from "react";
import { CheckCircle2, Clock, FileCheck2, Send } from "lucide-react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  MOCK_FEES,
  MOCK_REF_PRICES,
  type MockFeeRecord,
} from "@/lib/mock-flow-data";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

const FEE_STATUS_META: Record<
  MockFeeRecord["status"],
  { label: string; className: string; dotClass: string }
> = {
  verified: {
    label: "Đã xác minh",
    className: "border-status-ok-border bg-status-ok-bg text-status-ok",
    dotClass: "bg-status-ok",
  },
  awaiting_baseline: {
    label: "Chờ chứng từ baseline",
    className: "border-status-warn-border bg-status-warn-bg text-status-warn",
    dotClass: "bg-status-warn",
  },
  invoiced: {
    label: "Đã lập hóa đơn",
    className: "border-status-info-border bg-status-info-bg text-status-info",
    dotClass: "bg-status-info",
  },
};

export default function AdminFeesPage() {
  const [fees, setFees] = useState<MockFeeRecord[]>(MOCK_FEES);
  const [filter, setFilter] = useState<"all" | "awaiting_baseline" | "ready">(
    "all",
  );

  const verifiedFeesTotal = fees.reduce(
    (sum, f) => sum + (f.platformFeeVnd ?? 0),
    0,
  );
  const totalSavingVerified = fees.reduce(
    (sum, f) => sum + (f.savingVnd ?? 0),
    0,
  );
  const pendingBaselineCount = fees.filter((f) => !f.baselineDocReady).length;

  const filteredFees = fees.filter((f) => {
    if (filter === "awaiting_baseline") return !f.baselineDocReady;
    if (filter === "ready") return f.baselineDocReady;
    return true;
  });

  const priceMinBound = Math.min(
    ...MOCK_REF_PRICES.map((p) => p.minVndPerKg),
  );
  const priceMaxBound = Math.max(
    ...MOCK_REF_PRICES.map((p) => p.maxVndPerKg),
  );
  const priceSpan = Math.max(priceMaxBound - priceMinBound, 1);

  function handleRequestBaseline(record: MockFeeRecord) {
    toast.info(`Đã gửi nhắc bổ sung chứng từ baseline`, {
      description: `Lô ${record.lotCode} (${record.coopName}) chưa đủ căn cứ tính phí 25–30%.`,
    });
  }

  function handleAttachDemoBaseline(record: MockFeeRecord) {
    const demoSolo = Math.round(record.sharedFreightVnd * 1.55 / 1000) * 1000;
    const saving = demoSolo - record.sharedFreightVnd;
    const fee = Math.round((saving * record.feeRatePct) / 100);
    setFees((prev) =>
      prev.map((item) =>
        item.id === record.id
          ? {
              ...item,
              soloBaselineVnd: demoSolo,
              savingVnd: saving,
              platformFeeVnd: fee,
              baselineDocReady: true,
              status: "verified",
            }
          : item,
      ),
    );
    toast.success(`Đã xác minh chứng từ baseline (${record.lotCode})`, {
      description: `Phí nền tảng ${record.feeRatePct}% tiết kiệm cước: ${formatVnd(fee)}.`,
    });
  }

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      {/* Summary KPIs */}
      <Card className="py-0">
        <div className="grid grid-cols-1 divide-y divide-border-subtle sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Phí nền tảng đã xác minh (25–30% tiết kiệm)
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              {formatVnd(verifiedFeesTotal)}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Tổng cước tiết kiệm có chứng từ baseline
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              {formatVnd(totalSavingVerified)}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Hồ sơ chờ chứng từ baseline
            </p>
            <p className="mt-1.5 flex items-baseline gap-2 font-heading text-2xl font-semibold text-heading tabular-nums">
              {pendingBaselineCount}
              {pendingBaselineCount > 0 ? (
                <span className="rounded border border-status-warn-border bg-status-warn-bg px-1.5 py-0.5 font-sans text-[11px] font-medium text-status-warn">
                  Chưa thu phí
                </span>
              ) : (
                <span className="rounded border border-status-ok-border bg-status-ok-bg px-1.5 py-0.5 font-sans text-[11px] font-medium text-status-ok">
                  Đủ chứng từ
                </span>
              )}
            </p>
          </div>
        </div>
      </Card>

      {/* Platform Service Fee Ledger */}
      <Card>
        <CardHeader className="border-b border-border-subtle pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-semibold">
                Sổ phí dịch vụ nền tảng (25–30% phần cước tiết kiệm)
              </CardTitle>
              <CardDescription className="text-xs">
                Chỉ phát sinh phí khi có chứng từ cước lẻ đối chứng; nếu thiếu
                sẽ hiển thị rõ Chờ chứng từ baseline.
              </CardDescription>
            </div>
            <Tabs
              value={filter}
              onValueChange={(v) =>
                setFilter(v as "all" | "awaiting_baseline" | "ready")
              }
            >
              <TabsList>
                <TabsTrigger value="all">Tất cả ({fees.length})</TabsTrigger>
                <TabsTrigger value="awaiting_baseline">
                  Chờ baseline ({pendingBaselineCount})
                </TabsTrigger>
                <TabsTrigger value="ready">
                  Đã đối chứng ({fees.length - pendingBaselineCount})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Chuyến / Lô</TableHead>
                <TableHead>HTX / Vựa</TableHead>
                <TableHead className="text-right">Cước lẻ chuẩn</TableHead>
                <TableHead className="text-right">Cước ghép</TableHead>
                <TableHead className="text-right">Tiết kiệm</TableHead>
                <TableHead className="text-right">Tỷ lệ</TableHead>
                <TableHead className="text-right">Phí nền tảng</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="pr-4 text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredFees.map((row) => {
                const st = FEE_STATUS_META[row.status];
                return (
                  <TableRow key={row.id}>
                    <TableCell className="pl-4">
                      <div className="space-y-0.5">
                        <p className="font-mono text-xs font-medium text-heading">
                          {row.lotCode}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {row.tripCode}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-heading">
                      {row.coopName}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {row.soloBaselineVnd !== null ? (
                        formatVnd(row.soloBaselineVnd)
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-status-warn-border bg-status-warn-bg px-1.5 py-0.5 text-[11px] font-medium text-status-warn">
                          <Clock className="size-3" aria-hidden="true" />
                          Chờ chứng từ baseline
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatVnd(row.sharedFreightVnd)}
                    </TableCell>
                    <TableCell className="text-right text-xs font-medium text-status-ok tabular-nums">
                      {row.savingVnd !== null ? formatVnd(row.savingVnd) : "—"}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                      {row.feeRatePct}%
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-heading tabular-nums">
                      {row.platformFeeVnd !== null
                        ? formatVnd(row.platformFeeVnd)
                        : "Chưa tính"}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
                          st.className,
                        )}
                      >
                        <span
                          className={cn("size-1.5 rounded-full", st.dotClass)}
                          aria-hidden="true"
                        />
                        {st.label}
                      </span>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {!row.baselineDocReady ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => handleRequestBaseline(row)}
                          >
                            <Send className="size-3" aria-hidden="true" />
                            Nhắc nộp
                          </Button>
                          <Button
                            size="xs"
                            onClick={() => handleAttachDemoBaseline(row)}
                          >
                            <FileCheck2 className="size-3" aria-hidden="true" />
                            Xác minh mẫu
                          </Button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-status-ok">
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          Đủ căn cứ
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Weekly reference_price_indices */}
      <Card>
        <CardHeader className="border-b border-border-subtle pb-3">
          <CardTitle className="text-sm font-semibold">
            Chỉ số giá tham chiếu hàng tuần (
            <code className="font-mono text-xs font-medium">
              reference_price_indices
            </code>
            )
          </CardTitle>
          <CardDescription className="text-xs">
            Biên độ thấp nhất – trung vị – cao nhất (đ/kg) dùng để đối chiếu mặt
            bằng thu mua nội bộ.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Giống xoài</TableHead>
                <TableHead>Phân loại</TableHead>
                <TableHead>Vùng</TableHead>
                <TableHead className="min-w-[260px]">
                  Khung giá min – trung vị – max (đ/kg)
                </TableHead>
                <TableHead className="text-right">Trung vị</TableHead>
                <TableHead className="pr-4 text-right">Cập nhật</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_REF_PRICES.map((item) => {
                const median = Math.round(
                  (item.minVndPerKg + item.maxVndPerKg) / 2,
                );
                const leftPct =
                  ((item.minVndPerKg - priceMinBound) / priceSpan) * 100;
                const widthPct =
                  ((item.maxVndPerKg - item.minVndPerKg) / priceSpan) * 100;
                const medPct = ((median - priceMinBound) / priceSpan) * 100;

                return (
                  <TableRow key={item.id}>
                    <TableCell className="pl-4 text-xs font-semibold text-heading">
                      {item.cultivar}
                    </TableCell>
                    <TableCell className="text-xs text-foreground">
                      {item.grade}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {item.region}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1.5 py-1">
                        <div className="relative h-1.5 w-full rounded-full bg-surface-subtle">
                          <div
                            className="absolute top-0 h-full rounded-full bg-status-ok/35"
                            style={{
                              left: `${leftPct}%`,
                              width: `${Math.max(widthPct, 4)}%`,
                            }}
                          />
                          <div
                            className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-status-ok"
                            style={{ left: `${medPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                          <span>{formatVnd(item.minVndPerKg)}</span>
                          <span>{formatVnd(item.maxVndPerKg)}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-heading tabular-nums">
                      {formatVnd(median)}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <p className="text-xs text-heading tabular-nums">
                        {item.updatedAt}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.source}
                      </p>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
