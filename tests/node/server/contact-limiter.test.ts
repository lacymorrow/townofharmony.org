/**
 * LAC-6012: the old limiter wrapped rateLimitService.checkLimit in a try/catch
 * whose in-memory fallback could never run (checkLimit does not throw when
 * Redis is absent), so with no Upstash configured nothing was ever limited.
 * This pins the bounded behaviour with no Redis.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/env", () => ({ env: {} }));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() } }));
const { checkLimit } = vi.hoisted(() => ({ checkLimit: vi.fn(async () => undefined) }));
vi.mock("@/server/services/rate-limit-service", () => ({ rateLimitService: { checkLimit } }));

import { rateLimits } from "@/config/rate-limits";
import {
  __resetInMemoryRateLimit,
  checkContactFormRateLimit,
} from "@/server/utils/contact-rate-limit";

describe("contact limiter without Redis", () => {
  beforeEach(() => __resetInMemoryRateLimit());

  it("blocks the request after the configured count and never calls Redis", async () => {
    for (let i = 0; i < rateLimits.contactForm.requests; i++) {
      expect((await checkContactFormRateLimit("1.2.3.4", "contact-form")).allowed).toBe(true);
    }
    expect((await checkContactFormRateLimit("1.2.3.4", "contact-form")).allowed).toBe(false);
    expect(checkLimit).not.toHaveBeenCalled();
  });

  it("counts per IP and per action", async () => {
    for (let i = 0; i < rateLimits.contactForm.requests; i++) {
      await checkContactFormRateLimit("1.2.3.4", "contact-form");
    }
    expect((await checkContactFormRateLimit("5.6.7.8", "contact-form")).allowed).toBe(true);
    expect((await checkContactFormRateLimit("1.2.3.4", "other-form")).allowed).toBe(true);
  });
});
