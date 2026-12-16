import { z } from "zod";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function checkRateLimit(
  identifier: string,
  maxRequests = Number.parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "30", 10),
  windowMs = Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10)
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const existing = buckets.get(identifier);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(identifier, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), resetAt };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAt: existing.resetAt,
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export const MAX_HISTORY_TURNS = 10;

export const ChatRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Pertanyaan minimal 3 karakter.")
    .max(1500, "Pertanyaan maksimal 1500 karakter."),
  mode: z.enum(["PUBLIC", "INTERNAL"]),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(3000),
      })
    )
    .max(MAX_HISTORY_TURNS, `Riwayat percakapan dibatasi maksimal ${MAX_HISTORY_TURNS} pesan.`)
    .optional()
    .default([]),
});

export const LoginRequestSchema = z.object({
  username: z.string().trim().min(2).max(64),
  password: z.string().min(4).max(128),
});
