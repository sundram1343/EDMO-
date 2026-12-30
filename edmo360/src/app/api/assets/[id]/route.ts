import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { validateAssetCompliance } from "@/lib/compliance";
import { connectDB } from "@/lib/db";
import { Asset } from "@/lib/models/Asset";
import { Campaign } from "@/lib/models/Campaign";
import {
  channelAdContentSchema,
  landingPageContentSchema,
  registrationFormContentSchema,
} from "@/lib/schemas";
import { serializeAsset } from "@/lib/serializers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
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
        { error: "Cannot edit assets on a LIVE campaign." },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => null);
    const contentPayload = (body as { content?: unknown })?.content ?? body;

    const schema =
      asset.type === "channel_ad"
        ? channelAdContentSchema
        : asset.type === "landing_page"
        ? landingPageContentSchema
        : registrationFormContentSchema;

    const parsed = schema.safeParse(contentPayload);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid asset content",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    // Never trust user-submitted approval statuses. Server always resets & re-validates.
    const report = validateAssetCompliance({
      type: asset.type,
      channel: asset.channel,
      content: parsed.data,
    });

    asset.content = parsed.data;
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
      action: "ASSET_EDITED",
      campaignId: String(campaign._id),
      assetId: String(asset._id),
      details: `Edited "${asset.label}" (${report.valid ? "compliance passed; reset to PENDING for review" : `${report.errors.length} compliance error(s)`}).`,
    });

    return NextResponse.json({
      asset: serializeAsset(asset, campaign.eventBrief.eventTitle),
      validationReport: report,
    });
  } catch (error) {
    console.error("Asset PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update asset." },
      { status: 500 }
    );
  }
}
