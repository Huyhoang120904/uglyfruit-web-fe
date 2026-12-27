"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authKeys } from "@/app/(auth)/_queries";
import { onboardingKeys } from "@/app/(onboarding)/_queries";
import type { UserRead } from "@/app/(auth)/_schemas";
import { formatFileSize } from "@/components/media/image-compress";
import {
  confirmMyAvatar,
  deleteMyAvatar,
  uploadImageToR2,
} from "@/components/media/media-api";
import { UserAvatar } from "@/components/media/user-avatar";

type UploadStage = "idle" | "compressing" | "presigning" | "uploading" | "saving" | "deleting";

const STAGE_LABELS: Record<UploadStage, string> = {
  idle: "",
  compressing: "Đang nén ảnh sang WebP…",
  presigning: "Đang tạo khóa tải lên R2…",
  uploading: "Đang tải ảnh lên Cloudflare R2…",
  saving: "Đang lưu ảnh đại diện…",
  deleting: "Đang xóa ảnh đại diện…",
};

export function AvatarUploader({ user }: { user: UserRead }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const busy = stage !== "idle";

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const nextPreview = URL.createObjectURL(file);
    setPreviewUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return nextPreview;
    });

    try {
      const uploaded = await uploadImageToR2(file, {
        purpose: "avatar",
        preset: "avatar",
        onStage: (nextStage) => setStage(nextStage),
      });

      setStage("saving");
      const updatedUser = await confirmMyAvatar(uploaded.objectKey);
      queryClient.setQueryData(authKeys.me(), updatedUser);
      void queryClient.invalidateQueries({ queryKey: onboardingKeys.status() });

      toast.success("Đã cập nhật ảnh đại diện WebP", {
        description: `${formatFileSize(uploaded.originalBytes)} → ${formatFileSize(uploaded.compressedBytes)} (-${uploaded.savingsPct}%)`,
      });
    } catch (error) {
      toast.error("Chưa cập nhật được ảnh đại diện", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng chọn ảnh hợp lệ dưới 10 MB.",
      });
    } finally {
      setStage("idle");
      setPreviewUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return null;
      });
    }
  }

  async function handleDelete() {
    setStage("deleting");
    try {
      const updatedUser = await deleteMyAvatar();
      queryClient.setQueryData(authKeys.me(), updatedUser);
      void queryClient.invalidateQueries({ queryKey: onboardingKeys.status() });
      toast.success("Đã xóa ảnh đại diện");
    } catch (error) {
      toast.error("Không thể xóa ảnh đại diện", {
        description:
          error instanceof Error ? error.message : "Vui lòng thử lại sau.",
      });
    } finally {
      setStage("idle");
    }
  }

  return (
    <div className="flex items-center gap-3.5 rounded-lg border border-border bg-card p-3.5">
      <UserAvatar
        fullName={user.full_name}
        avatarUrl={previewUrl ?? user.avatar_url}
        size="xl"
        className="ring-2 ring-border-subtle"
      />

      <div className="min-w-0 flex-1 space-y-1.5">
        <div>
          <p className="truncate text-xs font-semibold text-heading">
            Ảnh đại diện
          </p>
          <p className="text-[11px] leading-snug text-muted-foreground">
            Tự nén sang WebP tại trình duyệt (tối đa 10 MB).
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          onChange={(event) => void handleFileChange(event)}
          className="sr-only"
          aria-label="Chọn ảnh đại diện"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="h-7.5 gap-1.5 rounded-md px-2.5 text-[11px] font-medium"
          >
            {busy && stage !== "deleting" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Camera className="size-3.5" aria-hidden="true" />
            )}
            <span>{busy && stage !== "deleting" ? "Đang xử lý…" : "Đổi ảnh"}</span>
          </Button>

          {user.avatar_url ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => void handleDelete()}
              className="h-7.5 gap-1 rounded-md px-2 text-[11px] font-medium text-muted-foreground hover:text-destructive"
            >
              {stage === "deleting" ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-3.5" aria-hidden="true" />
              )}
              <span>Xóa</span>
            </Button>
          ) : null}
        </div>

        {busy ? (
          <p role="status" className="text-[11px] font-medium text-accent-ink">
            {STAGE_LABELS[stage]}
          </p>
        ) : null}
      </div>
    </div>
  );
}
