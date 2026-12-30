import type {
  AssetContent,
  AssetType,
  AssetValidationReport,
  ChannelAdContent,
  ChannelKey,
  LandingPageContent,
  RegistrationFormContent,
  ValidationCheckResult,
  ValidationIssue,
} from "./types";

export const GOOGLE_HEADLINE_MAX_LENGTH = 30;
export const GOOGLE_DESCRIPTION_MAX_LENGTH = 90;

const GUARANTEED_ADMISSION_PATTERNS: RegExp[] = [
  /\bguaranteed?\s+(?:you\s+)?(?:a\s+)?(?:spot|seat|admission|admissions|acceptance|admittance|entry|enrollment)\b/i,
  /\b100%\s+(?:admission|acceptance|admittance|chance\s+of\s+admission)\b/i,
  /\bcertain\s+(?:admission|acceptance)\b/i,
  /\bautomatic(?:ally)?\s+(?:admitted|accepted|admission)\b/i,
  /\badmission\s+is\s+guaranteed\b/i,
  /\bacceptance\s+is\s+guaranteed\b/i,
  /\bwe\s+guarantee\s+(?:your\s+)?(?:admission|acceptance|entry)\b/i,
  /\bassured\s+(?:admission|acceptance)\b/i,
];

const GUARANTEED_OUTCOME_PATTERNS: RegExp[] = [
  /\bguaranteed?\s+(?:a\s+)?(?:job|jobs|employment|career|placement|salary|raise|promotion|scholarship|scholarships|financial\s+aid|grant|funding|roi|return|income)\b/i,
  /\b100%\s+(?:job\s+placement|employment|scholarship|placement)\b/i,
  /\b(?:job|employment|scholarship|placement|salary)\s+(?:is\s+)?guaranteed\b/i,
  /\bwe\s+guarantee\s+(?:you\s+)?(?:a\s+)?(?:job|career|placement|scholarship|funding|higher\s+salary)\b/i,
  /\bassured\s+(?:job|placement|scholarship|employment)\b/i,
  /\bpromise(?:s|d)?\s+(?:a\s+)?(?:job|employment|scholarship|admission|acceptance)\b/i,
];

function collectTextFields(
  type: AssetType,
  content: AssetContent
): Array<{ field: string; text: string }> {
  if (type === "channel_ad") {
    const ad = content as ChannelAdContent;
    return [
      { field: "headline", text: ad.headline ?? "" },
      { field: "description", text: ad.description ?? "" },
      { field: "cta", text: ad.cta ?? "" },
      { field: "audienceMessaging", text: ad.audienceMessaging ?? "" },
    ];
  }
  if (type === "landing_page") {
    const lp = content as LandingPageContent;
    return [
      { field: "heroHeadline", text: lp.heroHeadline ?? "" },
      { field: "heroSubheadline", text: lp.heroSubheadline ?? "" },
      { field: "eventDetails", text: lp.eventDetails ?? "" },
      { field: "benefits", text: (lp.benefits ?? []).join(" ") },
      { field: "ctaText", text: lp.ctaText ?? "" },
    ];
  }
  const form = content as RegistrationFormContent;
  return [
    { field: "title", text: form.title ?? "" },
    { field: "description", text: form.description ?? "" },
    { field: "emailConsentLabel", text: form.emailConsentLabel ?? "" },
    { field: "submitText", text: form.submitText ?? "" },
  ];
}

export function validateAssetCompliance(params: {
  type: AssetType;
  channel: ChannelKey | "landing_page" | "registration_form";
  content: AssetContent;
}): AssetValidationReport {
  const { type, channel, content } = params;
  const errors: ValidationIssue[] = [];
  const checks: ValidationCheckResult[] = [];
  const textFields = collectTextFields(type, content);

  // Rule 1 & 2: Google Search Ads character limits
  if (type === "channel_ad" && channel === "google_search") {
    const ad = content as ChannelAdContent;
    const headlineLen = (ad.headline ?? "").trim().length;
    const descLen = (ad.description ?? "").trim().length;

    const headlinePassed = headlineLen > 0 && headlineLen <= GOOGLE_HEADLINE_MAX_LENGTH;
    checks.push({
      ruleId: "GOOGLE_HEADLINE_LIMIT",
      label: `Google Search headline ≤ ${GOOGLE_HEADLINE_MAX_LENGTH} characters`,
      passed: headlinePassed,
      field: "headline",
      message: headlinePassed
        ? `Headline length is ${headlineLen}/${GOOGLE_HEADLINE_MAX_LENGTH} characters.`
        : headlineLen === 0
        ? "Headline cannot be empty."
        : `Headline is ${headlineLen} characters (exceeds the ${GOOGLE_HEADLINE_MAX_LENGTH}-character limit by ${headlineLen - GOOGLE_HEADLINE_MAX_LENGTH}).`,
    });
    if (!headlinePassed) {
      errors.push({
        ruleId: "GOOGLE_HEADLINE_LIMIT",
        label: "Google Search headline character limit",
        message:
          headlineLen === 0
            ? "Google Search headline is required."
            : `Google Search headline exceeds ${GOOGLE_HEADLINE_MAX_LENGTH} characters (${headlineLen}/${GOOGLE_HEADLINE_MAX_LENGTH}).`,
        severity: "error",
        field: "headline",
      });
    }

    const descPassed = descLen > 0 && descLen <= GOOGLE_DESCRIPTION_MAX_LENGTH;
    checks.push({
      ruleId: "GOOGLE_DESCRIPTION_LIMIT",
      label: `Google Search description ≤ ${GOOGLE_DESCRIPTION_MAX_LENGTH} characters`,
      passed: descPassed,
      field: "description",
      message: descPassed
        ? `Description length is ${descLen}/${GOOGLE_DESCRIPTION_MAX_LENGTH} characters.`
        : descLen === 0
        ? "Description cannot be empty."
        : `Description is ${descLen} characters (exceeds the ${GOOGLE_DESCRIPTION_MAX_LENGTH}-character limit by ${descLen - GOOGLE_DESCRIPTION_MAX_LENGTH}).`,
    });
    if (!descPassed) {
      errors.push({
        ruleId: "GOOGLE_DESCRIPTION_LIMIT",
        label: "Google Search description character limit",
        message:
          descLen === 0
            ? "Google Search description is required."
            : `Google Search description exceeds ${GOOGLE_DESCRIPTION_MAX_LENGTH} characters (${descLen}/${GOOGLE_DESCRIPTION_MAX_LENGTH}).`,
        severity: "error",
        field: "description",
      });
    }
  }

  // Rule 3: No guaranteed admission promises
  let admissionMatch: { field: string; phrase: string } | null = null;
  for (const item of textFields) {
    for (const pattern of GUARANTEED_ADMISSION_PATTERNS) {
      const m = item.text.match(pattern);
      if (m) {
        admissionMatch = { field: item.field, phrase: m[0] };
        break;
      }
    }
    if (admissionMatch) break;
  }

  checks.push({
    ruleId: "NO_GUARANTEED_ADMISSION",
    label: "No guaranteed admission claims",
    passed: !admissionMatch,
    field: admissionMatch?.field,
    message: admissionMatch
      ? `Blocked phrase "${admissionMatch.phrase}" found in ${admissionMatch.field}. Admissions cannot be guaranteed.`
      : "No guaranteed admission claims detected.",
  });
  if (admissionMatch) {
    errors.push({
      ruleId: "NO_GUARANTEED_ADMISSION",
      label: "Guaranteed admission claim detected",
      message: `Copy cannot promise guaranteed admission (found "${admissionMatch.phrase}" in ${admissionMatch.field}).`,
      severity: "error",
      field: admissionMatch.field,
    });
  }

  // Rule 4: No guaranteed jobs, scholarships, or unsupported outcomes
  let outcomeMatch: { field: string; phrase: string } | null = null;
  for (const item of textFields) {
    for (const pattern of GUARANTEED_OUTCOME_PATTERNS) {
      const m = item.text.match(pattern);
      if (m) {
        outcomeMatch = { field: item.field, phrase: m[0] };
        break;
      }
    }
    if (outcomeMatch) break;
  }

  checks.push({
    ruleId: "NO_GUARANTEED_OUTCOMES",
    label: "No guaranteed jobs, scholarships, or unsupported outcome claims",
    passed: !outcomeMatch,
    field: outcomeMatch?.field,
    message: outcomeMatch
      ? `Blocked phrase "${outcomeMatch.phrase}" found in ${outcomeMatch.field}. Remove unsupported outcome guarantees.`
      : "No guaranteed job, scholarship, or unsupported outcome claims detected.",
  });
  if (outcomeMatch) {
    errors.push({
      ruleId: "NO_GUARANTEED_OUTCOMES",
      label: "Guaranteed outcome claim detected",
      message: `Copy cannot promise guaranteed jobs, scholarships, or unsupported outcomes (found "${outcomeMatch.phrase}" in ${outcomeMatch.field}).`,
      severity: "error",
      field: outcomeMatch.field,
    });
  }

  // Rule 5: Registration form must include explicit email consent checkbox
  if (type === "registration_form") {
    const form = content as RegistrationFormContent;
    const hasConsentField = (form.fields ?? []).some(
      (f) => f.type === "checkbox" && /email|consent|communication|opt/i.test(`${f.name} ${f.label}`) && f.required
    );
    const hasExplicitLabel =
      typeof form.emailConsentLabel === "string" &&
      form.emailConsentLabel.trim().length >= 12 &&
      /email|updates|messages|communications/i.test(form.emailConsentLabel);
    const consentPassed =
      Boolean(form.emailConsentRequired) && hasConsentField && hasExplicitLabel;

    checks.push({
      ruleId: "EXPLICIT_EMAIL_CONSENT",
      label: "Explicit mandatory email consent checkbox",
      passed: consentPassed,
      field: "emailConsentRequired",
      message: consentPassed
        ? "Mandatory email consent checkbox and disclosure text are configured."
        : "Registration form must include a required email consent checkbox with explicit email communication disclosure text.",
    });
    if (!consentPassed) {
      errors.push({
        ruleId: "EXPLICIT_EMAIL_CONSENT",
        label: "Missing explicit email consent",
        message:
          "Registration form must include explicit, mandatory email consent before approval.",
        severity: "error",
        field: "emailConsentRequired",
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    checks,
  };
}
