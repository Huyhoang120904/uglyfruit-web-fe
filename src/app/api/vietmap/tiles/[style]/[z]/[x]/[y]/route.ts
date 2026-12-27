import { NextResponse } from "next/server";
import { env } from "@/lib/env";

const ALLOWED_STYLES = new Set(["tm", "lm"]);
const STRICT_INT_RE = /^\d+$/;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47] as const;

function parseTileInt(raw: string): number | null {
  if (!STRICT_INT_RE.test(raw)) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) return null;
  return parsed;
}

function isPngBuffer(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 8) return false;
  const view = new Uint8Array(buf, 0, 4);
  return (
    view[0] === PNG_MAGIC[0] &&
    view[1] === PNG_MAGIC[1] &&
    view[2] === PNG_MAGIC[2] &&
    view[3] === PNG_MAGIC[3]
  );
}

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ style: string; z: string; x: string; y: string }>;
  },
) {
  const { style, z: zRaw, x: xRaw, y: yRaw } = await context.params;

  if (!ALLOWED_STYLES.has(style)) {
    return NextResponse.json(
      { detail: "Style bản đồ không hợp lệ (chỉ hỗ trợ 'tm' hoặc 'lm')." },
      { status: 400 },
    );
  }

  const z = parseTileInt(zRaw);
  const x = parseTileInt(xRaw);
  const y = parseTileInt(yRaw);

  if (z === null || x === null || y === null || z > 18) {
    return NextResponse.json(
      { detail: "Toạ độ tile z/x/y không hợp lệ (0 <= z <= 18)." },
      { status: 400 },
    );
  }

  const maxIndex = 2 ** z;
  if (x >= maxIndex || y >= maxIndex) {
    return NextResponse.json(
      { detail: `Chỉ số tile x/y vượt giới hạn mức zoom z=${z}.` },
      { status: 400 },
    );
  }

  const targetUrl = `${env.API_INTERNAL_URL}/api/v1/vietmap/tiles/${style}/${z}/${x}/${y}`;

  try {
    const upstream = await fetch(targetUrl, {
      method: "GET",
      headers: { Accept: "image/png" },
      cache: "force-cache",
      next: { revalidate: 86400 },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { detail: `Không tải được tile VietMap (HTTP ${upstream.status}).` },
        { status: upstream.status === 404 ? 404 : 502 },
      );
    }

    const buffer = await upstream.arrayBuffer();
    if (!isPngBuffer(buffer)) {
      return NextResponse.json(
        { detail: "Dữ liệu tile trả về không phải ảnh PNG hợp lệ." },
        { status: 502 },
      );
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { detail: "Không thể kết nối máy chủ backend để tải tile VietMap." },
      { status: 502 },
    );
  }
}
