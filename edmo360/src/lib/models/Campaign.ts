import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  CAMPAIGN_STATUSES,
  CHANNEL_KEYS,
  EVENT_TYPES,
  type CampaignStatus,
  type ChannelKey,
  type ChannelRecommendation,
  type EventBrief,
} from "../types";

export interface ICampaign extends Document {
  eventBrief: EventBrief;
  recommendations: ChannelRecommendation[];
  selectedChannels: ChannelKey[];
  totalBudget: number;
  estimatedRegistrations: number;
  status: CampaignStatus;
  planApprovedAt?: Date;
  planApprovedBy?: mongoose.Types.ObjectId;
  launchedAt?: Date;
  launchedBy?: mongoose.Types.ObjectId;
  launchedChannels?: ChannelKey[];
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const EventBriefSchema = new Schema<EventBrief>(
  {
    eventType: { type: String, enum: EVENT_TYPES, required: true },
    academicProgram: { type: String, required: true, trim: true },
    eventTitle: { type: String, required: true, trim: true },
    eventDate: { type: String, required: true },
    eventTime: { type: String, required: true },
    timezone: { type: String, required: true },
    targetAudience: { type: String, required: true, trim: true },
    registrationGoal: { type: Number, required: true, min: 1 },
    paidBudget: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const RecommendationSchema = new Schema<ChannelRecommendation>(
  {
    channel: { type: String, enum: CHANNEL_KEYS, required: true },
    channelName: { type: String, required: true },
    isPaid: { type: Boolean, required: true },
    selected: { type: Boolean, required: true, default: true },
    targetAudience: { type: String, required: true },
    rationale: { type: String, required: true },
    budget: { type: Number, required: true, min: 0 },
    costPerRegistration: { type: Number, required: true, min: 0 },
    estimatedRegistrations: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const CampaignSchema = new Schema<ICampaign>(
  {
    eventBrief: { type: EventBriefSchema, required: true },
    recommendations: { type: [RecommendationSchema], default: [] },
    selectedChannels: {
      type: [{ type: String, enum: CHANNEL_KEYS }],
      default: [],
    },
    totalBudget: { type: Number, required: true, default: 0, min: 0 },
    estimatedRegistrations: { type: Number, required: true, default: 0, min: 0 },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: "DRAFT",
      index: true,
    },
    planApprovedAt: { type: Date },
    planApprovedBy: { type: Schema.Types.ObjectId, ref: "User" },
    launchedAt: { type: Date },
    launchedBy: { type: Schema.Types.ObjectId, ref: "User" },
    launchedChannels: {
      type: [{ type: String, enum: CHANNEL_KEYS }],
      default: undefined,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Campaign: Model<ICampaign> =
  mongoose.models.Campaign ||
  mongoose.model<ICampaign>("Campaign", CampaignSchema);
