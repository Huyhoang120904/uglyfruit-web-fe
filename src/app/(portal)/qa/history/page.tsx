"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Copy,
  Fingerprint,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { MockPreviewBanner } from "@/components/mock-preview-banner";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  MOCK_KCS_HISTORY,
  type MockKcsHistoryEntry,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

type HistoryFilter = "all" | "signed" | "voided_on_edit" | "superseded";

const ACTION_META: Record<
  MockKcsHistoryEntry["action"],
  { label: string; dot: string; text: string }
> = {
  signed: {
    label: "Đang hiệu lực",
    dot: "bg-status-ok",
    text: "text-status-ok",
  },
  voided_on_edit: {
    label: "Bị hủy duyệt",
    dot: "bg-status-err-bar",
    text: "text-status-err",
  },
  superseded: {
    label: "Đã thay thế",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
  },
};

export default function QAHistoryPage() {
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [search, setSearch] = useState("");
  const [requestedIds, setRequestedIds] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    const signed = MOCK_KCS_HISTORY.filter((e) => e.action === "signed").length;
    const voided = MOCK_KCS_HISTORY.filter(
      (e) => e.action === "voided_on_edit",
    ).length;
    const superseded = MOCK_KCS_HISTORY.filter(
      (e) => e.action === "superseded",
    ).length;
    return {
      total: MOCK_KCS_HISTORY.length,
      signed,
      voided,
      superseded,
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MOCK_KCS_HISTORY.filter((entry) => {
      if (filter !== "all" && entry.action !== filter) return false;
      if (!q) return true;
      return (
        entry.lotCode.toLowerCase().includes(q) ||
        entry.coopName.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.sha256Short.toLowerCase().includes(q)
      );
    });
  }, [filter, search]);

  function handleRequestReinspection(entry: MockKcsHistoryEntry) {
    setRequestedIds((prev) => ({ ...prev, [entry.id]: true }));
    toast.success(
      `Đã gửi yêu cầu kiểm định lại cho lô ${entry.lotCode} (phiên bản v${entry.dataVersion}).`,
    );
  }

  function handleCopyHash(hash: string) {
    void navigator.clipboard?.writeText(hash).then(
      () => toast.success(`Đã sao chép mã băm ${hash}.`),
      () => toast.info(`Mã băm: ${hash}`),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <MockPreviewBanner />

      <dl
        aria-label="Thống kê lịch sử kiểm định"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle lg:grid-cols-4"
      >
        <div className="bg-card px-4 py-3">
          <dt className="text-xs font-medium text-muted-foreground">
            Tổng bản ghi ký duyệt
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {stats.total} phiếu
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Chuỗi kiểm toán bất biến SHA-256
          </p>
        </div>

        <div className={cn("px-4 py-3", stats.signed > 0 ? "bg-status-ok-bg" : "bg-card")}>
          <dt className="text-xs font-medium text-muted-foreground">
            Đang hiệu lực
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-status-ok tabular-nums">
            {stats.signed} phiếu
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Sẵn sàng ghép chuyến xe
          </p>
        </div>

        <div className={cn("px-4 py-3", stats.voided > 0 ? "bg-status-err-bg" : "bg-card")}>
          <dt className="text-xs font-medium text-muted-foreground">
            Bị hủy duyệt tự động
          </dt>
          <dd
            className={cn(
              "mt-1 font-heading text-xl font-semibold tabular-nums",
              stats.voided > 0 ? "text-status-err" : "text-heading",
            )}
          >
            {stats.voided} phiếu
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Do sửa dữ liệu sau khi ký
          </p>
        </div>

        <div className="bg-card px-4 py-3">
          <dt className="text-xs font-medium text-muted-foreground">
            Đã thay thế (bản cũ)
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {stats.superseded} phiếu
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Lưu trữ đối chiếu lịch sử
          </p>
        </div>
      </dl>

      <section
        aria-label="Nhật ký phiên bản kiểm định KCS"
        className="overflow-hidden rounded-xl border border-border bg-card"
      >
        <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-3 md:flex-row md:items-center md:justify-between">
          <Tabs
            value={filter}
            onValueChange={(value) => setFilter(value as HistoryFilter)}
          >
            <TabsList className="h-8 rounded-md border border-border-subtle bg-surface-subtle p-0.5">
              <TabsTrigger
                value="all"
                className="h-7 rounded-[5px] px-2.5 text-xs data-active:bg-card data-active:text-heading"
              >
                Tất cả ({stats.total})
              </TabsTrigger>
              <TabsTrigger
                value="signed"
                className="h-7 rounded-[5px] px-2.5 text-xs data-active:bg-card data-active:text-heading"
              >
                Đang hiệu lực ({stats.signed})
              </TabsTrigger>
              <TabsTrigger
                value="voided_on_edit"
                className="h-7 rounded-[5px] px-2.5 text-xs data-active:bg-card data-active:text-heading"
              >
                Bị hủy duyệt ({stats.voided})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative w-full md:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Label htmlFor="history-search" className="sr-only">
              Tìm mã lô, HTX hoặc người ký
            </Label>
            <Input
              id="history-search"
              type="search"
              placeholder="Tìm mã lô, HTX, người ký…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 rounded-md bg-background pl-8 text-xs"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Không có bản ghi phù hợp điều kiện lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[840px]">
              <TableCaption className="sr-only">
                Lịch sử ký duyệt, thay thế và hủy hiệu lực phiếu kiểm định KCS.
              </TableCaption>
              <TableHeader>
                <TableRow className="border-b border-border-subtle bg-surface-subtle/75 hover:bg-surface-subtle/75">
                  <TableHead className="px-4 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Mã lô · Phiên bản
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    HTX · Giống
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Hiệu lực
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Ghi nhận kiểm toán
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    Người thực hiện · Lúc
                  </TableHead>
                  <TableHead className="px-3 py-2 text-[11.5px] font-medium text-muted-foreground">
                    SHA-256
                  </TableHead>
                  <TableHead className="px-4 py-2 text-right text-[11.5px] font-medium text-muted-foreground">
                    Thao tác
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((entry) => {
                  const meta = ACTION_META[entry.action];
                  const isVoided = entry.action === "voided_on_edit";
                  const requested = Boolean(requestedIds[entry.id]);

                  return (
                    <TableRow
                      key={entry.id}
                      className={cn(
                        "border-b border-border-subtle transition-colors",
                        isVoided
                          ? "bg-status-err-bg/60 hover:bg-status-err-bg/80"
                          : "bg-card hover:bg-surface-subtle/50",
                      )}
                    >
                      <TableCell className="px-4 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[12.5px] font-semibold text-heading tabular-nums">
                            {entry.lotCode}
                          </span>
                          <span className="rounded-[5px] border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[10.5px] text-foreground">
                            {entry.revision}
                          </span>
                          <span className="rounded-[5px] border border-border-subtle bg-card px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground tabular-nums">
                            v{entry.dataVersion}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="px-3 py-3 align-top">
                        <p className="text-[12.5px] font-medium text-heading">
                          {entry.coopName}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                          {entry.cultivar}
                        </p>
                      </TableCell>

                      <TableCell className="px-3 py-3 align-top">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium",
                            meta.text,
                          )}
                        >
                          <span
                            className={cn("size-1.5 rounded-full", meta.dot)}
                            aria-hidden="true"
                          />
                          {meta.label}
                        </span>
                      </TableCell>

                      <TableCell className="min-w-64 max-w-xs whitespace-normal px-3 py-3 align-top">
                        <p className="text-xs leading-relaxed text-foreground">
                          {entry.reason}
                        </p>
                        {isVoided ? (
                          <div className="mt-1.5 inline-flex max-w-full items-start gap-1 rounded-[5px] border border-status-err-border bg-card px-2 py-0.5 font-mono text-[10.5px] text-status-err">
                            <AlertTriangle
                              className="mt-0.5 size-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 break-all">
                              lot_material_data_changed_requires_kcs_reapproval
                            </span>
                          </div>
                        ) : null}
                      </TableCell>

                      <TableCell className="px-3 py-3 align-top">
                        <p className="text-xs font-medium text-heading">
                          {entry.actorName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                          {entry.at}
                        </p>
                      </TableCell>

                      <TableCell className="px-3 py-3 align-top">
                        <button
                          type="button"
                          onClick={() => handleCopyHash(entry.sha256Short)}
                          className="inline-flex items-center gap-1 rounded-[5px] border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:border-border hover:bg-card"
                          title="Sao chép mã băm SHA-256"
                        >
                          <Fingerprint
                            className="size-3 text-muted-foreground"
                            aria-hidden="true"
                          />
                          {entry.sha256Short}
                          <Copy
                            className="size-2.5 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </button>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-right align-top">
                        {isVoided ? (
                          requested ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-status-ok">
                              <ShieldCheck
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Đã yêu cầu
                            </span>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => handleRequestReinspection(entry)}
                              className="h-7 gap-1 rounded-md border-border bg-card px-2.5 text-xs font-medium text-heading shadow-2xs hover:bg-surface-subtle"
                            >
                              <RefreshCw
                                className="size-3"
                                aria-hidden="true"
                              />
                              Yêu cầu kiểm định lại
                            </Button>
                          )
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="flex flex-col gap-1 border-t border-border-subtle bg-surface-subtle/40 px-4 py-2 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            Mọi chỉnh sửa khối lượng hoặc thuộc tính quan trọng sau khi ký sẽ tự
            tăng <code className="font-mono text-foreground">data_version</code>{" "}
            và vô hiệu hóa duyệt cũ để bảo toàn chuỗi đối soát.
          </p>
          <p className="shrink-0 tabular-nums">
            Hiển thị {filtered.length} / {MOCK_KCS_HISTORY.length} bản ghi
          </p>
        </div>
      </section>
    </div>
  );
}
