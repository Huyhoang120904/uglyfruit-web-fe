import { z } from "zod";

const envSchema = z.object({
  API_INTERNAL_URL: z.url().optional(),
  NEXT_PUBLIC_API_ORIGIN: z.url().default("http://127.0.0.1:8000"),
  NEXT_PUBLIC_API_URL: z.url().default("http://127.0.0.1:8000/api/v1"),
});

function parseEnv() {
  const result = envSchema.safeParse({
    API_INTERNAL_URL: process.env.API_INTERNAL_URL || undefined,
    NEXT_PUBLIC_API_ORIGIN: process.env.NEXT_PUBLIC_API_ORIGIN || undefined,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || undefined,
  });

  if (!result.success) {
    return {
      API_INTERNAL_URL: "http://127.0.0.1:8000",
      NEXT_PUBLIC_API_ORIGIN: "http://127.0.0.1:8000",
      NEXT_PUBLIC_API_URL: "http://127.0.0.1:8000/api/v1",
    };
  }

  const publicOrigin = result.data.NEXT_PUBLIC_API_ORIGIN.replace(/\/+$/, "");
  const internalOrigin = (result.data.API_INTERNAL_URL ?? publicOrigin).replace(
    /\/+$/,
    "",
  );

  return {
    API_INTERNAL_URL: internalOrigin,
    NEXT_PUBLIC_API_ORIGIN: publicOrigin,
    NEXT_PUBLIC_API_URL: result.data.NEXT_PUBLIC_API_URL.replace(/\/+$/, ""),
  };
}

export const env = parseEnv();
