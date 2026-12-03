"use server";

import { siteConfig } from "@/config/site-config";
import { contactConfirmationEmail, contactNotificationEmail } from "@/lib/email-templates";
import { getEmailTownSettings } from "@/lib/email-town-settings";
import { logger } from "@/lib/logger";
import { resend } from "@/lib/resend";
import { isTurnstileConfigured, verifyTurnstileToken } from "@/lib/turnstile";
import { addContactToAudience } from "@/server/actions/subscribe";
import { assessSubmissionContent, isHoneypotTripped } from "@/server/services/contact-abuse-guard";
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
import { contactFormSchema } from "@/types/contact";

export async function submitContactForm(formData: FormData) {
  try {
    const ip = await getClientIp();

    // Fail closed (LAC-3546): the soft-fail from LAC-980/LAC-1265 let bots
    // POST the action directly with no token and still reach staff inboxes.
    if (isHoneypotTripped(formData)) {
      logger.warn("Honeypot triggered", { context: "contact-form", ip, action: "dropped" });
      // Fake success so bots don't learn to leave the field empty.
      return { success: true };
    }

    if (isTurnstileConfigured()) {
      const token = formData.get("turnstileToken") as string | null;
      if (!token) {
        logger.warn("Turnstile token missing", { context: "contact-form", ip, action: "rejected" });
        return {
          success: false,
          error:
            'Please check the "Verify you are human" box, then try again. If it hasn\'t appeared yet, give it a moment.',
        };
      }
      if (!(await verifyTurnstileToken(token))) {
        logger.warn("Turnstile verification failed", {
          context: "contact-form",
          ip,
          action: "rejected",
        });
        return {
          success: false,
          error:
            'The security check could not be verified. Please re-check the "Verify you are human" box and try again.',
        };
      }
    }

    const loadedAt = formData.get("_loadedAt") as string | null;
    if (!validateSubmissionTiming(loadedAt)) {
      logger.warn("Contact form rejected: submitted too quickly", { ip });
      return { success: false, error: "Please take a moment before submitting." };
    }

    const data = {
      name: formData.get("name"),
      contactInfo: formData.get("contactInfo"),
      message: formData.get("message"),
      newsletter: formData.get("newsletter") === "true",
    };

    const validatedData = contactFormSchema.parse(data);

    // LAC-6012 content rules. Before the rate limit so a person who fixes their
    // message does not burn an hourly slot. Every rule explains itself.
    const verdict = assessSubmissionContent(validatedData);
    if (verdict.action === "reject") {
      logger.warn("Contact form blocked", { context: "contact-form", ip, reason: verdict.reason });
      return { success: false, error: verdict.message };
    }

    const rateLimit = await checkContactFormRateLimit(ip, "contact-form");
    if (!rateLimit.allowed) {
      return { success: false, error: rateLimit.error };
    }

    if (!resend) {
      console.warn("Resend client not initialized - RESEND_API_KEY not set");
      return { success: false, error: "Email service not configured" };
    }

    const isEmail = validatedData.contactInfo?.includes("@");
    // Test senders (test.com / example.com) are rerouted to an inbox we own
    // and never reach the town's support inbox (LAC-4202).
    const isTest = isTestSender(validatedData.contactInfo);
    if (isTest) {
      logger.info("Contact form test sender detected, rerouting", {
        context: "contact-form",
      });
    }
    const result = await resend.emails.send({
      from: `Contact Form <${siteConfig.email.noreply}>`,
      to: [isTest ? resolveTestRecipient() : siteConfig.email.support],
      subject: `${isTest ? TEST_SUBJECT_PREFIX : ""}New Contact Form Submission`,
      ...(isEmail && validatedData.contactInfo ? { replyTo: validatedData.contactInfo } : {}),
      html: contactNotificationEmail(
        {
          name: validatedData.name,
          contactInfo: validatedData.contactInfo,
          message: validatedData.message,
          newsletter: validatedData.newsletter,
        },
        await getEmailTownSettings()
      ),
    });

    // Skip the confirmation on the test path (LAC-4202): test.com and
    // example.com are real domains and must not receive auto-reply mail.
    if (isEmail && validatedData.contactInfo && !isTest) {
      try {
        await resend.emails.send({
          from: `${siteConfig.name} <${siteConfig.email.noreply}>`,
          to: [validatedData.contactInfo],
          subject: `We received your message — ${siteConfig.name}`,
          html: contactConfirmationEmail(
            {
              name: validatedData.name,
              contactInfo: validatedData.contactInfo,
              message: validatedData.message,
            },
            await getEmailTownSettings()
          ),
        });
      } catch (error) {
        console.error("Error sending contact confirmation email:", error);
      }
    }

    // Likewise, a test sender is never added to the newsletter audience.
    if (validatedData.newsletter && isEmail && validatedData.contactInfo && !isTest) {
      try {
        await addContactToAudience(validatedData.contactInfo);
      } catch (error) {
        console.error("Error subscribing to newsletter:", error);
      }
    }

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error("Error submitting contact form:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to send message",
    };
  }
}
