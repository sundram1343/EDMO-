import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Asset } from "@/lib/models/Asset";
import { Campaign } from "@/lib/models/Campaign";
import { serializeAsset } from "@/lib/serializers";

export async function GET(request: Request) {
  const { errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim();
    const campaignId = searchParams.get("campaignId")?.trim();

    const query: Record<string, unknown> = {};
    if (status && status !== "ALL") {
      query.approvalStatus = status;
    }
    if (campaignId) {
      query.campaignId = campaignId;
    }

    const [assets, campaigns] = await Promise.all([
      Asset.find(query).sort({ updatedAt: -1 }).lean(),
      Campaign.find({}, { "eventBrief.eventTitle": 1 }).lean(),
    ]);

    const titleMap = new Map<string, string>();
    for (const c of campaigns) {
      titleMap.set(String(c._id), c.eventBrief?.eventTitle || "Campaign");
    }

    return NextResponse.json({
      assets: assets.map((a) =>
        serializeAsset(a as never, titleMap.get(String(a.campaignId)))
      ),
    });
  } catch (error) {
    console.error("Assets GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch assets." },
      { status: 500 }
    );
  }
}
