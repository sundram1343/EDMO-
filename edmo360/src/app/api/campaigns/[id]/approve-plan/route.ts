import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import {
  calculateBudgetSummary,
  normalizeRecommendations,
} from "@/lib/campaign-math";
import { connectDB } from "@/lib/db";
import { Campaign } from "@/lib/models/Campaign";
import { updateRecommendationsSchema } from "@/lib/schemas";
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
    if (campaign.status === "LIVE") {
      return NextResponse.json(
        { error: "Campaign is already LIVE." },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => ({}));
    if (Array.isArray((body as { recommendations?: unknown }).recommendations)) {
      const parsed = updateRecommendationsSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid recommendations" },
          { status: 400 }
        );
      }
      campaign.recommendations = normalizeRecommendations(
        parsed.data.recommendations,
        campaign.eventBrief.registrationGoal
      );
    } else {
      campaign.recommendations = normalizeRecommendations(
        campaign.recommendations,
        campaign.eventBrief.registrationGoal
      );
    }

    const summary = calculateBudgetSummary(
      campaign.recommendations,
      campaign.eventBrief.paidBudget,
      campaign.eventBrief.registrationGoal
    );

    if (summary.selectedChannels.length === 0) {
      return NextResponse.json(
        { error: "Select at least one campaign channel before approving the plan." },
        { status: 400 }
      );
    }

    if (summary.exceedsBudget) {
      return NextResponse.json(
        {
          error: `Cannot approve plan: selected paid budget ($${summary.totalSelectedPaidBudget.toLocaleString()}) exceeds overall paid budget ($${summary.paidBudgetCap.toLocaleString()}).`,
        },
        { status: 400 }
      );
    }

    campaign.selectedChannels = summary.selectedChannels;
    campaign.totalBudget = summary.totalSelectedPaidBudget;
    campaign.estimatedRegistrations = summary.totalEstimatedRegistrations;
    campaign.planApprovedAt = new Date();
    campaign.planApprovedBy = new mongoose.Types.ObjectId(user.sub);
    if (campaign.status === "DRAFT") {
      campaign.status = "PLAN_APPROVED";
    }

    await campaign.save();

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "PLAN_APPROVED",
      campaignId: String(campaign._id),
      details: `Approved campaign plan with ${summary.selectedChannels.length} channels (${summary.selectedChannels.join(", ")}), $${summary.totalSelectedPaidBudget.toLocaleString()} paid budget, and ${summary.totalEstimatedRegistrations} est. registrations.`,
    });

    return NextResponse.json({
      campaign: serializeCampaign(campaign),
      summary,
    });
  } catch (error) {
    console.error("Approve plan POST error:", error);
    return NextResponse.json(
      { error: "Failed to approve campaign plan." },
      { status: 500 }
    );
  }
}
