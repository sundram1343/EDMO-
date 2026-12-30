import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { AuditLog } from "@/lib/models/AuditLog";
import { Campaign } from "@/lib/models/Campaign";
import { serializeAuditLog } from "@/lib/serializers";
import { AUDIT_ACTIONS } from "@/lib/types";

export async function GET(request: Request) {
  const { errorResponse } = await requireAuth(request, ["marketing"]);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const action = searchParams.get("action")?.trim() || "";
    const role = searchParams.get("role")?.trim() || "";
    const campaignId = searchParams.get("campaignId")?.trim() || "";

    const query: Record<string, unknown> = {};
    if (action && AUDIT_ACTIONS.includes(action as never)) {
      query.action = action;
    }
    if (role === "marketing" || role === "admissions_advisor") {
      query.userRole = role;
    }
    if (campaignId) {
      query.campaignId = campaignId;
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { details: { $regex: escaped, $options: "i" } },
        { userName: { $regex: escaped, $options: "i" } },
        { action: { $regex: escaped, $options: "i" } },
      ];
    }

    const [logs, campaigns] = await Promise.all([
      AuditLog.find(query).sort({ timestamp: -1 }).limit(200).lean(),
      Campaign.find({}, { "eventBrief.eventTitle": 1 }).lean(),
    ]);

    const titleMap = new Map<string, string>();
    for (const c of campaigns) {
      titleMap.set(String(c._id), c.eventBrief?.eventTitle || "Campaign");
    }

    return NextResponse.json({
      logs: logs.map((l) =>
        serializeAuditLog(
          l as never,
          l.campaignId ? titleMap.get(String(l.campaignId)) : undefined
        )
      ),
    });
  } catch (error) {
    console.error("Audit logs GET error:", error);
    return NextResponse.json(
      { error: "Failed to load audit logs." },
      { status: 500 }
    );
  }
}
