import { AppError } from "@/lib/api";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// This is intentionally lightweight for the single-instance MVP. In a
// multi-instance deployment, move the same interface to Redis/Upstash.
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { remaining: number; resetAt: number } {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const bucket = { count: 1, resetAt: now + windowMs };
    buckets.set(key, bucket);
    return { remaining: limit - 1, resetAt: bucket.resetAt };
  }

  existing.count += 1;
  if (existing.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    throw new AppError(
      "RATE_LIMITED",
      `Too many attempts. Please try again in ${retryAfter} seconds.`,
      429,
      { retryAfter },
    );
  }

  return { remaining: Math.max(0, limit - existing.count), resetAt: existing.resetAt };
}

export function requestKey(request: Request, scope: string) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  return `${scope}:${ip}`;
}

export function clearRateLimit(key: string) {
  buckets.delete(key);
}
