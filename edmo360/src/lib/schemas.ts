import { z } from "zod";
import {
  CHANNEL_KEYS,
  EVENT_TYPES,
} from "./types";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const eventBriefSchema = z.object({
  eventType: z.enum(EVENT_TYPES, {
    errorMap: () => ({ message: "Please select a valid event type" }),
  }),
  academicProgram: z
    .string()
    .trim()
    .min(2, "Academic program is required")
    .max(120, "Academic program must be 120 characters or fewer"),
  eventTitle: z
    .string()
    .trim()
    .min(4, "Event title must be at least 4 characters")
    .max(140, "Event title must be 140 characters or fewer"),
  eventDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Event date must be in YYYY-MM-DD format"),
  eventTime: z
    .string()
    .trim()
    .min(2, "Event time is required")
    .max(40, "Event time is invalid"),
  timezone: z.string().trim().min(2, "Timezone is required").max(60),
  targetAudience: z
    .string()
    .trim()
    .min(4, "Target audience description is required")
    .max(240, "Target audience must be 240 characters or fewer"),
  registrationGoal: z.coerce
    .number()
    .int("Registration goal must be a whole number")
    .min(10, "Registration goal must be at least 10")
    .max(50000, "Registration goal cannot exceed 50,000"),
  paidBudget: z.coerce
    .number()
    .min(0, "Paid budget cannot be negative")
    .max(1000000, "Paid budget cannot exceed $1,000,000"),
});

export const channelRecommendationSchema = z.object({
  channel: z.enum(CHANNEL_KEYS),
  channelName: z.string().trim().min(1),
  isPaid: z.boolean(),
  selected: z.boolean(),
  targetAudience: z.string().trim().min(1).max(300),
  rationale: z.string().trim().min(1).max(500),
  budget: z.coerce.number().min(0).max(1000000),
  costPerRegistration: z.coerce.number().min(0).max(5000),
  estimatedRegistrations: z.coerce.number().min(0).max(500000),
});

export const updateRecommendationsSchema = z.object({
  recommendations: z
    .array(channelRecommendationSchema)
    .length(6, "All 6 campaign channel recommendations must be provided"),
});

export const channelAdContentSchema = z.object({
  headline: z.string().trim().min(1, "Headline is required").max(200),
  description: z.string().trim().min(1, "Description is required").max(500),
  cta: z.string().trim().min(1, "Call to action is required").max(80),
  audienceMessaging: z
    .string()
    .trim()
    .min(1, "Audience messaging is required")
    .max(600),
});

export const landingPageContentSchema = z.object({
  heroHeadline: z.string().trim().min(1, "Hero headline is required").max(220),
  heroSubheadline: z
    .string()
    .trim()
    .min(1, "Hero subheadline is required")
    .max(400),
  eventDetails: z.string().trim().min(1, "Event details are required").max(1000),
  benefits: z
    .array(z.string().trim().min(1).max(240))
    .min(1, "At least one benefit is required")
    .max(8),
  ctaText: z.string().trim().min(1, "CTA text is required").max(80),
});

export const registrationFormFieldSchema = z.object({
  name: z.string().trim().min(1),
  label: z.string().trim().min(1),
  type: z.enum(["text", "email", "tel", "select", "checkbox"]),
  required: z.boolean(),
  placeholder: z.string().optional(),
});

export const registrationFormContentSchema = z.object({
  title: z.string().trim().min(1, "Form title is required").max(160),
  description: z
    .string()
    .trim()
    .min(1, "Form description is required")
    .max(400),
  fields: z.array(registrationFormFieldSchema).min(1),
  emailConsentRequired: z.boolean(),
  emailConsentLabel: z.string().trim().max(400),
  submitText: z.string().trim().min(1, "Submit button text is required").max(80),
});

export const editAssetSchema = z.object({
  content: z.union([
    channelAdContentSchema,
    landingPageContentSchema,
    registrationFormContentSchema,
  ]),
});
