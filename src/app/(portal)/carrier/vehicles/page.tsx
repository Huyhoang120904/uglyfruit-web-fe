"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  PackageCheck,
  Smartphone,
  Truck,
  Wrench,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MOCK_CARRIER_VEHICLES,
  type MockCarrierVehicle,
} from "@/lib/mock-flow-data";
import { formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";

const GROSS_KG_PER_CRATE = 21.8;

const VEHICLE_STATUS_META: Record<
  MockCarrierVehicle["status"],
  { label: string; className: string; dotClass: string }
> = {
  active: {
    label: "Đang chạy",
    className: "border-status-ok-border bg-status-ok-bg text-status-ok",
    dotClass: "bg-status-ok",
  },
  idle: {
    label: "Sẵn sàng",
    className: "border-border-subtle bg-surface-subtle text-foreground",
    dotClass: "bg-muted-foreground",
  },
  maintenance: {
    label: "Bảo trì",
    className: "border-status-warn-border bg-status-warn-bg text-status-warn",
    dotClass: "bg-status-warn",
  },
};

export default function CarrierVehiclesPage() {
  const [vehicles, setVehicles] = useState<MockCarrierVehicle[]>(
    MOCK_CARRIER_VEHICLES,
  );

  const totalCratesOnBoard = vehicles.reduce(
    (sum, v) => sum + v.cratesOnBoard,
    0,
  );

  function toggleMaintenance(vehicle: MockCarrierVehicle) {
    if (vehicle.activeTrip) {
      toast.info(`Xe ${vehicle.plate} đang gán chuyến ${vehicle.activeTrip}`, {
        description: "Không thể chuyển bảo trì khi đang có lệnh vận chuyển.",
      });
      return;
    }
    const nextStatus: MockCarrierVehicle["status"] =
      vehicle.status === "maintenance" ? "idle" : "maintenance";
    setVehicles((prev) =>
      prev.map((item) =>
        item.id === vehicle.id ? { ...item, status: nextStatus } : item,
      ),
    );
    toast.info(
      nextStatus === "maintenance"
        ? `Đã tạm dừng điều phối xe ${vehicle.plate}`
        : `Xe ${vehicle.plate} đã sẵn sàng nhận chuyến`,
    );
  }

  return (
    <div className="space-y-4">
      <MockPreviewBanner />

      {/* Crate Capacity Spec Strip */}
      <Card className="py-0">
        <div className="grid grid-cols-1 divide-y divide-border-subtle sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Giới hạn xoài chín mềm (3 tầng)
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              84 sọt
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              ~{formatKg(84 * GROSS_KG_PER_CRATE)} cả bì (3 tầng × 28 sọt)
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Giới hạn xoài hườm / cứng (4 tầng)
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              112 sọt
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              ~{formatKg(112 * GROSS_KG_PER_CRATE)} cả bì (4 tầng × 28 sọt)
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Định mức quy chuẩn sọt nhựa
            </p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-heading tabular-nums">
              21,8 kg/sọt
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              Đang lưu chuyển trên đội xe: {totalCratesOnBoard} sọt
            </p>
          </div>
        </div>
      </Card>

      {/* Fleet Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {vehicles.map((vehicle) => {
          const st = VEHICLE_STATUS_META[vehicle.status];
          const softPct = Math.min(
            Math.round((vehicle.cratesOnBoard / vehicle.maxCratesSoft) * 100),
            100,
          );
          const firmPct = Math.min(
            Math.round((vehicle.cratesOnBoard / vehicle.maxCratesFirm) * 100),
            100,
          );

          return (
            <Card key={vehicle.id}>
              <CardHeader className="border-b border-border-subtle pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-md border border-border-subtle bg-surface-subtle text-heading">
                      <Truck className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <CardTitle className="font-mono text-sm font-semibold">
                        {vehicle.plate}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {vehicle.typeLabel}
                      </CardDescription>
                    </div>
                  </div>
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
                </div>
              </CardHeader>

              <CardContent className="space-y-3.5">
                <dl className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Tải trọng đăng ký</dt>
                    <dd className="font-medium text-heading tabular-nums">
                      {formatKg(vehicle.payloadKg)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">
                      Sọt đang trên xe (dư nợ)
                    </dt>
                    <dd className="inline-flex items-center gap-1 font-semibold text-heading tabular-nums">
                      <PackageCheck className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      {vehicle.cratesOnBoard} sọt
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">
                        Chín mềm (tối đa {vehicle.maxCratesSoft} sọt)
                      </span>
                      <span className="font-medium text-heading tabular-nums">
                        {vehicle.cratesOnBoard}/{vehicle.maxCratesSoft}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          softPct >= 90 ? "bg-status-warn" : "bg-status-ok",
                        )}
                        style={{ width: `${softPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">
                        Hườm / cứng (tối đa {vehicle.maxCratesFirm} sọt)
                      </span>
                      <span className="font-medium text-heading tabular-nums">
                        {vehicle.cratesOnBoard}/{vehicle.maxCratesFirm}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${firmPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                  {vehicle.activeTrip ? (
                    <Link
                      href={`/d/${vehicle.activeTrip}`}
                      className="inline-flex items-center gap-1 font-mono text-[11.5px] font-medium text-accent-ink hover:underline"
                    >
                      <Smartphone className="size-3.5" aria-hidden="true" />
                      {vehicle.activeTrip}
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="text-[11.5px] text-muted-foreground">
                      Chưa gán chuyến
                    </span>
                  )}
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => toggleMaintenance(vehicle)}
                  >
                    <Wrench className="size-3" aria-hidden="true" />
                    {vehicle.status === "maintenance" ? "Mở lại" : "Bảo trì"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Active Crate Balance Table */}
      <Card>
        <CardHeader className="border-b border-border-subtle pb-3">
          <CardTitle className="text-sm font-semibold">
            Bảng cân đối sọt nhựa theo đầu xe
          </CardTitle>
          <CardDescription className="text-xs">
            Quy đổi theo định mức {GROSS_KG_PER_CRATE.toFixed(1).replace(".", ",")} kg/sọt cả bì để phòng tránh quá tải thùng xe 2T.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Biển số</TableHead>
                <TableHead>Chuyến hiện tại</TableHead>
                <TableHead className="text-right">Sọt trên xe</TableHead>
                <TableHead className="text-right">Ước tính cả bì</TableHead>
                <TableHead className="text-right">Còn trống (chín mềm)</TableHead>
                <TableHead className="pr-4 text-right">
                  Còn trống (hườm / cứng)
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vehicles.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="pl-4 font-mono text-xs font-semibold text-heading">
                    {v.plate}
                  </TableCell>
                  <TableCell>
                    {v.activeTrip ? (
                      <span className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-heading">
                        {v.activeTrip}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-xs font-semibold text-heading tabular-nums">
                    {v.cratesOnBoard} sọt
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                    {formatKg(v.cratesOnBoard * GROSS_KG_PER_CRATE)}
                  </TableCell>
                  <TableCell className="text-right text-xs font-medium text-heading tabular-nums">
                    {Math.max(v.maxCratesSoft - v.cratesOnBoard, 0)} sọt
                  </TableCell>
                  <TableCell className="pr-4 text-right text-xs font-medium text-heading tabular-nums">
                    {Math.max(v.maxCratesFirm - v.cratesOnBoard, 0)} sọt
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
