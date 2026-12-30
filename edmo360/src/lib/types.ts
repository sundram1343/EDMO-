export type UserRole = "marketing" | "admissions_advisor";

export const EVENT_TYPES = [
  "Webinar",
  "Open House",
  "Virtual Info Session",
  "Campus Tour",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const CHANNEL_KEYS = [
  "meta_ads",
  "linkedin_ads",
  "google_search",
  "retargeting",
  "organic_social",
  "email_marketing",
] as const;
export type ChannelKey = (typeof CHANNEL_KEYS)[number];

export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "PLAN_APPROVED",
  "DRAFTS_GENERATED",
  "IN_REVIEW",
  "READY_TO_LAUNCH",
  "LIVE",
] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const ASSET_TYPES = [
  "channel_ad",
  "landing_page",
  "registration_form",
] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export const APPROVAL_STATUSES = [
  "PENDING",
  "APPROVED",
  "NEEDS_REVISION",
] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const AUDIT_ACTIONS = [
  "CAMPAIGN_CREATED",
  "RECOMMENDATIONS_UPDATED",
  "PLAN_APPROVED",
  "ASSETS_GENERATED",
  "ASSET_EDITED",
  "ASSET_REGENERATED",
  "ASSET_VALIDATED",
  "ASSET_APPROVED",
  "ASSET_APPROVAL_BLOCKED",
  "CAMPAIGN_LAUNCHED",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface EventBrief {
  eventType: EventType;
  academicProgram: string;
  eventTitle: string;
  eventDate: string; // YYYY-MM-DD
  eventTime: string; // HH:mm or formatted time
  timezone: string;
  targetAudience: string;
  registrationGoal: number;
  paidBudget: number;
}

export interface ChannelRecommendation {
  channel: ChannelKey;
  channelName: string;
  isPaid: boolean;
  selected: boolean;
  targetAudience: string;
  rationale: string;
  budget: number;
  costPerRegistration: number;
  estimatedRegistrations: number;
}

export interface ChannelAdContent {
  headline: string;
  description: string;
  cta: string;
  audienceMessaging: string;
}

export interface LandingPageContent {
  heroHeadline: string;
  heroSubheadline: string;
  eventDetails: string;
  benefits: string[];
  ctaText: string;
}

export interface RegistrationFormField {
  name: string;
  label: string;
  type: "text" | "email" | "tel" | "select" | "checkbox";
  required: boolean;
  placeholder?: string;
}

export interface RegistrationFormContent {
  title: string;
  description: string;
  fields: RegistrationFormField[];
  emailConsentRequired: boolean;
  emailConsentLabel: string;
  submitText: string;
}

export type AssetContent =
  | ChannelAdContent
  | LandingPageContent
  | RegistrationFormContent;

export interface ValidationIssue {
  ruleId: string;
  label: string;
  message: string;
  severity: "error";
  field?: string;
}

export interface ValidationCheckResult {
  ruleId: string;
  label: string;
  passed: boolean;
  message: string;
  field?: string;
}

export interface AssetValidationReport {
  valid: boolean;
  errors: ValidationIssue[];
  checks: ValidationCheckResult[];
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface CampaignDTO {
  id: string;
  eventBrief: EventBrief;
  recommendations: ChannelRecommendation[];
  selectedChannels: ChannelKey[];
  totalBudget: number;
  remainingBudget: number;
  estimatedRegistrations: number;
  status: CampaignStatus;
  planApprovedAt?: string;
  planApprovedBy?: string;
  launchedAt?: string;
  launchedBy?: string;
  launchedChannels?: ChannelKey[];
  createdBy: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetDTO {
  id: string;
  campaignId: string;
  campaignTitle?: string;
  type: AssetType;
  channel: ChannelKey | "landing_page" | "registration_form";
  label: string;
  content: AssetContent;
  generatorProvider: "template" | "groq";
  approvalStatus: ApprovalStatus;
  validationErrors: string[];
  validationChecks: ValidationCheckResult[];
  approvedAt?: string;
  approvedBy?: string;
  updatedAt: string;
}

export interface AuditLogDTO {
  id: string;
  userId: string;
  userName?: string;
  userRole: UserRole;
  action: AuditAction;
  campaignId?: string;
  campaignTitle?: string;
  assetId?: string;
  details: string;
  timestamp: string;
}
