/**
 * LAC-6012: the live /contact form posts to submitTownContactForm, which had a
 * honeypot, timing and a limiter but no content rules. A digits-only body (the
 * LAC-5633 payload) must be refused with an explanation and must send nothing.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { sendMock } = vi.hoisted(() => ({
  sendMock: vi.fn(),
}));

vi.mock("@/env", () => ({
  env: {},
}));

vi.mock("@/config/site-config", () => ({
  siteConfig: {
    name: "Town of Harmony",
    email: { noreply: "noreply@example.com", support: "support@example.com" },
  },
}));

vi.mock("@/lib/builder-data-server", () => ({
  fetchBuilderContent: vi.fn(async () => ({ results: [] })),
}));

vi.mock("@/lib/email-templates", () => ({
  townContactConfirmationEmail: () => "<html></html>",
  townContactNotificationEmail: () => "<html></html>",
}));

vi.mock("@/lib/logger", () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

vi.mock("@/lib/resend", () => ({
  resend: { emails: { send: sendMock } },
}));

vi.mock("@/lib/turnstile", () => ({
  isTurnstileConfigured: () => false,
  verifyTurnstileToken: vi.fn(async () => true),
}));

vi.mock("@/server/utils/contact-rate-limit", () => ({
  getClientIp: vi.fn(async () => "203.0.113.7"),
  checkContactFormRateLimit: vi.fn(async () => ({ allowed: true })),
  validateSubmissionTiming: vi.fn(() => true),
}));

import { submitTownContactForm } from "@/server/actions/town-contact";

const base = {
  firstName: "Jane",
  lastName: "Doe",
  email: "jane@example.com",
  phone: "704-555-0123",
  inquiryType: "general",
};

describe("submitTownContactForm content rules", () => {
  beforeEach(() => sendMock.mockReset());

  it("rejects a digits-only message and sends nothing", async () => {
    const result = await submitTownContactForm({ ...base, message: "5115115958" });
    expect(result.success).toBe(false);
    expect(result).toMatchObject({
      error: "Could you add a little more detail about what you need?",
    });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects link spam with its own message", async () => {
    const result = await submitTownContactForm({
      ...base,
      message: "see http://a.example http://b.example http://c.example now",
    });
    expect(result.success).toBe(false);
    expect(result).toMatchObject({ error: expect.stringContaining("links") });
    expect(sendMock).not.toHaveBeenCalled();
  });
});
