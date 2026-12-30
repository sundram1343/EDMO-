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
    return NextResponse.json({ error: "Invalid asset ID." }, { status: 400 });
  }

  try {
    await connectDB();

    const asset = await Asset.findById(id);
    if (!asset) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    const campaign = await Campaign.findById(asset.campaignId);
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
    }
    await asset.save();

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "ASSET_VALIDATED",
      campaignId: String(asset.campaignId),
      assetId: String(asset._id),
      details: `Validated "${asset.label}": ${report.valid ? "All checks passed." : `${report.errors.length} issue(s) found.`}`,
    });

    return NextResponse.json({
      asset: serializeAsset(asset, campaign?.eventBrief?.eventTitle),
      validationReport: report,
    });
  } catch (error) {
    console.error("Asset validate POST error:", error);
    return NextResponse.json(
      { error: "Failed to validate asset." },
      { status: 500 }
    );
  }
}
