import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { getTextGenerator } from "@/lib/ai";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { CHANNEL_META } from "@/lib/campaign-math";
import { validateAssetCompliance } from "@/lib/compliance";
import { connectDB } from "@/lib/db";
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
    return NextResponse.json({ error: "Invalid campaign ID." }, { status: 400 });
  }

  try {
    await connectDB();

    const campaign = await Campaign.findById(id);
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }
    if (!campaign.planApprovedAt) {
      return NextResponse.json(
        { error: "Approve the campaign plan before generating marketing drafts." },
        { status: 400 }
      );
    }
    if (campaign.status === "LIVE") {
      return NextResponse.json(
        { error: "Cannot regenerate assets on a LIVE campaign." },
        { status: 409 }
      );
    }

    const generator = getTextGenerator();
    const selectedRecs = campaign.recommendations.filter((r) => r.selected);

    if (selectedRecs.length === 0) {
      return NextResponse.json(
        { error: "No campaign channels are selected." },
        { status: 400 }
      );
    }

    const generatedAssets = [];

    // 1. Remove any channel_ad assets for channels no longer selected
    await Asset.deleteMany({
      campaignId: campaign._id,
      type: "channel_ad",
      channel: { $nin: selectedRecs.map((r) => r.channel) },
    });

    // 2. Generate channel ads for each selected channel
    for (const rec of selectedRecs) {
      const existing = await Asset.findOne({
        campaignId: campaign._id,
        type: "channel_ad",
        channel: rec.channel,
      });

      const variation = existing ? (existing.regenerationCount || 0) + 1 : 0;
      const content = await generator.generateChannelAd(
        campaign.eventBrief,
        rec.channel,
        rec.targetAudience,
        variation
      );
      const report = validateAssetCompliance({
        type: "channel_ad",
        channel: rec.channel,
        content,
      });

      const asset = await Asset.findOneAndUpdate(
        {
          campaignId: campaign._id,
          type: "channel_ad",
          channel: rec.channel,
        },
        {
          $set: {
            label: CHANNEL_META[rec.channel].name,
            content,
            generatorProvider: generator.provider,
            approvalStatus: report.valid ? "PENDING" : "NEEDS_REVISION",
            validationErrors: report.errors.map((e) => e.message),
            validationChecks: report.checks,
            regenerationCount: variation,
            approvedAt: undefined,
            approvedBy: undefined,
          },
        },
        { upsert: true, new: true }
      );
      generatedAssets.push(asset);
    }

    // 3. Landing page
    const existingLp = await Asset.findOne({
      campaignId: campaign._id,
      type: "landing_page",
      channel: "landing_page",
    });
    const lpVar = existingLp ? (existingLp.regenerationCount || 0) + 1 : 0;
    const lpContent = await generator.generateLandingPage(
      campaign.eventBrief,
      lpVar
    );
    const lpReport = validateAssetCompliance({
      type: "landing_page",
      channel: "landing_page",
      content: lpContent,
    });
    const lpAsset = await Asset.findOneAndUpdate(
      {
        campaignId: campaign._id,
        type: "landing_page",
        channel: "landing_page",
      },
      {
        $set: {
          label: "Event Landing Page",
          content: lpContent,
          generatorProvider: generator.provider,
          approvalStatus: lpReport.valid ? "PENDING" : "NEEDS_REVISION",
          validationErrors: lpReport.errors.map((e) => e.message),
          validationChecks: lpReport.checks,
          regenerationCount: lpVar,
          approvedAt: undefined,
          approvedBy: undefined,
        },
      },
      { upsert: true, new: true }
    );
    generatedAssets.push(lpAsset);

    // 4. Registration form
    const existingRf = await Asset.findOne({
      campaignId: campaign._id,
      type: "registration_form",
      channel: "registration_form",
    });
    const rfVar = existingRf ? (existingRf.regenerationCount || 0) + 1 : 0;
    const rfContent = await generator.generateRegistrationForm(
      campaign.eventBrief,
      rfVar
    );
    const rfReport = validateAssetCompliance({
      type: "registration_form",
      channel: "registration_form",
      content: rfContent,
    });
    const rfAsset = await Asset.findOneAndUpdate(
      {
        campaignId: campaign._id,
        type: "registration_form",
        channel: "registration_form",
      },
      {
        $set: {
          label: "Event Registration Form",
          content: rfContent,
          generatorProvider: generator.provider,
          approvalStatus: rfReport.valid ? "PENDING" : "NEEDS_REVISION",
          validationErrors: rfReport.errors.map((e) => e.message),
          validationChecks: rfReport.checks,
          regenerationCount: rfVar,
          approvedAt: undefined,
          approvedBy: undefined,
        },
      },
      { upsert: true, new: true }
    );
    generatedAssets.push(rfAsset);

    campaign.status = "DRAFTS_GENERATED";
    await campaign.save();

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "ASSETS_GENERATED",
      campaignId: String(campaign._id),
      details: `Generated ${generatedAssets.length} marketing assets (${selectedRecs.length} channel ads, landing page, registration form) using ${generator.provider} generator.`,
    });

    return NextResponse.json({
      campaign: serializeCampaign(campaign),
      assets: generatedAssets.map((a) =>
        serializeAsset(a, campaign.eventBrief.eventTitle)
      ),
      provider: generator.provider,
    });
  } catch (error) {
    console.error("Generate assets POST error:", error);
    return NextResponse.json(
      { error: "Failed to generate marketing assets." },
      { status: 500 }
    );
  }
}
