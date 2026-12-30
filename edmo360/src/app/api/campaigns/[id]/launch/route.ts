import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { evaluateLaunchReadiness } from "@/lib/launch-rules";
import { Asset } from "@/lib/models/Asset";
import { Campaign } from "@/lib/models/Campaign";
import { serializeCampaign } from "@/lib/serializers";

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

    const assets = await Asset.find({ campaignId: id });

    const readiness = evaluateLaunchReadiness({
      userRole: user.role,
      campaignStatus: campaign.status,
      planApproved: Boolean(campaign.planApprovedAt),
      selectedChannels: campaign.selectedChannels || [],
      assets: assets.map((a) => ({
        id: String(a._id),
        label: a.label,
        type: a.type,
        channel: a.channel,
        content: a.content,
        approvalStatus: a.approvalStatus,
      })),
    });

    if (!readiness.canLaunch) {
      return NextResponse.json(
        {
          error: readiness.blockingReasons[0] || "Campaign is not ready to launch.",
          readiness,
        },
        { status: 400 }
      );
    }

    const now = new Date();
    campaign.status = "LIVE";
    campaign.launchedAt = now;
    campaign.launchedBy = new mongoose.Types.ObjectId(user.sub);
    campaign.launchedChannels = [...campaign.selectedChannels];
    await campaign.save();

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "CAMPAIGN_LAUNCHED",
      campaignId: String(campaign._id),
      details: `Simulated launch completed for "${campaign.eventBrief.eventTitle}" across ${campaign.launchedChannels.length} channel(s): ${campaign.launchedChannels.join(", ")}.`,
    });

    return NextResponse.json({
      campaign: serializeCampaign(campaign),
      launchedAt: now.toISOString(),
      launchedChannels: campaign.launchedChannels,
      readiness,
    });
  } catch (error) {
    console.error("Launch POST error:", error);
    return NextResponse.json(
      { error: "Failed to launch campaign." },
      { status: 500 }
    );
  }
}
