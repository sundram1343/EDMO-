import mongoose, { Schema, type Document, type Model } from "mongoose";
import { AUDIT_ACTIONS, type AuditAction, type UserRole } from "../types";

export interface IAuditLog extends Document {
  userId: mongoose.Types.ObjectId;
  userName?: string;
  userRole: UserRole;
  action: AuditAction;
  campaignId?: mongoose.Types.ObjectId;
  assetId?: mongoose.Types.ObjectId;
  details: string;
  timestamp: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    userName: { type: String },
    userRole: {
      type: String,
      enum: ["marketing", "admissions_advisor"],
      required: true,
    },
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: true,
      index: true,
    },
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      index: true,
    },
    assetId: {
      type: Schema.Types.ObjectId,
      ref: "Asset",
    },
    details: { type: String, required: true },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog ||
  mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
