"use client";

import * as React from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { CampaignPlanner } from "@/components/planner/campaign-planner";
import { AccessDeniedCard } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/badge";

export default function PlannerPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (user?.role !== "marketing") {
    return (
      <AccessDeniedCard
        title="Campaign Planner Restricted"
        message="Admissions Advisor accounts cannot access the Campaign Planner, create campaigns, edit drafts, approve assets, or launch campaigns."
      />
    );
  }

  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CampaignPlanner />
    </React.Suspense>
  );
}
