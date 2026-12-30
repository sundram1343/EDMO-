import type {
  ChannelAdContent,
  ChannelKey,
  EventBrief,
  LandingPageContent,
  RegistrationFormContent,
} from "../types";

export interface GeneratedAssetsBundle {
  provider: "template" | "groq";
  channelAds: Record<string, ChannelAdContent>;
  landingPage: LandingPageContent;
  registrationForm: RegistrationFormContent;
}

export interface TextGenerator {
  readonly provider: "template" | "groq";
  generateChannelAd(
    brief: EventBrief,
    channel: ChannelKey,
    targetAudience: string,
    variation?: number
  ): Promise<ChannelAdContent>;
  generateLandingPage(
    brief: EventBrief,
    variation?: number
  ): Promise<LandingPageContent>;
  generateRegistrationForm(
    brief: EventBrief,
    variation?: number
  ): Promise<RegistrationFormContent>;
}
