"use client";

import { useState } from "react";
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
import { canRoleCreateLot } from "@/lib/roles";
import { useCurrentUser } from "@/app/(auth)/_queries";
import {
  isLotEditable,
  type LotRead,
} from "@/app/(portal)/grower/_schemas";
import {
  useCancelGrowerLot,
} from "@/app/(portal)/grower/_queries";
import { GrowerLotFormDialog } from "@/app/(portal)/grower/_components/create-lot-dialog";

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
            Nhà máy sẽ không còn thấy lô này và không thể mở lại. Lịch sử kiểm
            định vẫn được giữ.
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
      <CancelLotDialog lot={lot} />
    </div>
  );
}
