import { NextResponse } from "next/server";
import { getAIProviderStatus } from "@/lib/ai";
import { requireAuth } from "@/lib/auth";
import { DEMO_ACCOUNTS } from "@/lib/seed";

export async function GET(request: Request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const ai = getAIProviderStatus();

  return NextResponse.json({
    user: {
      id: user.sub,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    aiProvider: ai,
    demoAccounts: DEMO_ACCOUNTS.map((a) => ({
      name: a.name,
      email: a.email,
      role: a.role,
      title: a.title,
    })),
    complianceRules: [
      "Google Search headline max length: 30 characters",
      "Google Search description max length: 90 characters",
      "Blocks guaranteed admission promises",
      "Blocks guaranteed job, scholarship, or unsupported outcome promises",
      "Requires explicit mandatory email consent checkbox on registration forms",
    ],
  });
}
