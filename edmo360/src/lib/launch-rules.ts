import { validateAssetCompliance } from "./compliance";
import type {
  ApprovalStatus,
  AssetContent,
  AssetType,
  CampaignStatus,
  ChannelKey,
  UserRole,
} from "./types";

export interface LaunchReadinessAsset {
  id: string;
  label: string;
  type: AssetType;
  channel: ChannelKey | "landing_page" | "registration_form";
  content: AssetContent;
  approvalStatus: ApprovalStatus;
}

export interface LaunchReadinessCheck {
  id: string;
  label: string;
  passed: boolean;
  message: string;
}

export interface LaunchReadinessResult {
  canLaunch: boolean;
  checks: LaunchReadinessCheck[];
  blockingReasons: string[];
}

export function canRoleManageCampaigns(role: UserRole): boolean {
  return role === "marketing";
}

export function evaluateLaunchReadiness(params: {
  userRole: UserRole;
  campaignStatus: CampaignStatus;
  planApproved: boolean;
  selectedChannels: ChannelKey[];
  assets: LaunchReadinessAsset[];
}): LaunchReadinessResult {
  const { userRole, campaignStatus, planApproved, selectedChannels, assets } =
    params;
  const checks: LaunchReadinessCheck[] = [];
  const blockingReasons: string[] = [];

  const roleOk = canRoleManageCampaigns(userRole);
  checks.push({
    id: "ROLE_CHECK",
    label: "Marketing role authorization",
    passed: roleOk,
    message: roleOk
      ? "Authenticated user holds the Marketing role."
      : "Only users with the Marketing role can launch campaigns.",
  });
  if (!roleOk) blockingReasons.push("Admissions Advisor cannot launch campaigns.");

  const notAlreadyLive = campaignStatus !== "LIVE";
  checks.push({
    id: "NOT_LIVE",
    label: "Campaign not already launched",
    passed: notAlreadyLive,
    message: notAlreadyLive
      ? "Campaign is ready for simulated launch."
      : "This campaign is already LIVE.",
  });
  if (!notAlreadyLive) blockingReasons.push("Campaign is already LIVE.");

  checks.push({
    id: "PLAN_APPROVED",
    label: "Campaign plan approved",
    passed: planApproved,
    message: planApproved
      ? `Plan approved with ${selectedChannels.length} active channel(s).`
      : "Approve the campaign plan in Step 2 before launching.",
  });
  if (!planApproved) blockingReasons.push("Campaign plan is not approved yet.");

  const hasSelectedChannels = selectedChannels.length > 0;
  checks.push({
    id: "CHANNELS_SELECTED",
    label: "At least one campaign channel selected",
    passed: hasSelectedChannels,
    message: hasSelectedChannels
      ? `${selectedChannels.length} channel(s) configured for launch.`
      : "Select at least one campaign channel before launching.",
  });
  if (!hasSelectedChannels) blockingReasons.push("No channels selected.");

  // Ensure every required asset exists: 1 per selected channel + landing page + registration form
  const missingAssets: string[] = [];
  for (const ch of selectedChannels) {
    if (!assets.some((a) => a.type === "channel_ad" && a.channel === ch)) {
      missingAssets.push(ch);
    }
  }
  if (!assets.some((a) => a.type === "landing_page")) {
    missingAssets.push("landing_page");
  }
  if (!assets.some((a) => a.type === "registration_form")) {
    missingAssets.push("registration_form");
  }

  const allAssetsPresent = missingAssets.length === 0;
  checks.push({
    id: "ASSETS_PRESENT",
    label: "All required marketing assets generated",
    passed: allAssetsPresent,
    message: allAssetsPresent
      ? `${assets.length} required asset(s) generated (channel ads, landing page, registration form).`
      : `Missing required asset(s): ${missingAssets.join(", ")}.`,
  });
  if (!allAssetsPresent) {
    blockingReasons.push(`Missing required assets: ${missingAssets.join(", ")}.`);
  }

  // Every required asset must be APPROVED
  const unapprovedAssets = assets.filter((a) => a.approvalStatus !== "APPROVED");
  const allApproved = assets.length > 0 && unapprovedAssets.length === 0;
  checks.push({
    id: "ASSETS_APPROVED",
    label: "Every required asset approved",
    passed: allApproved,
    message: allApproved
      ? `All ${assets.length} marketing asset(s) are approved.`
      : `${unapprovedAssets.length} asset(s) are still pending or need revision.`,
  });
  if (!allApproved) {
    blockingReasons.push(
      assets.length === 0
        ? "No assets have been generated or approved."
        : `Pending or unapproved assets: ${unapprovedAssets.map((a) => a.label).join(", ")}.`
    );
  }

  // Independently re-verify compliance on every asset
  const invalidAssets = assets
    .map((asset) => ({
      asset,
      report: validateAssetCompliance({
        type: asset.type,
        channel: asset.channel,
        content: asset.content,
      }),
    }))
    .filter((entry) => !entry.report.valid);

  const allCompliant = assets.length > 0 && invalidAssets.length === 0;
  checks.push({
    id: "COMPLIANCE_PASSED",
    label: "Server-side compliance checks pass",
    passed: allCompliant,
    message: allCompliant
      ? "All assets pass character limit, claim, and email consent checks."
      : `${invalidAssets.length} asset(s) fail compliance validation.`,
  });
  if (!allCompliant) {
    blockingReasons.push(
      assets.length === 0
        ? "Compliance cannot pass without generated assets."
        : `Compliance failures in: ${invalidAssets.map((i) => i.asset.label).join(", ")}.`
    );
  }

  return {
    canLaunch: checks.every((c) => c.passed),
    checks,
    blockingReasons,
  };
}
