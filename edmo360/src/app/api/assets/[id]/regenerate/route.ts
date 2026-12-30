import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { getTextGenerator } from "@/lib/ai";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { validateAssetCompliance } from "@/lib/compliance";
import { connectDB } from "@/lib/db";
import { Asset } from "@/lib/models/Asset";
import { Campaign } from "@/lib/models/Campaign";
import { serializeAsset } from "@/lib/serializers";
import type { ChannelKey } from "@/lib/types";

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
    if (campaign.status === "LIVE") {
      return NextResponse.json(
        { error: "Cannot regenerate assets on a LIVE campaign." },
        { status: 409 }
      );
    }

    const generator = getTextGenerator();
    const nextVariation = (asset.regenerationCount || 0) + 1;

    let content;
    if (asset.type === "channel_ad") {
      const rec = campaign.recommendations.find((r) => r.channel === asset.channel);
      const audience = rec?.targetAudience || campaign.eventBrief.targetAudience;
      content = await generator.generateChannelAd(
        campaign.eventBrief,
        asset.channel as ChannelKey,
        audience,
        nextVariation
      );
    } else if (asset.type === "landing_page") {
      content = await generator.generateLandingPage(
        campaign.eventBrief,
        nextVariation
      );
    } else {
      content = await generator.generateRegistrationForm(
        campaign.eventBrief,
        nextVariation
      );
    }

    const report = validateAssetCompliance({
      type: asset.type,
      channel: asset.channel,
      content,
    });

    asset.content = content;
    asset.generatorProvider = generator.provider;
    asset.regenerationCount = nextVariation;
    asset.validationErrors = report.errors.map((e) => e.message);
    asset.validationChecks = report.checks;
    asset.approvalStatus = report.valid ? "PENDING" : "NEEDS_REVISION";
    asset.approvedAt = undefined;
    asset.approvedBy = undefined;
    await asset.save();

    if (campaign.status === "READY_TO_LAUNCH") {
      campaign.status = "IN_REVIEW";
      await campaign.save();
    }

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "ASSET_REGENERATED",
      campaignId: String(campaign._id),
      assetId: String(asset._id),
      details: `Regenerated "${asset.label}" using ${generator.provider} generator (draft #${nextVariation + 1}).`,
    });

    return NextResponse.json({
      asset: serializeAsset(asset, campaign.eventBrief.eventTitle),
      validationReport: report,
      provider: generator.provider,
    });
  } catch (error) {
    console.error("Asset regenerate POST error:", error);
    return NextResponse.json(
      { error: "Failed to regenerate asset." },
      { status: 500 }
    );
  }
}
