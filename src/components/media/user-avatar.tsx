"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: "size-6 text-[10px]",
  sm: "size-7 text-[11px]",
  md: "size-9 text-xs",
  lg: "size-12 text-sm",
  xl: "size-16 text-lg",
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "UF";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function AvatarImage({
  src,
  alt,
  fallbackText,
  className,
}: {
  src: string;
  alt: string;
  fallbackText: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className={className} aria-hidden="true">
        {fallbackText}
      </span>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn(className, "object-cover bg-surface-subtle")}
    />
  );
}

export function UserAvatar({
  fullName,
  avatarUrl,
  size = "sm",
  className,
}: {
  fullName: string;
  avatarUrl?: string | null;
  size?: AvatarSize;
  className?: string;
}) {
  const initials = getInitials(fullName);
  const baseClass = cn(
    "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-sidebar-primary font-semibold text-[#f2bf56]",
    SIZE_CLASSES[size],
    className,
  );

  if (avatarUrl) {
    return (
      <AvatarImage
        key={avatarUrl}
        src={avatarUrl}
        alt={`Ảnh đại diện của ${fullName}`}
        fallbackText={initials}
        className={baseClass}
      />
    );
  }

  return (
    <span className={baseClass} aria-hidden="true">
      {initials}
    </span>
  );
}
