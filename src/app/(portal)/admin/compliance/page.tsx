"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  ShieldCheck,
  XCircle,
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
import { Input } from "@/components/ui/input";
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
  MOCK_AUDIT_LOGS,
  MOCK_COMPLIANCE_ORGS,
  type MockComplianceOrg,
} from "@/lib/mock-flow-data";
import { formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function AdminCompliancePage() {
  const [orgs, setOrgs] = useState<MockComplianceOrg[]>(MOCK_COMPLIANCE_ORGS);
  const [logFilter, setLogFilter] = useState<"all" | "ok" | "warn">("all");
  const [query, setQuery] = useState("");

  const verifiedCount = orgs.filter((o) => o.verified).length;
  const totalFlwKg = orgs.reduce((sum, o) => sum + o.flwReportedKg, 0);
  const avgRejectedPct =
    orgs.length > 0
      ? orgs.reduce((sum, o) => sum + o.rejectedPct30d, 0) / orgs.length
      : 0;
  const validShaCount = orgs.filter((o) => o.sha256Valid).length;

  const filteredLogs = MOCK_AUDIT_LOGS.filter((log) => {
    if (logFilter !== "all" && log.status !== logFilter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      log.action.toLowerCase().includes(q) ||
      log.actor.toLowerCase().includes(q) ||
      log.entity.toLowerCase().includes(q) ||
      log.hashShort.toLowerCase().includes(q)
    );
  });

  function toggleVerifyOrg(org: MockComplianceOrg) {
    const nextVerified = !org.verified;
    setOrgs((prev) =>
      prev.map((item) =>
        item.id === org.id ? { ...item, verified: nextVerified } : item,
      ),
    );
    if (nextVerified) {
      toast.success(`Đã phê duyệt tuân thủ: ${org.name}`, {
        description: "Đủ điều kiện xuất báo cáo TT 17/2021 và FLW.",
      });
    } else {
      toast.warning(`Đã chuyển sang xem xét lại: ${org.name}`, {
        description: "Tạm dừng nhãn xác minh cho tới khi đối chiếu hồ sơ.",
      });
    }
  }

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      {/* Summary KPIs */}
      <Card className="py-0">
        <div className="grid grid-cols-1 divide-y divide-border-subtle sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
          <div className="p-4">
            <p className="text-xs text-muted-foreground">Tổ chức đã xác minh</p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              {verifiedCount}/{orgs.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Tổng FLW đã báo cáo (kg)
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              {formatKg(totalFlwKg)}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Tỷ lệ từ chối TB (30 ngày)
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              {avgRejectedPct.toFixed(1).replace(".", ",")}%
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">Chuỗi ký SHA-256</p>
            <p className="mt-1.5 flex items-baseline gap-2 font-heading text-2xl font-semibold text-heading tabular-nums">
              {validShaCount}/{orgs.length}
              <span className="inline-flex items-center gap-1 rounded border border-status-ok-border bg-status-ok-bg px-1.5 py-0.5 font-sans text-[11px] font-medium text-status-ok">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Khớp
              </span>
            </p>
          </div>
        </div>
      </Card>

      {/* Organization Verification Table */}
      <Card>
        <CardHeader className="border-b border-border-subtle pb-3">
          <CardTitle className="text-sm font-semibold">
            Xác minh tổ chức &amp; Mức sẵn sàng TT 17/2021
          </CardTitle>
          <CardDescription className="text-xs">
            Quản trị trạng thái phê duyệt cho HTX, vựa và nhà máy chế biến dựa
            trên hồ sơ truy xuất và tỷ lệ từ chối 30 ngày.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Tổ chức</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead>Tỉnh/Thành</TableHead>
                <TableHead>TT 17/2021</TableHead>
                <TableHead className="text-right">FLW báo cáo</TableHead>
                <TableHead className="text-right">Từ chối 30 ngày</TableHead>
                <TableHead>SHA-256</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="pr-4 text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orgs.map((org) => {
                const highReject = org.rejectedPct30d > 5;
                return (
                  <TableRow key={org.id}>
                    <TableCell className="pl-4 text-xs font-semibold text-heading">
                      {org.name}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {org.roleLabel}
                    </TableCell>
                    <TableCell className="text-xs text-foreground">
                      {org.province}
                    </TableCell>
                    <TableCell>
                      {org.tt17Ready ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-status-ok">
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          Sẵn sàng
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-status-warn">
                          <AlertTriangle className="size-3.5" aria-hidden="true" />
                          Thiếu mẫu
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-xs font-medium text-heading tabular-nums">
                      {formatKg(org.flwReportedKg)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={cn(
                          "inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                          highReject
                            ? "border-status-warn-border bg-status-warn-bg text-status-warn"
                            : "border-border-subtle bg-surface-subtle text-foreground",
                        )}
                      >
                        {org.rejectedPct30d.toFixed(1).replace(".", ",")}%
                      </span>
                    </TableCell>
                    <TableCell>
                      {org.sha256Valid ? (
                        <span className="inline-flex items-center gap-1 text-xs text-status-ok">
                          <ShieldCheck className="size-3.5" aria-hidden="true" />
                          Hợp lệ
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-status-err">
                          <XCircle className="size-3.5" aria-hidden="true" />
                          Lệch chuỗi
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
                          org.verified
                            ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                            : "border-status-warn-border bg-status-warn-bg text-status-warn",
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            org.verified ? "bg-status-ok" : "bg-status-warn",
                          )}
                          aria-hidden="true"
                        />
                        {org.verified ? "Đã xác minh" : "Đang xem xét"}
                      </span>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Button
                        variant={org.verified ? "outline" : "default"}
                        size="xs"
                        onClick={() => toggleVerifyOrg(org)}
                      >
                        {org.verified ? "Chuyển xem xét" : "Phê duyệt"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Immutable Audit Log */}
      <Card>
        <CardHeader className="border-b border-border-subtle pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-semibold">
                Nhật ký kiểm toán bất biến (TT 17/2021 &amp; FLW)
              </CardTitle>
              <CardDescription className="text-xs">
                Mọi sự kiện ký duyệt, hủy phiếu và chặn cứng tải trọng được lưu
                vết bằng mã băm SHA-256.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm mã lô, tác nhân..."
                  aria-label="Tìm nhật ký kiểm toán"
                  className="h-8 w-48 pl-8 text-xs"
                />
              </div>
              <Tabs
                value={logFilter}
                onValueChange={(v) => setLogFilter(v as "all" | "ok" | "warn")}
              >
                <TabsList>
                  <TabsTrigger value="all">Tất cả</TabsTrigger>
                  <TabsTrigger value="ok">Hợp lệ</TabsTrigger>
                  <TabsTrigger value="warn">Cảnh báo</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Thời gian</TableHead>
                <TableHead>Tác nhân</TableHead>
                <TableHead>Hành động</TableHead>
                <TableHead>Đối tượng</TableHead>
                <TableHead>SHA-256</TableHead>
                <TableHead className="pr-4">Mức độ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-xs text-muted-foreground"
                  >
                    Không tìm thấy bản ghi phù hợp bộ lọc.
                  </TableCell>
                </TableRow>
              ) : (
                filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="pl-4 text-xs text-muted-foreground tabular-nums">
                      {log.at}
                    </TableCell>
                    <TableCell className="text-xs font-medium text-heading">
                      {log.actor}
                    </TableCell>
                    <TableCell className="text-xs text-foreground">
                      {log.action}
                    </TableCell>
                    <TableCell>
                      <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-heading">
                        {log.entity}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">
                      {log.hashShort}
                    </TableCell>
                    <TableCell className="pr-4">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium",
                          log.status === "ok"
                            ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                            : "border-status-warn-border bg-status-warn-bg text-status-warn",
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            log.status === "ok"
                              ? "bg-status-ok"
                              : "bg-status-warn",
                          )}
                          aria-hidden="true"
                        />
                        {log.status === "ok" ? "Hợp lệ" : "Cảnh báo"}
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
