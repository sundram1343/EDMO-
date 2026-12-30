import mongoose from "mongoose";
import { AuditLog } from "./models/AuditLog";
import type { AuditAction, UserRole } from "./types";

export interface RecordAuditParams {
  userId: string;
  userName?: string;
  userRole: UserRole;
  action: AuditAction;
  campaignId?: string;
  assetId?: string;
  details: string;
}

export async function recordAuditLog(params: RecordAuditParams): Promise<void> {
  try {
    await AuditLog.create({
      userId: new mongoose.Types.ObjectId(params.userId),
      userName: params.userName,
      userRole: params.userRole,
      action: params.action,
      campaignId: params.campaignId
        ? new mongoose.Types.ObjectId(params.campaignId)
        : undefined,
      assetId: params.assetId
        ? new mongoose.Types.ObjectId(params.assetId)
        : undefined,
      details: params.details,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Failed to record audit log:", error);
  }
}
