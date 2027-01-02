import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/status-badges";
import {
  DEMAND_STATUS_LABELS,
  PROCESS_TYPE_LABELS,
  type DemandRead,
  type DemandStatus,
} from "@/lib/demand-contract";
import { formatBrix, formatKg, formatVnd } from "@/lib/format";
import { CULTIVAR_LABELS, RIPENESS_LABELS } from "@/lib/lot-contract";
import { formatDateOnly, formatDateTimeVn } from "@/lib/vn-time";

const STATUS_TONE: Record<DemandStatus, "ok" | "neutral" | "err"> = {
  open: "ok",
  closed: "neutral",
  cancelled: "err",
};

const NO_REQUIREMENT = "Không yêu cầu";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-[13px] text-foreground tabular-nums">
        {children}
      </dd>
    </div>
  );
}

function DemandProgress({ demand }: { demand: DemandRead }) {
  const { confirmed_kg, quantity_kg, remaining_kg } = demand;
  const percent = quantity_kg > 0 ? (confirmed_kg / quantity_kg) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap justify-between gap-x-3 text-xs tabular-nums">
        <span className="font-medium text-heading">
          Đã chốt {formatKg(confirmed_kg)} / {formatKg(quantity_kg)}
        </span>
        {demand.status === "open" ? (
          <span className="text-muted-foreground">
            Còn cần {formatKg(remaining_kg)}
          </span>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label="Khối lượng đã chốt"
        aria-valuemin={0}
        aria-valuemax={quantity_kg}
        aria-valuenow={Math.min(confirmed_kg, quantity_kg)}
        aria-valuetext={`${formatKg(confirmed_kg)} trên ${formatKg(quantity_kg)}`}
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle"
      >
        <div
          className="h-full rounded-full bg-status-ok"
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>
    </div>
  );
}

export function DemandCard({
  demand,
  actions,
}: {
  demand: DemandRead;
  actions?: ReactNode;
}) {
  return (
    <article
      aria-label={`Nhu cầu ${demand.demand_code}`}
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-2.5">
        <div className="min-w-0">
          <h3 className="font-heading text-sm font-semibold text-heading">
            {demand.factory_name}
          </h3>
          <p className="text-[11.5px] text-muted-foreground">
            {demand.factory_province} ·{" "}
            <span className="font-mono">{demand.demand_code}</span>
          </p>
        </div>
        <StatusDot tone={demand.is_expired ? "warn" : STATUS_TONE[demand.status]}>
          {demand.is_expired ? "Đã quá hạn" : DEMAND_STATUS_LABELS[demand.status]}
        </StatusDot>
      </header>

      <DemandProgress demand={demand} />

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-3">
        <Fact label="Giống · Dây chuyền">
          {CULTIVAR_LABELS[demand.cultivar]} ·{" "}
          {PROCESS_TYPE_LABELS[demand.process_type]}
        </Fact>
        <Fact label="Khối lượng cần">
          <span className="font-semibold text-heading">
            {formatKg(demand.quantity_kg)}
          </span>{" "}
          (±{demand.quantity_tolerance_pct.toLocaleString("vi-VN")}%)
        </Fact>
        <Fact label="Giá mua">
          <span className="font-semibold text-heading">
            {formatVnd(demand.price_vnd_kg)}
          </span>
          /kg
        </Fact>
        <Fact label="Ngày nhận">{formatDateOnly(demand.receiving_date)}</Fact>
        <Fact label="Khung giờ nhận">
          {demand.window_start && demand.window_end
            ? `${demand.window_start.slice(0, 5)}–${demand.window_end.slice(0, 5)}`
            : "Chờ xưởng xác nhận"}
        </Fact>
        <Fact label="Hạn trả lời">
          {demand.respond_by
            ? formatDateTimeVn(demand.respond_by)
            : "Không đặt hạn"}
        </Fact>
        <Fact label="Độ chín nhận">
          {demand.accepted_ripeness
            .map((ripeness) => RIPENESS_LABELS[ripeness])
            .join(" · ")}
        </Fact>
        <Fact label="°Brix tối thiểu">
          {demand.min_brix === null
            ? NO_REQUIREMENT
            : formatBrix(demand.min_brix)}
        </Fact>
        <Fact label="Tỷ lệ lỗi tối đa">
          {demand.max_defect_pct === null
            ? NO_REQUIREMENT
            : `${demand.max_defect_pct.toLocaleString("vi-VN")}%`}
        </Fact>
      </dl>

      {demand.notes ? (
        <p className="whitespace-pre-line break-words rounded-md bg-surface-subtle px-3 py-2 text-xs text-foreground">
          {demand.notes}
        </p>
      ) : null}

      {actions ? (
        <div className="mt-auto flex flex-wrap justify-end gap-2">
          {actions}
        </div>
      ) : null}
    </article>
  );
}

export function DemandPager({
  page,
  pageSize,
  total,
  onPageChange,
  label = "Phân trang nhu cầu",
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  label?: string;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (page === 1 && pageCount === 1) return null;

  return (
    <nav
      aria-label={label}
      className="flex items-center justify-end gap-2 text-xs text-muted-foreground"
    >
      <Button
        type="button"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Trang trước
      </Button>
      <span className="tabular-nums">
        Trang {page}/{pageCount}
      </span>
      <Button
        type="button"
        variant="outline"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        Trang sau
      </Button>
    </nav>
  );
}
