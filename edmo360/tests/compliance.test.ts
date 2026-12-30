import { describe, expect, it } from "vitest";
import { validateAssetCompliance } from "@/lib/compliance";
import { TemplateGenerator } from "@/lib/ai/template-generator";
import type { EventBrief, RegistrationFormContent } from "@/lib/types";

const baseForm: RegistrationFormContent = {
  title: "Register for Connected University Info Session",
  description: "Save your seat to meet faculty and admissions advisors.",
  fields: [
    { name: "fullName", label: "Full Name", type: "text", required: true },
    { name: "email", label: "Email Address", type: "email", required: true },
    { name: "phone", label: "Phone Number", type: "tel", required: false },
    {
      name: "academicInterest",
      label: "Academic Interest",
      type: "select",
      required: true,
    },
    {
      name: "emailConsent",
      label: "Email Communication Consent",
      type: "checkbox",
      required: true,
    },
  ],
  emailConsentRequired: true,
  emailConsentLabel:
    "I agree to receive email communications from Connected University about this event.",
  submitText: "Complete Registration",
};

describe("Compliance validation rules", () => {
  it("1. blocks Google Search headline exceeding 30 characters", () => {
    const report = validateAssetCompliance({
      type: "channel_ad",
      channel: "google_search",
      content: {
        headline: "Join Connected University Data Science Webinar Now", // > 30 chars
        description: "Attend our live faculty Q&A session and learn about admissions.",
        cta: "Register Now",
        audienceMessaging: "Tailored for prospective students.",
      },
    });

    expect(report.valid).toBe(false);
    expect(report.errors.some((e) => e.ruleId === "GOOGLE_HEADLINE_LIMIT")).toBe(
      true
    );
  });

  it("1b. allows Google Search headline at exactly 30 characters", () => {
    const report = validateAssetCompliance({
      type: "channel_ad",
      channel: "google_search",
      content: {
        headline: "123456789012345678901234567890", // exactly 30 chars
        description: "Meet faculty and explore Connected University programs.",
        cta: "Register",
        audienceMessaging: "Prospective graduate applicants.",
      },
    });

    expect(report.valid).toBe(true);
    expect(report.errors).toHaveLength(0);
  });

  it("2. blocks Google Search description exceeding 90 characters", () => {
    const report = validateAssetCompliance({
      type: "channel_ad",
      channel: "google_search",
      content: {
        headline: "Data Science Info Event",
        description:
          "Join Connected University for an extended live virtual webinar exploring our full curriculum and admissions timeline today.", // > 90 chars
        cta: "Register Now",
        audienceMessaging: "Prospective STEM professionals.",
      },
    });

    expect(report.valid).toBe(false);
    expect(
      report.errors.some((e) => e.ruleId === "GOOGLE_DESCRIPTION_LIMIT")
    ).toBe(true);
  });

  it("3. detects and blocks guaranteed admission promises", () => {
    const report = validateAssetCompliance({
      type: "channel_ad",
      channel: "meta_ads",
      content: {
        headline: "Apply Today for Guaranteed Admission",
        description: "Attend our open house to secure your academic future.",
        cta: "Register Free",
        audienceMessaging: "High school seniors and parents.",
      },
    });

    expect(report.valid).toBe(false);
    expect(report.errors.some((e) => e.ruleId === "NO_GUARANTEED_ADMISSION")).toBe(
      true
    );
  });

  it("4. detects and blocks guaranteed job, scholarship, or unsupported outcome promises", () => {
    const jobReport = validateAssetCompliance({
      type: "channel_ad",
      channel: "linkedin_ads",
      content: {
        headline: "Advance Your Career Today",
        description: "Our graduates receive a guaranteed job within 30 days.",
        cta: "Reserve Seat",
        audienceMessaging: "Working professionals.",
      },
    });
    expect(jobReport.valid).toBe(false);
    expect(
      jobReport.errors.some((e) => e.ruleId === "NO_GUARANTEED_OUTCOMES")
    ).toBe(true);

    const scholarshipReport = validateAssetCompliance({
      type: "landing_page",
      channel: "landing_page",
      content: {
        heroHeadline: "Spring Open House",
        heroSubheadline: "Register today for a guaranteed scholarship.",
        eventDetails: "Live virtual info session.",
        benefits: ["Meet faculty advisors"],
        ctaText: "RSVP Now",
      },
    });
    expect(scholarshipReport.valid).toBe(false);
    expect(
      scholarshipReport.errors.some((e) => e.ruleId === "NO_GUARANTEED_OUTCOMES")
    ).toBe(true);
  });

  it("5. blocks registration form missing explicit email consent", () => {
    const invalidForm: RegistrationFormContent = {
      ...baseForm,
      emailConsentRequired: false,
      fields: baseForm.fields.map((f) =>
        f.name === "emailConsent" ? { ...f, required: false } : f
      ),
    };

    const report = validateAssetCompliance({
      type: "registration_form",
      channel: "registration_form",
      content: invalidForm,
    });

    expect(report.valid).toBe(false);
    expect(report.errors.some((e) => e.ruleId === "EXPLICIT_EMAIL_CONSENT")).toBe(
      true
    );
  });

  it("5b. accepts registration form with mandatory explicit email consent", () => {
    const report = validateAssetCompliance({
      type: "registration_form",
      channel: "registration_form",
      content: baseForm,
    });

    expect(report.valid).toBe(true);
  });

  it("TemplateGenerator produces compliant drafts across all channels including Google Search", async () => {
    const generator = new TemplateGenerator();
    const brief: EventBrief = {
      eventType: "Webinar",
      academicProgram: "M.S. in Artificial Intelligence and Machine Learning",
      eventTitle: "Connected University AI Admissions Webinar",
      eventDate: "2027-04-15",
      eventTime: "18:00",
      timezone: "EST",
      targetAudience: "STEM professionals and senior undergraduates",
      registrationGoal: 200,
      paidBudget: 5000,
    };

    const googleAd = await generator.generateChannelAd(
      brief,
      "google_search",
      brief.targetAudience
    );
    const googleReport = validateAssetCompliance({
      type: "channel_ad",
      channel: "google_search",
      content: googleAd,
    });
    expect(googleReport.valid).toBe(true);
    expect(googleAd.headline.length).toBeLessThanOrEqual(30);
    expect(googleAd.description.length).toBeLessThanOrEqual(90);

    const form = await generator.generateRegistrationForm(brief);
    const formReport = validateAssetCompliance({
      type: "registration_form",
      channel: "registration_form",
      content: form,
    });
    expect(formReport.valid).toBe(true);
  });
});
