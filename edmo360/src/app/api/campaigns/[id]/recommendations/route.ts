import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import {
  calculateBudgetSummary,
  generateDefaultRecommendations,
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
        { error: "Cannot modify recommendations on a LIVE campaign." },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const hasCustomRecs = Array.isArray((body as { recommendations?: unknown }).recommendations);

    let updatedRecs = hasCustomRecs
      ? []
      : generateDefaultRecommendations(campaign.eventBrief);

    if (hasCustomRecs) {
      const parsed = updateRecommendationsSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid recommendation data" },
          { status: 400 }
        );
      }
      updatedRecs = normalizeRecommendations(
        parsed.data.recommendations,
        campaign.eventBrief.registrationGoal
      );
    }

    const summary = calculateBudgetSummary(
      updatedRecs,
      campaign.eventBrief.paidBudget,
      campaign.eventBrief.registrationGoal
    );

    if (summary.exceedsBudget) {
      return NextResponse.json(
        {
          error: `Selected paid budget ($${summary.totalSelectedPaidBudget.toLocaleString()}) exceeds overall paid budget ($${summary.paidBudgetCap.toLocaleString()}).`,
          summary,
        },
        { status: 400 }
      );
    }

    campaign.recommendations = updatedRecs;
    campaign.selectedChannels = summary.selectedChannels;
    campaign.totalBudget = summary.totalSelectedPaidBudget;
    campaign.estimatedRegistrations = summary.totalEstimatedRegistrations;
    await campaign.save();

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "RECOMMENDATIONS_UPDATED",
      campaignId: String(campaign._id),
      details: `${hasCustomRecs ? "Updated" : "Generated"} channel recommendations: ${summary.selectedChannels.length} selected, $${summary.totalSelectedPaidBudget.toLocaleString()} paid spend, ${summary.totalEstimatedRegistrations} est. registrations.`,
    });

    return NextResponse.json({
      campaign: serializeCampaign(campaign),
      summary,
    });
  } catch (error) {
    console.error("Recommendations POST error:", error);
    return NextResponse.json(
      { error: "Failed to save recommendations." },
      { status: 500 }
    );
  }
}
