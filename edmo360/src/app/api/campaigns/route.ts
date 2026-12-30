import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth } from "@/lib/auth";
import {
  calculateBudgetSummary,
  generateDefaultRecommendations,
} from "@/lib/campaign-math";
import { connectDB } from "@/lib/db";
import { Campaign } from "@/lib/models/Campaign";
import { User } from "@/lib/models/User";
import { eventBriefSchema } from "@/lib/schemas";
import { serializeCampaign } from "@/lib/serializers";

export async function GET(request: Request) {
  const { errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim();
    const search = searchParams.get("search")?.trim();

    const query: Record<string, unknown> = {};
    if (status && status !== "ALL") {
      query.status = status;
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { "eventBrief.eventTitle": { $regex: escaped, $options: "i" } },
        { "eventBrief.academicProgram": { $regex: escaped, $options: "i" } },
        { "eventBrief.eventType": { $regex: escaped, $options: "i" } },
      ];
    }

    const [campaigns, users] = await Promise.all([
      Campaign.find(query).sort({ updatedAt: -1 }).lean(),
      User.find({}, { name: 1 }).lean(),
    ]);

    const userMap = new Map<string, string>();
    for (const u of users) {
      userMap.set(String(u._id), u.name);
    }

    return NextResponse.json({
      campaigns: campaigns.map((c) =>
        serializeCampaign(c as never, userMap.get(String(c.createdBy)))
      ),
    });
  } catch (error) {
    console.error("Campaigns GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch campaigns." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth(request, ["marketing"]);
  if (errorResponse) return errorResponse;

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

    const recommendations = generateDefaultRecommendations(parsed.data);
    const summary = calculateBudgetSummary(
      recommendations,
      parsed.data.paidBudget,
      parsed.data.registrationGoal
    );

    const campaign = await Campaign.create({
      eventBrief: parsed.data,
      recommendations,
      selectedChannels: summary.selectedChannels,
      totalBudget: summary.totalSelectedPaidBudget,
      estimatedRegistrations: summary.totalEstimatedRegistrations,
      status: "DRAFT",
      createdBy: new mongoose.Types.ObjectId(user.sub),
    });

    await recordAuditLog({
      userId: user.sub,
      userName: user.name,
      userRole: user.role,
      action: "CAMPAIGN_CREATED",
      campaignId: String(campaign._id),
      details: `Created campaign "${parsed.data.eventTitle}" (${parsed.data.eventType}) for ${parsed.data.academicProgram} with $${parsed.data.paidBudget.toLocaleString()} paid budget.`,
    });

    return NextResponse.json(
      { campaign: serializeCampaign(campaign, user.name) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Campaign POST error:", error);
    return NextResponse.json(
      { error: "Failed to create campaign." },
      { status: 500 }
    );
  }
}
