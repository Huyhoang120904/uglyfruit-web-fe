"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/animate-ui/components/radix/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { canRoleCreateLot } from "@/lib/roles";
import { useCurrentUser } from "@/app/(auth)/_queries";
import {
  isLotEditable,
  type GrowerDraftCardPayload,
  type LotRead,
} from "@/app/(portal)/grower/_schemas";
import {
  useCancelGrowerLot,
  useCreateGrowerDraftCard,
} from "@/app/(portal)/grower/_queries";
import { GrowerLotFormDialog } from "@/app/(portal)/grower/_components/create-lot-dialog";

function wholeNumber(max: number, message: string) {
  return z
    .string()
    .refine((raw) => /^\d+$/.test(raw) && +raw >= 1 && +raw <= max, message);
}

function optionalNumber(min: number, max: number, message: string) {
  return z
    .string()
    .refine((raw) => raw === "" || (+raw >= min && +raw <= max), message);
}

const DRAFT_FIELDS = [
  { name: "crates_sampled", label: "Số sọt lấy mẫu", step: "1" },
  { name: "fruits_inspected", label: "Số quả đã kiểm", step: "1" },
  { name: "defect_rate_pct", label: "Tỷ lệ lỗi vỏ (%)", step: "0.1" },
  { name: "color_stage", label: "Màu vỏ" },
  { name: "brix", label: "°Brix (nếu có đo)", step: "0.1" },
  { name: "firmness", label: "Độ cứng kg/cm² (nếu có đo)", step: "0.1" },
] as const;

function draftSchema(cratesTotal: number) {
  return z.object({
    crates_sampled: wholeNumber(cratesTotal, `Từ 1 đến ${cratesTotal} sọt.`),
    fruits_inspected: wholeNumber(100_000, "Nhập số quả, ít nhất 1."),
    defect_rate_pct: optionalNumber(0, 100, "Từ 0 đến 100%.").refine(
      (raw) => raw !== "",
      "Vui lòng nhập tỷ lệ lỗi vỏ.",
    ),
    color_stage: z.string().trim().min(2, "Vui lòng mô tả màu vỏ.").max(80),
    brix: optionalNumber(5, 25, "°Brix từ 5 đến 25."),
    firmness: optionalNumber(0.5, 15, "Từ 0,5 đến 15 kg/cm²."),
  });
}
type DraftValues = z.infer<ReturnType<typeof draftSchema>>;

function toDraftPayload(values: DraftValues): GrowerDraftCardPayload {
  const fruits = Number(values.fruits_inspected);
  const measurement = (metric: string, raw: string, unit: string) =>
    raw === ""
      ? []
      : [
          {
            metric,
            value: Number(raw),
            unit,
            source_type: "instrument" as const,
            sample_count: fruits,
          },
        ];
  return {
    crates_sampled: Number(values.crates_sampled),
    fruits_inspected: fruits,
    visual_assessment: {
      source_type: "qa",
      defect_rate_pct: Number(values.defect_rate_pct),
      color_stage: values.color_stage,
    },
    physical_measurements: [
      ...measurement("Độ ngọt (°Brix)", values.brix, "°Brix"),
      ...measurement("Độ cứng thịt quả", values.firmness, "kg/cm²"),
    ],
  };
}

function DraftCardDialog({ lot }: { lot: LotRead }) {
  const [open, setOpen] = useState(false);
  const mutation = useCreateGrowerDraftCard();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DraftValues>({
    resolver: zodResolver(draftSchema(lot.crates_total)),
    mode: "onBlur",
    defaultValues: {
      crates_sampled: "",
      fruits_inspected: "",
      defect_rate_pct: "",
      color_stage: "",
      brix: "",
      firmness: "",
    },
  });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) reset();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          Lập phiếu nháp
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto rounded-xl border border-border bg-card p-5">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-heading">
            Phiếu nháp cho {lot.lot_code}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Vựa tự kiểm trước để KCS tham khảo. Chỉ KCS mới kết luận đạt hay
            không đạt.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-3.5"
          onSubmit={handleSubmit((values) =>
            mutation.mutate(
              { lotId: lot.id, payload: toDraftPayload(values) },
              { onSuccess: () => setOpen(false) },
            ),
          )}
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {DRAFT_FIELDS.map((field) => {
              const id = `grower-draft-${field.name}`;
              const error = errors[field.name]?.message;
              return (
                <div key={field.name} className="min-w-0 space-y-1">
                  <Label htmlFor={id} className="text-xs">
                    {field.label}
                  </Label>
                  <Input
                    id={id}
                    className="h-9 rounded-md text-[13px]"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-err` : undefined}
                    {...("step" in field
                      ? { type: "number", inputMode: "decimal", step: field.step }
                      : { placeholder: "VD: Vàng xanh đều" })}
                    {...register(field.name)}
                  />
                  {error ? (
                    <p
                      id={`${id}-err`}
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {error}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="h-9 gap-1.5 rounded-md px-4 text-[13px]"
            >
              {mutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>Gửi KCS</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CancelLotDialog({ lot }: { lot: LotRead }) {
  const [open, setOpen] = useState(false);
  const mutation = useCancelGrowerLot();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="text-destructive hover:text-destructive"
        >
          Huỷ lô
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-xl border border-border bg-card p-5">
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold text-heading">
            Huỷ lô {lot.lot_code}?
          </DialogTitle>
          <DialogDescription className="text-xs">
            Nhà máy sẽ không còn thấy lô này và không thể mở lại. Các lời mời và
            lời chào đang chờ của lô tự huỷ. Lịch sử kiểm định vẫn được giữ.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={mutation.isPending}
          >
            Quay lại
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate(lot.id, { onSettled: () => setOpen(false) })
            }
          >
            {mutation.isPending ? "Đang huỷ…" : "Xác nhận huỷ"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function LotActions({ lot }: { lot: LotRead }) {
  const { data: user } = useCurrentUser();
  if (!canRoleCreateLot(user?.role) || !isLotEditable(lot)) return null;

  return (
    <div className="flex flex-wrap gap-2">
      <GrowerLotFormDialog
        lot={lot}
        trigger={
          <Button type="button" variant="outline">
            Sửa lô
          </Button>
        }
      />
      {lot.status === "awaiting_qa" ? <DraftCardDialog lot={lot} /> : null}
      <CancelLotDialog lot={lot} />
    </div>
  );
}
