import { describe, expect, it } from "vitest";
import { evaluateRoleAuthorization } from "@/lib/auth";
import {
  evaluateLaunchReadiness,
  type LaunchReadinessAsset,
} from "@/lib/launch-rules";
import type { ChannelKey } from "@/lib/types";

const selectedChannels: ChannelKey[] = ["google_search", "email_marketing"];

function makeValidAssets(
  approvalStatus: "PENDING" | "APPROVED" = "APPROVED"
): LaunchReadinessAsset[] {
  return [
    {
      id: "asset-google",
      label: "Google Search Ads",
      type: "channel_ad",
      channel: "google_search",
      approvalStatus,
      content: {
        headline: "Data Science Info Event",
        description:
          "Join Connected University for our live info session. Meet faculty and ask questions.",
        cta: "Register Now",
        audienceMessaging: "STEM applicants.",
      },
    },
    {
      id: "asset-email",
      label: "Email Marketing",
      type: "channel_ad",
      channel: "email_marketing",
      approvalStatus,
      content: {
        headline: "You're Invited to Our Webinar",
        description: "Explore our program curriculum and speak with advisors.",
        cta: "RSVP Today",
        audienceMessaging: "Opted-in prospects.",
      },
    },
    {
      id: "asset-lp",
      label: "Event Landing Page",
      type: "landing_page",
      channel: "landing_page",
      approvalStatus,
      content: {
        heroHeadline: "Spring 2027 Info Session",
        heroSubheadline: "Connect with Connected University faculty.",
        eventDetails: "Webinar on March 10, 2027.",
        benefits: ["Live faculty Q&A", "Application guidance"],
        ctaText: "Register Free",
      },
    },
    {
      id: "asset-rf",
      label: "Event Registration Form",
      type: "registration_form",
      channel: "registration_form",
      approvalStatus,
      content: {
        title: "Register for the Webinar",
        description: "Complete your registration below.",
        fields: [
          { name: "fullName", label: "Full Name", type: "text", required: true },
          { name: "email", label: "Email", type: "email", required: true },
          {
            name: "emailConsent",
            label: "Email Communication Consent",
            type: "checkbox",
            required: true,
          },
        ],
        emailConsentRequired: true,
        emailConsentLabel:
          "I agree to receive email communications from Connected University regarding this event.",
        submitText: "Submit",
      },
    },
  ];
}

describe("Launch gating and role-based access control", () => {
  it("6. blocks launch/approval when an asset fails compliance even if marked approved", () => {
    const assets = makeValidAssets("APPROVED");
    assets[0] = {
      ...assets[0],
      content: {
        headline: "Guaranteed Admission Webinar Headline Exceeding 30",
        description: "You get a guaranteed job and scholarship after attending.",
        cta: "Apply",
        audienceMessaging: "Everyone.",
      },
    };

    const result = evaluateLaunchReadiness({
      userRole: "marketing",
      campaignStatus: "IN_REVIEW",
      planApproved: true,
      selectedChannels,
      assets,
    });

    expect(result.canLaunch).toBe(false);
    expect(
      result.checks.find((c) => c.id === "COMPLIANCE_PASSED")?.passed
    ).toBe(false);
  });

  it("7. blocks campaign launch when any required asset is still pending approval", () => {
    const assets = makeValidAssets("APPROVED");
    assets[1].approvalStatus = "PENDING";

    const result = evaluateLaunchReadiness({
      userRole: "marketing",
      campaignStatus: "IN_REVIEW",
      planApproved: true,
      selectedChannels,
      assets,
    });

    expect(result.canLaunch).toBe(false);
    expect(
      result.checks.find((c) => c.id === "ASSETS_APPROVED")?.passed
    ).toBe(false);
  });

  it("8. denies Admissions Advisor access with HTTP 403 and blocks launch", () => {
    const authResult = evaluateRoleAuthorization(
      {
        sub: "user-2",
        email: "advisor@example.edu",
        name: "Devon Brooks",
        role: "admissions_advisor",
      },
      ["marketing"]
    );
    expect(authResult.ok).toBe(false);
    if (!authResult.ok) {
      expect(authResult.status).toBe(403);
    }

    const unauthResult = evaluateRoleAuthorization(null, ["marketing"]);
    expect(unauthResult.ok).toBe(false);
    if (!unauthResult.ok) {
      expect(unauthResult.status).toBe(401);
    }

    const launchResult = evaluateLaunchReadiness({
      userRole: "admissions_advisor",
      campaignStatus: "READY_TO_LAUNCH",
      planApproved: true,
      selectedChannels,
      assets: makeValidAssets("APPROVED"),
    });
    expect(launchResult.canLaunch).toBe(false);
    expect(launchResult.checks.find((c) => c.id === "ROLE_CHECK")?.passed).toBe(
      false
    );
  });

  it("9. allows campaign launch when plan is approved, all assets are approved & compliant, and user is Marketing", () => {
    const result = evaluateLaunchReadiness({
      userRole: "marketing",
      campaignStatus: "READY_TO_LAUNCH",
      planApproved: true,
      selectedChannels,
      assets: makeValidAssets("APPROVED"),
    });

    expect(result.canLaunch).toBe(true);
    expect(result.blockingReasons).toHaveLength(0);
  });
});
