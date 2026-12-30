import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { validateAssetCompliance } from "@/lib/compliance";
import { connectDB } from "@/lib/db";
import { Asset } from "@/lib/models/Asset";
import { Campaign } from "@/lib/models/Campaign";
import { serializeAsset } from "@/lib/serializers";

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

    const assets = await Asset.find({ campaignId: id }).sort({
      type: 1,
      channel: 1,
    });

    let failedCount = 0;
    const updatedAssets = [];
    for (const asset of assets) {
      const report = validateAssetCompliance({
        type: asset.type,
        channel: asset.channel,
        content: asset.content,
      });
      asset.validationErrors = report.errors.map((e) => e.message);
      asset.validationChecks = report.checks;
      if (!report.valid) {
        failedCount++;
        asset.approvalStatus = "NEEDS_REVISION";
        asset.approvedAt = undefined;
        asset.approvedBy = undefined;
      }
      await asset.save();
      updatedAssets.push(asset);
    }

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "ASSET_VALIDATED",
      campaignId: String(campaign._id),
      details: `Ran server-side compliance validation across ${assets.length} asset(s): ${assets.length - failedCount} passed, ${failedCount} failed.`,
    });

    return NextResponse.json({
      allValid: assets.length > 0 && failedCount === 0,
      passedCount: assets.length - failedCount,
      failedCount,
      assets: updatedAssets.map((a) =>
        serializeAsset(a, campaign.eventBrief.eventTitle)
      ),
    });
  } catch (error) {
    console.error("Campaign validate POST error:", error);
    return NextResponse.json(
      { error: "Failed to validate campaign assets." },
      { status: 500 }
    );
  }
}
