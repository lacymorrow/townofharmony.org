"use server";

import { z } from "zod";
import { siteConfig } from "@/config/site-config";
import { contactInquiryTypes } from "@/data/town/contact-inquiry-types";
import type { TownContactInquiryType } from "@/data/town/types";
import { env } from "@/env";
import {
  CONTACT_ATTACHMENT_MAX_BYTES,
  CONTACT_ATTACHMENT_MIME_TYPES,
} from "@/lib/contact-attachment";
import { fetchBuilderContent } from "@/lib/builder-data-server";
import { townContactConfirmationEmail, townContactNotificationEmail } from "@/lib/email-templates";
import { getEmailTownSettings } from "@/lib/email-town-settings";
import { logger } from "@/lib/logger";
import { resend } from "@/lib/resend";
import { assessSubmissionContent } from "@/server/services/contact-abuse-guard";
import { isTurnstileConfigured, verifyTurnstileToken } from "@/lib/turnstile";
import {
  checkContactFormRateLimit,
  getClientIp,
  validateSubmissionTiming,
} from "@/server/utils/contact-rate-limit";
import {
  isTestSender,
  resolveTestRecipient,
  TEST_SUBJECT_PREFIX,
} from "@/server/utils/contact-test-sentinel";
import { DEFAULT_TOWN_CONTACT_TO, resolveRecipients } from "@/server/utils/town-contact-recipients";

/**
 * Inquiry types live in the Builder.io `town-contact-inquiry-type` data model
 * so town staff can manage them via the CMS. The local list in
 * `data/town/contact-inquiry-types.ts` is the fallback when Builder is
 * unreachable or returns no entries.
 */
async function loadInquiryTypes(): Promise<TownContactInquiryType[]> {
  try {
    // Sort matches the form's fetch (ascending — see town-contact-form.tsx) so
    // server-side validation sees the same active list the client rendered.
    // Order doesn't affect validation, but keeping options aligned avoids
    // surprises if we ever need to pick "the first one" as a default.
    const { results } = await fetchBuilderContent<TownContactInquiryType>(
      "town-contact-inquiry-type",
      { sort: { priority: 1 } }
    );
    const active = (results ?? []).filter((t) => t?.value && t?.label && t?.isActive !== false);
    if (active.length > 0) return active;
  } catch (err) {
    logger.warn("Failed to load inquiry types from Builder, using fallback", {
      error: err instanceof Error ? err.message : String(err),
    });
  }
  return contactInquiryTypes.filter((t) => t.isActive !== false);
}

const attachmentSchema = z
  .object({
    filename: z.string(),
    content: z.string(),
    contentType: z.enum(CONTACT_ATTACHMENT_MIME_TYPES),
  })
  .refine((data) => data.content.length * 0.75 <= CONTACT_ATTACHMENT_MAX_BYTES, {
    message: "File must be 3 MB or smaller.",
  });

const countDigits = (value: string) => (value.match(/\d/g) ?? []).length;

// Last name, email, and phone are all required per the client's 9/17 request
// (LAC-3977, Janet/Copper Gate Media), superseding both the 8/19
// optional-last-name ask and the earlier "email OR phone" rule.
const townContactSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z
    .string({ required_error: "Last name is required" })
    .trim()
    .min(1, "Last name is required"),
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  phone: z
    .string({ required_error: "Phone number is required" })
    .trim()
    .min(1, "Phone number is required")
    .refine((value) => countDigits(value) >= 7, {
      message: "Please enter a valid phone number",
    }),
  inquiryType: z.string().min(1, "Please select an inquiry type"),
  message: z.string().min(10, "Message must be at least 10 characters"),
  attachment: attachmentSchema.optional(),
  turnstileToken: z.string().optional(),
  website: z.string().optional(),
  // No recipient fields: where this mail goes is a server decision, never a
  // payload one (LAC-3944 / LAC-4610). See resolveRecipients.
});

export type TownContactFormData = z.infer<typeof townContactSchema>;

// _loadedAt is an anti-bot timing field kept outside the validated schema
export async function submitTownContactForm(
  formData: TownContactFormData & { _loadedAt?: string }
) {
  const { _loadedAt, ...rest } = formData;
  const parsed = townContactSchema.safeParse(rest);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message ?? "Invalid form data" };
  }

  const {
    firstName,
    lastName,
    email,
    phone,
    inquiryType,
    message,
    attachment,
    turnstileToken,
    website,
  } = parsed.data;

  const ip = await getClientIp();

  // Fail closed (LAC-3546): the soft-fail from LAC-980/LAC-1265 let bots
  // POST the action directly with no token and still reach staff inboxes.
  if (website) {
    logger.warn("Honeypot triggered", {
      context: "town-contact-form",
      ip,
      action: "dropped",
    });
    // Fake success so bots don't learn to leave the field empty.
    return { success: true };
  }

  if (isTurnstileConfigured()) {
    if (!turnstileToken) {
      logger.warn("Turnstile token missing", {
        context: "town-contact-form",
        ip,
        action: "rejected",
      });
      return {
        success: false,
        error:
          'Please check the "Verify you are human" box above the Send button, then try again. If it hasn\'t appeared yet, give it a moment — or call Town Hall.',
      };
    }
    if (!(await verifyTurnstileToken(turnstileToken))) {
      logger.warn("Turnstile verification failed", {
        context: "town-contact-form",
        ip,
        action: "rejected",
      });
      return {
        success: false,
        error:
          'The security check could not be verified. Please re-check the "Verify you are human" box and try again, or call Town Hall.',
      };
    }
  }

  if (!validateSubmissionTiming(_loadedAt)) {
    logger.warn("Town contact form rejected: submitted too quickly", { ip });
    return { success: false, error: "Please take a moment before submitting." };
  }

  // Bot checks come first so spam never costs a Builder.io fetch.
  const inquiryTypes = await loadInquiryTypes();
  // The form renders the static fallback list until its own Builder fetch
  // resolves, so a visitor can legitimately send a fallback-only value such as
  // `general` (LAC-8826). Both lists ship from this repo and neither is user
  // input, so accept either — Builder wins the label when a value is in both.
  // Rejecting our own shipped options turned a slow CMS fetch into a dead form.
  // Anything in neither list is still refused.
  const matched =
    inquiryTypes.find((t) => t.value === inquiryType) ??
    contactInquiryTypes.find((t) => t.isActive !== false && t.value === inquiryType);
  if (!matched) {
    return { success: false, error: "Please select an inquiry type" };
  }
  const inquiryLabel = matched.label;

  // LAC-6012 content rules. Before the rate limit so a person who fixes their
  // message does not burn an hourly slot. Every rule explains itself.
  const verdict = assessSubmissionContent({ name: `${firstName} ${lastName}`, message });
  if (verdict.action === "reject") {
    logger.warn("Town contact form blocked", {
      context: "town-contact-form",
      ip,
      reason: verdict.reason,
    });
    return { success: false, error: verdict.message };
  }

  const rateLimit = await checkContactFormRateLimit(ip, "town-contact-form");
  if (!rateLimit.allowed) {
    return { success: false, error: rateLimit.error };
  }

  if (!resend) {
    console.warn("Resend client not initialized - RESEND_API_KEY not set");
    return {
      success: false,
      error: "Email service is not configured. Please call Town Hall directly.",
    };
  }

  const isTest = isTestSender(email);
  const toRecipients = isTest
    ? [resolveTestRecipient()]
    : resolveRecipients(env.TOWN_CONTACT_TO_EMAIL, DEFAULT_TOWN_CONTACT_TO, "recipientEmail");
  // BCC is suppressed on the test path so staff cc'd inboxes never see a test.
  // Off the test path there is no BCC default either: since LAC-6294 every
  // configured recipient is a visible TO, so this is [] unless
  // TOWN_CONTACT_BCC_EMAIL names someone.
  const bccRecipients = isTest
    ? []
    : resolveRecipients(env.TOWN_CONTACT_BCC_EMAIL, null, "bccEmail");

  if (isTest) {
    logger.info("Town contact test sender detected, rerouting", {
      context: "town-contact-form",
      to: toRecipients,
    });
  }

  try {
    const { error: sendError } = await resend.emails.send({
      from: `${siteConfig.name} Contact Form <${siteConfig.email.noreply}>`,
      to: toRecipients,
      bcc: bccRecipients,
      subject: `${isTest ? TEST_SUBJECT_PREFIX : ""}Contact Form: ${inquiryLabel} — ${[
        firstName,
        lastName,
      ]
        .filter(Boolean)
        .join(" ")
        .replace(/[\r\n]/g, " ")}`,
      ...(email ? { replyTo: email } : {}),
      html: townContactNotificationEmail(
        {
          firstName,
          lastName,
          email,
          phone,
          inquiryType: inquiryLabel,
          message,
        },
        await getEmailTownSettings()
      ),
      ...(attachment
        ? {
            attachments: [
              {
                filename: attachment.filename,
                content: attachment.content,
                contentType: attachment.contentType,
              },
            ],
          }
        : {}),
    });
    // The Resend SDK resolves with { data, error } and does NOT throw on an API
    // rejection (rate limit, bad sender, suppression). Without this check the
    // visitor sees success while no mail is sent (LAC-8326).
    if (sendError) throw sendError;
  } catch (error) {
    console.error("Error sending town contact form email:", error);
    return {
      success: false,
      error: "Failed to send your message. Please try again or call Town Hall.",
    };
  }

  // Skip the confirmation on the test path (LAC-4202): test.com and
  // example.com are real domains and must not receive auto-reply mail.
  if (email && !isTest) {
    try {
      await resend.emails.send({
        from: `${siteConfig.name} <${siteConfig.email.noreply}>`,
        to: [email],
        subject: `Your inquiry has been received — ${siteConfig.name}`,
        html: townContactConfirmationEmail(
          {
            firstName,
            lastName,
            email,
            phone,
            inquiryType: inquiryLabel,
            message,
          },
          await getEmailTownSettings()
        ),
      });
    } catch (error) {
      console.error("Error sending town contact confirmation email:", error);
    }
  }

  return { success: true };
}
