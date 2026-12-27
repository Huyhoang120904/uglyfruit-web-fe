import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  size = "md",
  loading = "eager",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
  loading?: "eager" | "lazy";
}) {
  const sizeClass =
    size === "sm"
      ? "size-8 text-xs"
      : size === "lg"
        ? "size-11 text-base"
        : "size-[34px] text-sm";

  return (
    <Image
      src="/mango-logo.svg"
      width={44}
      height={44}
      alt=""
      loading={loading}
      className={cn("shrink-0", sizeClass, className)}
    />
  );
}
