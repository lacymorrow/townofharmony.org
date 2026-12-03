import { headers } from "next/headers";
import { rateLimits } from "@/config/rate-limits";
import { env } from "@/env";
import { logger } from "@/lib/logger";
import { ErrorService } from "@/server/services/error-service";
import { rateLimitService } from "@/server/services/rate-limit-service";

const WINDOW_MS = rateLimits.contactForm.duration * 1000;
const MAX_REQUESTS = rateLimits.contactForm.requests;
const TOO_MANY = "You've submitted too many messages. Please try again in an hour.";

// LAC-6012: the backend is chosen up front. The old version wrapped
// rateLimitService.checkLimit in a try/catch whose in-memory fallback could
// never run, because checkLimit does not throw when Redis is absent (it
// allows the request). So with no Upstash configured the limiter did nothing.
const redisConfigured = Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);

// Per-instance sliding window. Resets on deploy, not shared across instances.
const recentHits = new Map<string, number[]>();
const EVICTION_INTERVAL = 100;
let checkCount = 0;

const evictExpired = (now: number): void => {
  for (const [key, stamps] of recentHits) {
    const live = stamps.filter((at) => now - at < WINDOW_MS);
    if (live.length === 0) recentHits.delete(key);
    else recentHits.set(key, live);
  }
};

const inMemoryAllow = (key: string): boolean => {
  const now = Date.now();
  if (++checkCount % EVICTION_INTERVAL === 0) evictExpired(now);
  const live = (recentHits.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (live.length >= MAX_REQUESTS) {
    recentHits.set(key, live);
    return false;
  }
  live.push(now);
  recentHits.set(key, live);
  return true;
};

export const __resetInMemoryRateLimit = (): void => {
  recentHits.clear();
  checkCount = 0;
};

export async function getClientIp(): Promise<string> {
  const headersList = await headers();
  const forwarded = headersList.get("x-forwarded-for");
  if (forwarded) {
    return (forwarded.split(",")[0] ?? forwarded).trim();
  }
  return headersList.get("x-real-ip") ?? "unknown";
}

export async function checkContactFormRateLimit(
  ip: string,
  action: string
): Promise<{ allowed: boolean; error?: string }> {
  if (redisConfigured) {
    try {
      await rateLimitService.checkLimit(ip, action, rateLimits.contactForm);
      return { allowed: true };
    } catch (err: unknown) {
      if (ErrorService.isAppError(err) && err.code === "RATE_LIMITED") {
        logger.warn("Contact form rate limited", { ip, action, backend: "redis" });
        return { allowed: false, error: TOO_MANY };
      }
      logger.error("Contact form rate limit: Redis check failed, falling back to memory", {
        ip,
        action,
        error: err,
      });
    }
  }

  if (!inMemoryAllow(`${action}:${ip}`)) {
    logger.warn("Contact form rate limited", { ip, action, backend: "memory" });
    return { allowed: false, error: TOO_MANY };
  }
  return { allowed: true };
}

const TIMING_MIN_MS = 5_000;

export function validateSubmissionTiming(loadedAtStr: string | null | undefined): boolean {
  if (!loadedAtStr) return false;
  const loadedAt = parseInt(loadedAtStr, 10);
  return !Number.isNaN(loadedAt) && Date.now() - loadedAt >= TIMING_MIN_MS;
}
