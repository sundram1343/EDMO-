import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { validateAssetCompliance } from "@/lib/compliance";
import { connectDB } from "@/lib/db";
import { evaluateLaunchReadiness } from "@/lib/launch-rules";
import { Asset } from "@/lib/models/Asset";
import { Campaign } from "@/lib/models/Campaign";
import { serializeAsset, serializeCampaign } from "@/lib/serializers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { user, errorResponse } = await requireAuth(request, ["marketing"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid asset ID." }, { status: 400 });
  }

  try {
    await connectDB();

    const asset = await Asset.findById(id);
    if (!asset) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    const campaign = await Campaign.findById(asset.campaignId);
    if (!campaign) {
      return NextResponse.json(
        { error: "Parent campaign not found." },
        { status: 404 }
      );
    }

    // Independently validate compliance server-side before allowing approval.
    const report = validateAssetCompliance({
      type: asset.type,
      channel: asset.channel,
      content: asset.content,
    });

    asset.validationErrors = report.errors.map((e) => e.message);
    asset.validationChecks = report.checks;

    if (!report.valid) {
      asset.approvalStatus = "NEEDS_REVISION";
      asset.approvedAt = undefined;
      asset.approvedBy = undefined;
      await asset.save();

      await recordAuditLog({
        userId: user.sub,
        userName: user.name,
        userRole: user.role,
        action: "ASSET_APPROVAL_BLOCKED",
        campaignId: String(campaign._id),
        assetId: String(asset._id),
        details: `Approval blocked for "${asset.label}": ${report.errors.map((e) => e.message).join(" | ")}`,
      });

      return NextResponse.json(
        {
          error: `Compliance check failed for "${asset.label}". Resolve ${report.errors.length} issue(s) before approving.`,
          validationReport: report,
          asset: serializeAsset(asset, campaign.eventBrief.eventTitle),
        },
        { status: 422 }
      );
    }

    asset.approvalStatus = "APPROVED";
    asset.approvedAt = new Date();
    asset.approvedBy = new mongoose.Types.ObjectId(user.sub);
    await asset.save();

    // Recompute campaign status based on all assets
    const allAssets = await Asset.find({ campaignId: campaign._id });
    const readiness = evaluateLaunchReadiness({
      userRole: user.role,
      campaignStatus: campaign.status,
      planApproved: Boolean(campaign.planApprovedAt),
      selectedChannels: campaign.selectedChannels || [],
      assets: allAssets.map((a) => ({
        id: String(a._id),
        label: a.label,
        type: a.type,
        channel: a.channel,
        content: a.content,
        approvalStatus: a.approvalStatus,
      })),
    });

    if (campaign.status !== "LIVE") {
      campaign.status = readiness.canLaunch ? "READY_TO_LAUNCH" : "IN_REVIEW";
      await campaign.save();
    }

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "ASSET_APPROVED",
      campaignId: String(campaign._id),
      assetId: String(asset._id),
      details: `Approved "${asset.label}" after passing all server-side compliance checks.`,
    });

    return NextResponse.json({
      asset: serializeAsset(asset, campaign.eventBrief.eventTitle),
      campaign: serializeCampaign(campaign),
      validationReport: report,
      launchReadiness: readiness,
    });
  } catch (error) {
    console.error("Asset approve POST error:", error);
    return NextResponse.json(
      { error: "Failed to approve asset." },
      { status: 500 }
    );
  }
}
