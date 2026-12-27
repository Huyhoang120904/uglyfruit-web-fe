"use client";

import { Loader2, LocateFixed } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCurrentLocation } from "@/components/location/use-locations";
import type { ReverseGeocodeResult } from "@/components/location/location-api";
import { cn } from "@/lib/utils";

interface CurrentLocationButtonProps {
  onLocated: (result: ReverseGeocodeResult) => void;
  label?: string;
  size?: "sm" | "default";
  className?: string;
}

export function CurrentLocationButton({
  onLocated,
  label = "Dùng vị trí hiện tại",
  size = "sm",
  className,
}: CurrentLocationButtonProps) {
  const { locate, isLocating } = useCurrentLocation();

  async function handleClick() {
    try {
      const result = await locate();
      onLocated(result);
      if (result.warning) {
        toast.info("Đã lấy tọa độ GPS", {
          description: result.warning,
        });
      } else {
        const place = [result.ward?.full_name, result.province?.name]
          .filter(Boolean)
          .join(", ");
        toast.success("Đã cập nhật vị trí hiện tại", {
          description: place || `${result.lat}, ${result.lng}`,
        });
      }
    } catch (err) {
      toast.error("Chưa lấy được vị trí hiện tại", {
        description:
          err instanceof Error
            ? err.message
            : "Vui lòng cấp quyền GPS hoặc chọn địa chỉ thủ công.",
      });
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      disabled={isLocating}
      onClick={() => void handleClick()}
      className={cn(
        "gap-1.5 rounded-md border-primary/35 bg-accent-soft text-accent-ink hover:bg-primary hover:text-primary-foreground",
        size === "sm" ? "h-7.5 px-2.5 text-[11px] font-semibold" : "h-9 px-3 text-xs font-medium",
        className,
      )}
    >
      {isLocating ? (
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <LocateFixed className="size-3.5" aria-hidden="true" />
      )}
      <span>{isLocating ? "Đang định vị…" : label}</span>
    </Button>
  );
}
