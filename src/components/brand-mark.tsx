import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "sm"
      ? "size-8 text-xs"
      : size === "lg"
        ? "size-11 text-base"
        : "size-[34px] text-sm";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md bg-primary font-heading font-extrabold tracking-tight text-white",
        sizeClass,
        className,
      )}
      aria-hidden="true"
    >
      UF
    </span>
  );
}
