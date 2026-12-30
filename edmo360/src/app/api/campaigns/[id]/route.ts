import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import {
  calculateBudgetSummary,
  generateDefaultRecommendations,
} from "@/lib/campaign-math";
import { connectDB } from "@/lib/db";
import { evaluateLaunchReadiness } from "@/lib/launch-rules";
import { Asset } from "@/lib/models/Asset";
import { AuditLog } from "@/lib/models/AuditLog";
import { Campaign } from "@/lib/models/Campaign";
import { eventBriefSchema } from "@/lib/schemas";
import {
  serializeAsset,
  serializeAuditLog,
  serializeCampaign,
} from "@/lib/serializers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid campaign ID." }, { status: 400 });
  }

  try {
    await connectDB();

    const campaign = await Campaign.findById(id).lean();
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }

    const [assets, logs] = await Promise.all([
      Asset.find({ campaignId: id }).sort({ type: 1, channel: 1 }).lean(),
      user.role === "marketing"
        ? AuditLog.find({ campaignId: id }).sort({ timestamp: -1 }).limit(30).lean()
        : Promise.resolve([]),
    ]);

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

    return NextResponse.json({
      campaign: serializeCampaign(campaign as never),
      assets: assets.map((a) =>
        serializeAsset(a as never, campaign.eventBrief?.eventTitle)
      ),
      auditLogs: logs.map((l) =>
        serializeAuditLog(l as never, campaign.eventBrief?.eventTitle)
      ),
      launchReadiness: readiness,
    });
  } catch (error) {
    console.error("Campaign GET error:", error);
    return NextResponse.json(
      { error: "Failed to load campaign." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { user, errorResponse } = await requireAuth(request, ["marketing"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid campaign ID." }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = eventBriefSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid event brief data",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    await connectDB();

    const campaign = await Campaign.findById(id);
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }
    if (campaign.status === "LIVE") {
      return NextResponse.json(
        { error: "Cannot edit a campaign that is already LIVE." },
        { status: 409 }
      );
    }

    const budgetChanged = campaign.eventBrief.paidBudget !== parsed.data.paidBudget;
    campaign.eventBrief = parsed.data;

    if (budgetChanged || campaign.recommendations.length === 0) {
      campaign.recommendations = generateDefaultRecommendations(parsed.data);
      const summary = calculateBudgetSummary(
        campaign.recommendations,
        parsed.data.paidBudget,
        parsed.data.registrationGoal
      );
      campaign.selectedChannels = summary.selectedChannels;
      campaign.totalBudget = summary.totalSelectedPaidBudget;
      campaign.estimatedRegistrations = summary.totalEstimatedRegistrations;
    }

    await campaign.save();

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "RECOMMENDATIONS_UPDATED",
      campaignId: String(campaign._id),
      details: `Updated event brief for "${parsed.data.eventTitle}".`,
    });

    return NextResponse.json({ campaign: serializeCampaign(campaign) });
  } catch (error) {
    console.error("Campaign PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update campaign." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const { errorResponse } = await requireAuth(request, ["marketing"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid campaign ID." }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await Campaign.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }
    await Asset.deleteMany({ campaignId: id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Campaign DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete campaign." },
      { status: 500 }
    );
  }
}
