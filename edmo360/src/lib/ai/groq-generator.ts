
import { TemplateGenerator } from "./template-generator";
import type {
  ChannelAdContent,
  ChannelKey,
  EventBrief,
  LandingPageContent,
  RegistrationFormContent,
} from "../types";
import type { TextGenerator } from "./types";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "llama-3.1-8b-instant";

async function callGroqJson<T>(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL,
      temperature: 0.5,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq API request failed with status ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) {
    throw new Error("Groq API returned empty content");
  }
  return JSON.parse(raw) as T;
}

export class GroqGenerator implements TextGenerator {
  readonly provider = "groq" as const;
  private readonly apiKey: string;
  private readonly fallback = new TemplateGenerator();

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateChannelAd(
    brief: EventBrief,
    channel: ChannelKey,
    targetAudience: string,
    variation = 0
  ): Promise<ChannelAdContent> {
    if (!this.apiKey) {
      return this.fallback.generateChannelAd(brief, channel, targetAudience, variation);
    }

    const googleRule =
      channel === "google_search"
        ? "CRITICAL: headline MUST be 30 characters or fewer. description MUST be 90 characters or fewer."
        : "";

    const systemPrompt =
      "You are an admissions marketing copywriter for Connected University. " +
      "Never promise guaranteed admission, guaranteed jobs, guaranteed scholarships, or unsupported outcomes. " +
      "Return ONLY valid JSON with keys: headline, description, cta, audienceMessaging.";

    const userPrompt = `Generate a ${channel.replace("_", " ")} ad for:
Event Title: ${brief.eventTitle}
Event Type: ${brief.eventType}
Program: ${brief.academicProgram}
Date: ${brief.eventDate} at ${brief.eventTime} ${brief.timezone}
Target Audience: ${targetAudience}
Variation seed: ${variation}
${googleRule}`;

    try {
      const result = await callGroqJson<Partial<ChannelAdContent>>(
        this.apiKey,
        systemPrompt,
        userPrompt
      );
      if (
        result.headline &&
        result.description &&
        result.cta &&
        result.audienceMessaging
      ) {
        return {
          headline: String(result.headline).trim(),
          description: String(result.description).trim(),
          cta: String(result.cta).trim(),
          audienceMessaging: String(result.audienceMessaging).trim(),
        };
      }
      return this.fallback.generateChannelAd(brief, channel, targetAudience, variation);
    } catch {
      return this.fallback.generateChannelAd(brief, channel, targetAudience, variation);
    }
  }

  async generateLandingPage(
    brief: EventBrief,
    variation = 0
  ): Promise<LandingPageContent> {
    if (!this.apiKey) {
      return this.fallback.generateLandingPage(brief, variation);
    }
    const systemPrompt =
      "You are an admissions marketing copywriter for Connected University. " +
      "Never promise guaranteed admission, jobs, scholarships, or unsupported outcomes. " +
      "Return ONLY valid JSON with keys: heroHeadline, heroSubheadline, eventDetails, benefits (array of 4 strings), ctaText.";

    const userPrompt = `Generate an event landing page for:
Event Title: ${brief.eventTitle}
Event Type: ${brief.eventType}
Program: ${brief.academicProgram}
Date: ${brief.eventDate} at ${brief.eventTime} ${brief.timezone}
Target Audience: ${brief.targetAudience}
Variation seed: ${variation}`;

    try {
      const result = await callGroqJson<Partial<LandingPageContent>>(
        this.apiKey,
        systemPrompt,
        userPrompt
      );
      if (
        result.heroHeadline &&
        result.heroSubheadline &&
        result.eventDetails &&
        Array.isArray(result.benefits) &&
        result.benefits.length > 0 &&
        result.ctaText
      ) {
        return {
          heroHeadline: String(result.heroHeadline).trim(),
          heroSubheadline: String(result.heroSubheadline).trim(),
          eventDetails: String(result.eventDetails).trim(),
          benefits: result.benefits.map((b) => String(b).trim()).filter(Boolean),
          ctaText: String(result.ctaText).trim(),
        };
      }
      return this.fallback.generateLandingPage(brief, variation);
    } catch {
      return this.fallback.generateLandingPage(brief, variation);
    }
  }

  async generateRegistrationForm(
    brief: EventBrief,
    variation = 0
  ): Promise<RegistrationFormContent> {
    // Registration form always preserves required compliance fields & explicit consent structure
    return this.fallback.generateRegistrationForm(brief, variation);
  }
}
