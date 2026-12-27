import imageCompression from "browser-image-compression";

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_INPUT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

export interface CompressedWebpResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  savingsPct: number;
}

export interface CompressWebpOptions {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  initialQuality?: number;
}

function toWebpFilename(originalName: string): string {
  const base = originalName.replace(/\.[^/.]+$/, "").trim() || "image";
  return `${base}.webp`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function compressImageToWebp(
  inputFile: File,
  options: CompressWebpOptions = {},
): Promise<CompressedWebpResult> {
  if (!ALLOWED_INPUT_TYPES.has(inputFile.type)) {
    throw new Error(
      "Chỉ hỗ trợ tệp ảnh JPG, PNG, WebP, AVIF hoặc GIF (không hỗ trợ SVG).",
    );
  }
  if (inputFile.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error("Ảnh gốc vượt quá giới hạn 10 MB. Vui lòng chọn ảnh nhỏ hơn.");
  }

  const blob = await imageCompression(inputFile, {
    maxSizeMB: options.maxSizeMB ?? 2,
    maxWidthOrHeight: options.maxWidthOrHeight ?? 1600,
    initialQuality: options.initialQuality ?? 0.82,
    fileType: "image/webp",
    useWebWorker: true,
    preserveExif: false,
  });

  if (blob.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error("Ảnh sau khi nén vẫn vượt quá 10 MB.");
  }

  const webpFile = new File([blob], toWebpFilename(inputFile.name), {
    type: "image/webp",
    lastModified: Date.now(),
  });

  const savingsPct =
    inputFile.size > 0
      ? Math.max(
          0,
          Math.round(((inputFile.size - webpFile.size) / inputFile.size) * 100),
        )
      : 0;

  return {
    file: webpFile,
    originalBytes: inputFile.size,
    compressedBytes: webpFile.size,
    savingsPct,
  };
}

export function compressAvatarToWebp(
  inputFile: File,
): Promise<CompressedWebpResult> {
  return compressImageToWebp(inputFile, {
    maxSizeMB: 0.4,
    maxWidthOrHeight: 512,
    initialQuality: 0.85,
  });
}
