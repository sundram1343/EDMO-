import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  APPROVAL_STATUSES,
  ASSET_TYPES,
  type ApprovalStatus,
  type AssetContent,
  type AssetType,
  type ChannelKey,
  type ValidationCheckResult,
} from "../types";

export interface IAsset extends Document {
  campaignId: mongoose.Types.ObjectId;
  type: AssetType;
  channel: ChannelKey | "landing_page" | "registration_form";
  label: string;
  content: AssetContent;
  generatorProvider: "template" | "groq";
  approvalStatus: ApprovalStatus;
  validationErrors: string[];
  validationChecks: ValidationCheckResult[];
  regenerationCount: number;
  approvedAt?: Date;
  approvedBy?: mongoose.Types.ObjectId;
  updatedAt: Date;
}

const ValidationCheckSchema = new Schema<ValidationCheckResult>(
  {
    ruleId: { type: String, required: true },
    label: { type: String, required: true },
    passed: { type: Boolean, required: true },
    message: { type: String, required: true },
    field: { type: String },
  },
  { _id: false }
);

const AssetSchema = new Schema<IAsset>(
  {
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
      index: true,
    },
    type: { type: String, enum: ASSET_TYPES, required: true },
    channel: { type: String, required: true },
    label: { type: String, required: true },
    content: { type: Schema.Types.Mixed, required: true },
    generatorProvider: {
      type: String,
      enum: ["template", "groq"],
      default: "template",
    },
    approvalStatus: {
      type: String,
      enum: APPROVAL_STATUSES,
      default: "PENDING",
      index: true,
    },
    validationErrors: { type: [String], default: [] },
    validationChecks: { type: [ValidationCheckSchema], default: [] },
    regenerationCount: { type: Number, default: 0 },
    approvedAt: { type: Date },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

AssetSchema.index({ campaignId: 1, type: 1, channel: 1 }, { unique: true });

export const Asset: Model<IAsset> =
  mongoose.models.Asset || mongoose.model<IAsset>("Asset", AssetSchema);
