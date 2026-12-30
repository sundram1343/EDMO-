import { GroqGenerator } from "./groq-generator";
import { TemplateGenerator } from "./template-generator";
import type { TextGenerator } from "./types";

export function getAIProviderStatus(): {
  configuredProvider: "template" | "groq";
  activeProvider: "template" | "groq";
  groqKeyConfigured: boolean;
} {
  const configured =
    process.env.AI_PROVIDER?.toLowerCase() === "groq" ? "groq" : "template";
  const groqKeyConfigured = Boolean(process.env.GROQ_API_KEY?.trim());
  const activeProvider =
    configured === "groq" && groqKeyConfigured ? "groq" : "template";

  return {
    configuredProvider: configured,
    activeProvider,
    groqKeyConfigured,
  };
}

export function getTextGenerator(): TextGenerator {
  const status = getAIProviderStatus();
  if (status.activeProvider === "groq") {
    return new GroqGenerator(process.env.GROQ_API_KEY!.trim());
  }
  return new TemplateGenerator();
}

export type { TextGenerator } from "./types";
export { TemplateGenerator } from "./template-generator";
export { GroqGenerator } from "./groq-generator";
