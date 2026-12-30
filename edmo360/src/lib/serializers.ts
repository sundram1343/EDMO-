import { calculateBudgetSummary } from "./campaign-math";
import type { IAsset } from "./models/Asset";
import type { IAuditLog } from "./models/AuditLog";
import type { ICampaign } from "./models/Campaign";
import type { IUser } from "./models/User";
import type {
  AssetDTO,
  AuditLogDTO,
  CampaignDTO,
  UserDTO,
} from "./types";

export function serializeUser(user: IUser): UserDTO {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeCampaign(
  campaign: ICampaign,
  createdByName?: string
): CampaignDTO {
  const summary = calculateBudgetSummary(
    campaign.recommendations || [],
    campaign.eventBrief?.paidBudget ?? 0,
    campaign.eventBrief?.registrationGoal ?? 100
  );

  return {
    id: String(campaign._id),
    eventBrief: campaign.eventBrief,
    recommendations: campaign.recommendations || [],
    selectedChannels: campaign.selectedChannels || summary.selectedChannels,
    totalBudget: summary.totalSelectedPaidBudget,
    remainingBudget: summary.remainingPaidBudget,
    estimatedRegistrations: summary.totalEstimatedRegistrations,
    status: campaign.status,
    planApprovedAt: campaign.planApprovedAt
      ? new Date(campaign.planApprovedAt).toISOString()
      : undefined,
    planApprovedBy: campaign.planApprovedBy
      ? String(campaign.planApprovedBy)
      : undefined,
    launchedAt: campaign.launchedAt
      ? new Date(campaign.launchedAt).toISOString()
      : undefined,
    launchedBy: campaign.launchedBy ? String(campaign.launchedBy) : undefined,
    launchedChannels: campaign.launchedChannels,
    createdBy: String(campaign.createdBy),
    createdByName,
    createdAt: new Date(campaign.createdAt).toISOString(),
    updatedAt: new Date(campaign.updatedAt).toISOString(),
  };
}

export function serializeAsset(asset: IAsset, campaignTitle?: string): AssetDTO {
  return {
    id: String(asset._id),
    campaignId: String(asset.campaignId),
    campaignTitle,
    type: asset.type,
    channel: asset.channel,
    label: asset.label,
    content: asset.content,
    generatorProvider: asset.generatorProvider || "template",
    approvalStatus: asset.approvalStatus,
    validationErrors: asset.validationErrors || [],
    validationChecks: asset.validationChecks || [],
    approvedAt: asset.approvedAt
      ? new Date(asset.approvedAt).toISOString()
      : undefined,
    approvedBy: asset.approvedBy ? String(asset.approvedBy) : undefined,
    updatedAt: new Date(asset.updatedAt).toISOString(),
  };
}

export function serializeAuditLog(
  log: IAuditLog,
  campaignTitle?: string
): AuditLogDTO {
  return {
    id: String(log._id),
    userId: String(log.userId),
    userName: log.userName,
    userRole: log.userRole,
    action: log.action,
    campaignId: log.campaignId ? String(log.campaignId) : undefined,
    campaignTitle,
    assetId: log.assetId ? String(log.assetId) : undefined,
    details: log.details,
    timestamp: new Date(log.timestamp).toISOString(),
  };
}
