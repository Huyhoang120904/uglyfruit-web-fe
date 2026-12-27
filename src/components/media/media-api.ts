import { z } from "zod";
import { fetchClient } from "@/lib/fetch-client";
import { userReadSchema, type UserRead } from "@/app/(auth)/_schemas";
import {
  compressAvatarToWebp,
  compressImageToWebp,
  type CompressWebpOptions,
} from "@/components/media/image-compress";

export type MediaPurpose = "avatar" | "lot_photo" | "qc_photo" | "org_logo";

export const presignUploadResponseSchema = z.object({
  upload_url: z.string(),
  upload_method: z.literal("PUT"),
  upload_headers: z.record(z.string(), z.string()),
  object_key: z.string(),
  public_url: z.string(),
  expires_in: z.number().int().positive(),
  max_size_bytes: z.number().int().positive(),
  storage_backend: z.enum(["cloudflare_r2", "local_dev_r2_emulator"]),
});

export type PresignUploadResponse = z.infer<typeof presignUploadResponseSchema>;

export interface UploadedImageResult {
  objectKey: string;
  publicUrl: string;
  storageBackend: PresignUploadResponse["storage_backend"];
  originalBytes: number;
  compressedBytes: number;
  savingsPct: number;
}

export async function uploadImageToR2(
  inputFile: File,
  options: {
    purpose: MediaPurpose;
    preset?: "avatar" | "standard";
    compress?: CompressWebpOptions;
    onStage?: (stage: "compressing" | "presigning" | "uploading") => void;
  },
): Promise<UploadedImageResult> {
  options.onStage?.("compressing");
  const compressed =
    options.preset === "avatar" || options.purpose === "avatar"
      ? await compressAvatarToWebp(inputFile)
      : await compressImageToWebp(inputFile, options.compress);

  options.onStage?.("presigning");
  const rawPresign = await fetchClient.post<unknown>("/media/presign-upload", {
    purpose: options.purpose,
    content_type: "image/webp",
    size_bytes: compressed.file.size,
    filename: compressed.file.name,
  });
  const presign = presignUploadResponseSchema.parse(rawPresign);

  options.onStage?.("uploading");
  // Direct PUT to Cloudflare R2 (or local dev emulator) — never send app Bearer token.
  const putRes = await fetch(presign.upload_url, {
    method: "PUT",
    headers: presign.upload_headers,
    body: compressed.file,
  });

  if (!putRes.ok) {
    throw new Error(
      `Tải ảnh lên kho lưu trữ thất bại (HTTP ${putRes.status}). Vui lòng thử lại.`,
    );
  }

  return {
    objectKey: presign.object_key,
    publicUrl: presign.public_url,
    storageBackend: presign.storage_backend,
    originalBytes: compressed.originalBytes,
    compressedBytes: compressed.compressedBytes,
    savingsPct: compressed.savingsPct,
  };
}

export async function confirmMyAvatar(objectKey: string): Promise<UserRead> {
  const raw = await fetchClient.put<unknown>("/auth/me/avatar", {
    object_key: objectKey,
  });
  return userReadSchema.parse(raw);
}

export async function deleteMyAvatar(): Promise<UserRead> {
  const raw = await fetchClient.delete<unknown>("/auth/me/avatar");
  return userReadSchema.parse(raw);
}
