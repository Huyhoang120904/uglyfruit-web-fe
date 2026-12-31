"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Plus,
  Truck,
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatKg } from "@/lib/format";
import {
  MOCK_HARVEST_SCHEDULES,
  type Cultivar,
  type MockHarvestSchedule,
  type RipenessTier,
} from "@/lib/mock-flow-data";
import { cn } from "@/lib/utils";

const STATUS_META: Record<
  MockHarvestSchedule["status"],
  { label: string; className: string }
> = {
  ready: {
    label: "Sẵn sàng hái",
    className:
      "border-status-err-border bg-status-err-bg text-status-err",
  },
  scheduled: {
    label: "Đã lên lịch",
    className:
      "border-status-ok-border bg-status-ok-bg text-status-ok",
  },
  draft: {
    label: "Bản nháp",
    className:
      "border-border-subtle bg-surface-subtle text-muted-foreground",
  },
};

function formatDisplayDate(iso: string) {
  if (!iso) return "—";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function GrowerCalendarPage() {
  const [schedules, setSchedules] = useState<MockHarvestSchedule[]>(
    MOCK_HARVEST_SCHEDULES,
  );
  const [dialogOpen, setDialogOpen] = useState(false);

  const [cultivar, setCultivar] = useState<Cultivar>("Xoài Keo");
  const [ripeness, setRipeness] = useState<RipenessTier>("Chín mềm");
  const [commune, setCommune] = useState("Xã Xuân Tâm");
  const [district, setDistrict] = useState("H. Xuân Lộc");
  const [province, setProvince] = useState("Đồng Nai");
  const [expectedDate, setExpectedDate] = useState("2027-01-03");
  const [estimatedKg, setEstimatedKg] = useState("600");
  const [estimatedCrates, setEstimatedCrates] = useState("30");
  const [note, setNote] = useState("");

  const stats = useMemo(() => {
    const totalKg = schedules.reduce((sum, s) => sum + s.estimatedKg, 0);
    const totalCrates = schedules.reduce((sum, s) => sum + s.estimatedCrates, 0);
    const urgentCount = schedules.filter(
      (s) => s.status === "ready" && s.ripeness === "Chín mềm",
    ).length;
    return { totalKg, totalCrates, urgentCount };
  }, [schedules]);

  function handleAddSchedule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const kg = Number(estimatedKg);
    const crates = Number(estimatedCrates);
    if (!Number.isFinite(kg) || kg <= 0 || !Number.isFinite(crates) || crates <= 0) {
      toast.error("Vui lòng nhập sản lượng và số sọt hợp lệ");
      return;
    }

    const newItem: MockHarvestSchedule = {
      id: `hs-${Date.now()}`,
      coopName: "HTX Xoài Xuân Lộc",
      commune: commune.trim() || "Xã Xuân Tâm",
      district: district.trim() || "H. Xuân Lộc",
      province: province.trim() || "Đồng Nai",
      cultivar,
      expectedDate: formatDisplayDate(expectedDate),
      estimatedKg: kg,
      estimatedCrates: crates,
      ripeness,
      status: ripeness === "Chín mềm" ? "ready" : "scheduled",
      note: note.trim() || "Đã đăng ký dự kiến thu hoạch.",
    };

    setSchedules((prev) => [newItem, ...prev]);
    setDialogOpen(false);
    setNote("");
    toast.success("Đã thêm lịch thu hoạch mới", {
      description: `${newItem.cultivar} · ${formatKg(newItem.estimatedKg)} (${newItem.estimatedCrates} sọt) ngày ${newItem.expectedDate}.`,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <MockPreviewBanner />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-semibold text-heading">
            Lịch thu hoạch theo tuần
          </h2>
          <p className="text-xs text-muted-foreground">
            Đăng ký sớm sản lượng dự kiến để bộ phận điều phối ghép chuyến 2T
            hoặc kích hoạt xe 1T solo khi xoài chín gấp.
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="h-9 gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover">
              <Plus className="size-3.5" aria-hidden="true" />
              Thêm lịch thu hoạch
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg rounded-xl border border-border bg-card p-5">
            <DialogHeader>
              <DialogTitle className="font-heading text-base font-semibold text-heading">
                Đăng ký lịch thu hoạch dự kiến
              </DialogTitle>
              <DialogDescription className="text-xs">
                Thông tin chỉ lưu cục bộ trong chế độ mô phỏng.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleAddSchedule} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="cal-cultivar" className="text-xs">
                    Giống xoài
                  </Label>
                  <Select
                    value={cultivar}
                    onValueChange={(v) => setCultivar(v as Cultivar)}
                  >
                    <SelectTrigger id="cal-cultivar" className="h-9 w-full text-[13px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Xoài Keo">Xoài Keo</SelectItem>
                      <SelectItem value="Xoài Đài Loan">Xoài Đài Loan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="cal-ripeness" className="text-xs">
                    Độ chín dự kiến
                  </Label>
                  <Select
                    value={ripeness}
                    onValueChange={(v) => setRipeness(v as RipenessTier)}
                  >
                    <SelectTrigger id="cal-ripeness" className="h-9 w-full text-[13px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Chín mềm">Chín mềm</SelectItem>
                      <SelectItem value="Hườm / Cứng">Hườm / Cứng</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="cal-commune" className="text-xs">
                    Xã / Phường
                  </Label>
                  <Input
                    id="cal-commune"
                    value={commune}
                    onChange={(e) => setCommune(e.target.value)}
                    className="h-9 text-[13px]"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cal-district" className="text-xs">
                    Huyện / TP
                  </Label>
                  <Input
                    id="cal-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="h-9 text-[13px]"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cal-province" className="text-xs">
                    Tỉnh
                  </Label>
                  <Input
                    id="cal-province"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="h-9 text-[13px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="cal-date" className="text-xs">
                    Ngày thu hoạch
                  </Label>
                  <Input
                    id="cal-date"
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="h-9 text-[13px] tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cal-kg" className="text-xs">
                    Sản lượng (kg)
                  </Label>
                  <Input
                    id="cal-kg"
                    type="number"
                    min={1}
                    value={estimatedKg}
                    onChange={(e) => setEstimatedKg(e.target.value)}
                    className="h-9 text-[13px] tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cal-crates" className="text-xs">
                    Số sọt dự kiến
                  </Label>
                  <Input
                    id="cal-crates"
                    type="number"
                    min={1}
                    value={estimatedCrates}
                    onChange={(e) => setEstimatedCrates(e.target.value)}
                    className="h-9 text-[13px] tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="cal-note" className="text-xs">
                  Ghi chú (tùy chọn)
                </Label>
                <Input
                  id="cal-note"
                  placeholder="Ví dụ: cần gom ca sáng, đường xe tải nhỏ…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="h-9 text-[13px]"
                />
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  className="h-9 rounded-md px-4 text-[13px]"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  className="h-9 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
                >
                  Lưu lịch thu hoạch
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border-subtle bg-border-subtle sm:grid-cols-3">
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Số đợt thu hoạch
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {schedules.length} đợt
          </dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Tổng sản lượng dự kiến
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-heading tabular-nums">
            {formatKg(stats.totalKg)}
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
            {stats.totalCrates} sọt nhựa
          </p>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-[11.5px] font-medium text-muted-foreground">
            Đợt chín gấp cần ưu tiên
          </dt>
          <dd className="mt-1 font-heading text-xl font-semibold text-status-err tabular-nums">
            {stats.urgentCount} đợt
          </dd>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Hỗ trợ lối tắt điều xe 1T solo
          </p>
        </div>
      </dl>

      {stats.urgentCount > 0 ? (
        <div
          role="note"
          className="flex flex-col gap-2.5 rounded-lg border border-status-warn-border bg-status-warn-bg/60 px-4 py-3 text-xs text-foreground sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="flex items-start gap-2 leading-snug">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-status-warn"
              aria-hidden="true"
            />
            <span>
              <strong className="font-semibold text-status-warn">
                Cảnh báo chín gấp:
              </strong>{" "}
              Lô <strong className="font-medium">Chín mềm</strong> đã sẵn sàng
              hái có thể chuyển sang báo lô ngay hoặc yêu cầu lối tắt{" "}
              <code className="rounded border border-status-warn-border bg-card px-1 py-0.5 font-mono text-[11px]">
                1T solo
              </code>{" "}
              thay vì chờ ghép chuyến 2T để tránh dập hỏng.
            </span>
          </p>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-8 w-fit shrink-0 gap-1 border-status-warn-border bg-card text-xs text-heading hover:bg-surface-subtle"
          >
            <Link href="/grower">
              <Truck className="size-3.5" aria-hidden="true" />
              Báo lô ngay
            </Link>
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {schedules.map((item) => {
          const isUrgent =
            item.status === "ready" && item.ripeness === "Chín mềm";
          const statusMeta = STATUS_META[item.status];

          return (
            <article
              key={item.id}
              className={cn(
                "flex flex-col justify-between gap-4 rounded-lg border bg-card p-4",
                isUrgent ? "border-status-err-border" : "border-border-subtle",
              )}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-heading">
                      {isUrgent ? (
                        <span
                          className="size-2 shrink-0 rounded-full bg-status-err"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span>{item.cultivar}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.commune}, {item.district}, {item.province}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                      statusMeta.className,
                    )}
                  >
                    {isUrgent ? "Chín gấp" : statusMeta.label}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2.5 rounded-md bg-surface-subtle/70 p-3 text-xs">
                  <div>
                    <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <CalendarDays className="size-3" aria-hidden="true" />
                      Ngày dự kiến
                    </dt>
                    <dd className="mt-0.5 font-semibold text-heading tabular-nums">
                      {item.expectedDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Độ chín</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {item.ripeness}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">
                      Sản lượng
                    </dt>
                    <dd className="mt-0.5 font-semibold text-heading tabular-nums">
                      {formatKg(item.estimatedKg)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">
                      Số sọt dự kiến
                    </dt>
                    <dd className="mt-0.5 font-semibold text-heading tabular-nums">
                      {item.estimatedCrates} sọt
                    </dd>
                  </div>
                </dl>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.note}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                <span className="text-[11px] text-muted-foreground">
                  {item.coopName}
                </span>
                <Button
                  asChild
                  variant={isUrgent ? "default" : "outline"}
                  size="sm"
                  className={cn(
                    "h-8 gap-1 rounded-md text-xs",
                    isUrgent &&
                      "bg-primary text-primary-foreground hover:bg-primary-hover",
                  )}
                >
                  <Link href="/grower">
                    Chuyển sang báo lô
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
