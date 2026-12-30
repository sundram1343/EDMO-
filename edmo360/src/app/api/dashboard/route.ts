import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Asset } from "@/lib/models/Asset";
import { AuditLog } from "@/lib/models/AuditLog";
import { Campaign } from "@/lib/models/Campaign";
import {
  serializeAsset,
  serializeAuditLog,
  serializeCampaign,
} from "@/lib/serializers";

export async function GET(request: Request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();

    const [campaigns, pendingAssets, allAssetsCount, recentLogs] =
      await Promise.all([
        Campaign.find().sort({ updatedAt: -1 }).lean(),
        Asset.find({
          approvalStatus: { $in: ["PENDING", "NEEDS_REVISION"] },
        })
          .sort({ updatedAt: -1 })
          .limit(8)
          .lean(),
        Asset.countDocuments(),
        user.role === "marketing"
          ? AuditLog.find().sort({ timestamp: -1 }).limit(8).lean()
          : Promise.resolve([]),
      ]);

    const titleMap = new Map<string, string>();
    for (const c of campaigns) {
      titleMap.set(String(c._id), c.eventBrief?.eventTitle || "Untitled Campaign");
    }

    const stats = {
      totalCampaigns: campaigns.length,
      liveCampaigns: campaigns.filter((c) => c.status === "LIVE").length,
      inProgressCampaigns: campaigns.filter((c) => c.status !== "LIVE").length,
      pendingApprovals: await Asset.countDocuments({
        approvalStatus: { $in: ["PENDING", "NEEDS_REVISION"] },
      }),
      totalAssets: allAssetsCount,
      totalEstimatedRegistrations: campaigns.reduce(
        (sum, c) => sum + (c.estimatedRegistrations || 0),
        0
      ),
      totalAllocatedPaidBudget: campaigns.reduce(
        (sum, c) => sum + (c.totalBudget || 0),
        0
      ),
    };

    return NextResponse.json({
      stats,
      recentCampaigns: campaigns
        .slice(0, 5)
        .map((c) => serializeCampaign(c as never)),
      pendingAssets: pendingAssets.map((a) =>
        serializeAsset(a as never, titleMap.get(String(a.campaignId)))
      ),
      recentActivity: recentLogs.map((l) =>
        serializeAuditLog(
          l as never,
          l.campaignId ? titleMap.get(String(l.campaignId)) : undefined
        )
      ),
    });
  } catch (error) {
    console.error("Dashboard GET error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard data." },
      { status: 500 }
    );
  }
}
