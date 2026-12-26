import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.url().default("http://localhost:8000/api/v1"),
  NEXT_PUBLIC_API_ORIGIN: z.url().default("http://localhost:8000"),
});

function parseEnv() {
  const result = envSchema.safeParse({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || undefined,
    NEXT_PUBLIC_API_ORIGIN: process.env.NEXT_PUBLIC_API_ORIGIN || undefined,
  });

  if (!result.success) {
    console.warn(
      "Cấu hình biến môi trường API không hợp lệ, dùng giá trị mặc định cục bộ.",
      result.error.flatten(),
    );
    return {
      NEXT_PUBLIC_API_URL: "http://localhost:8000/api/v1",
      NEXT_PUBLIC_API_ORIGIN: "http://localhost:8000",
    };
  }

  return {
    NEXT_PUBLIC_API_URL: result.data.NEXT_PUBLIC_API_URL.replace(/\/+$/, ""),
    NEXT_PUBLIC_API_ORIGIN: result.data.NEXT_PUBLIC_API_ORIGIN.replace(/\/+$/, ""),
  };
}

export const env = parseEnv();
