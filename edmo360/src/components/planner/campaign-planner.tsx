"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  Check,
  Rocket,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useToast } from "@/components/providers/toast-provider";
import { StepDrafts } from "@/components/planner/step-drafts";
import { StepEventBrief } from "@/components/planner/step-event-brief";
import { StepLaunch } from "@/components/planner/step-launch";
import { StepRecommendations } from "@/components/planner/step-recommendations";
import { StepValidation } from "@/components/planner/step-validation";
import { CampaignStatusBadge } from "@/components/shared/status-badge";
import { Skeleton } from "@/components/ui/badge";
import { ApiError, apiFetch } from "@/lib/api-client";
import type { LaunchReadinessResult } from "@/lib/launch-rules";
import type {
  AssetContent,
  AssetDTO,
  CampaignDTO,
  ChannelRecommendation,
  EventBrief,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, title: "Event Brief", icon: Calendar },
  { id: 2, title: "Recommendations", icon: TrendingUp },
  { id: 3, title: "Marketing Drafts", icon: Sparkles },
  { id: 4, title: "Validation", icon: ShieldCheck },
  { id: 5, title: "Launch", icon: Rocket },
];

export function CampaignPlanner({
  initialCampaignId,
}: {
  initialCampaignId?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const campaignIdParam = initialCampaignId || searchParams.get("id") || undefined;

  const [step, setStep] = React.useState(1);
  const [loading, setLoading] = React.useState(Boolean(campaignIdParam));
  const [campaign, setCampaign] = React.useState<CampaignDTO | null>(null);
  const [assets, setAssets] = React.useState<AssetDTO[]>([]);
  const [readiness, setReadiness] = React.useState<LaunchReadinessResult | null>(
    null
  );

  const [savingBrief, setSavingBrief] = React.useState(false);
  const [savingRecs, setSavingRecs] = React.useState(false);
  const [approvingPlan, setApprovingPlan] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);
  const [validating, setValidating] = React.useState(false);
  const [launching, setLaunching] = React.useState(false);
  const [busyAssetId, setBusyAssetId] = React.useState<string | null>(null);

  const loadCampaign = React.useCallback(
    async (id: string, autoAdvance = false) => {
      try {
        setLoading(true);
        const data = await apiFetch<{
          campaign: CampaignDTO;
          assets: AssetDTO[];
          launchReadiness: LaunchReadinessResult;
        }>(`/api/campaigns/${id}`);
        setCampaign(data.campaign);
        setAssets(data.assets);
        setReadiness(data.launchReadiness);

        if (autoAdvance) {
          if (data.campaign.status === "LIVE" || data.campaign.status === "READY_TO_LAUNCH") {
            setStep(5);
          } else if (data.assets.length > 0) {
            setStep(3);
          } else if (data.campaign.planApprovedAt) {
            setStep(3);
          } else {
            setStep(2);
          }
        }
      } catch (err) {
        toast({
          variant: "error",
          title: "Could not load campaign",
          description: err instanceof Error ? err.message : "Unexpected error",
        });
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  React.useEffect(() => {
    if (campaignIdParam) {
      void loadCampaign(campaignIdParam, true);
    }
  }, [campaignIdParam, loadCampaign]);

  async function refreshReadiness(id: string) {
    try {
      const data = await apiFetch<{
        campaign: CampaignDTO;
        assets: AssetDTO[];
        launchReadiness: LaunchReadinessResult;
      }>(`/api/campaigns/${id}`);
      setCampaign(data.campaign);
      setAssets(data.assets);
      setReadiness(data.launchReadiness);
    } catch {
      // silent refresh failure
    }
  }

  async function handleBriefSubmit(brief: EventBrief) {
    setSavingBrief(true);
    try {
      if (!campaign) {
        const res = await apiFetch<{ campaign: CampaignDTO }>("/api/campaigns", {
          method: "POST",
          body: JSON.stringify(brief),
        });
        setCampaign(res.campaign);
        router.replace(`/planner?id=${res.campaign.id}`, { scroll: false });
        toast({
          variant: "success",
          title: "Campaign created",
          description: "6 channel recommendations are ready for your review.",
        });
        setStep(2);
      } else {
        const res = await apiFetch<{ campaign: CampaignDTO }>(
          `/api/campaigns/${campaign.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(brief),
          }
        );
        setCampaign(res.campaign);
        toast({
          variant: "success",
          title: "Event brief updated",
        });
        setStep(2);
      }
    } catch (err) {
      toast({
        variant: "error",
        title: "Failed to save event brief",
        description: err instanceof Error ? err.message : "Check form fields",
      });
    } finally {
      setSavingBrief(false);
    }
  }

  async function handleSaveRecs(recs: ChannelRecommendation[]) {
    if (!campaign) return;
    setSavingRecs(true);
    try {
      const res = await apiFetch<{ campaign: CampaignDTO }>(
        `/api/campaigns/${campaign.id}/recommendations`,
        {
          method: "POST",
          body: JSON.stringify({ recommendations: recs }),
        }
      );
      setCampaign(res.campaign);
      toast({
        variant: "success",
        title: "Recommendations saved",
        description: `Total paid budget: $${res.campaign.totalBudget.toLocaleString()}`,
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not save recommendations",
        description: err instanceof Error ? err.message : "Budget validation failed",
      });
    } finally {
      setSavingRecs(false);
    }
  }

  async function handleRegenerateDefaults() {
    if (!campaign) return;
    setSavingRecs(true);
    try {
      const res = await apiFetch<{ campaign: CampaignDTO }>(
        `/api/campaigns/${campaign.id}/recommendations`,
        { method: "POST", body: JSON.stringify({}) }
      );
      setCampaign(res.campaign);
      toast({
        variant: "info",
        title: "AI allocation reset",
        description: "Budgets rebalanced within your paid cap.",
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Reset failed",
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setSavingRecs(false);
    }
  }

  async function handleApprovePlan(recs: ChannelRecommendation[]) {
    if (!campaign) return;
    setApprovingPlan(true);
    try {
      const res = await apiFetch<{ campaign: CampaignDTO }>(
        `/api/campaigns/${campaign.id}/approve-plan`,
        {
          method: "POST",
          body: JSON.stringify({ recommendations: recs }),
        }
      );
      setCampaign(res.campaign);
      toast({
        variant: "success",
        title: "Campaign plan approved",
        description: "You can now generate channel copy, landing page, and registration form.",
      });
      setStep(3);
      await refreshReadiness(campaign.id);
    } catch (err) {
      toast({
        variant: "error",
        title: "Plan approval blocked",
        description: err instanceof Error ? err.message : "Check budget & channel selection",
      });
    } finally {
      setApprovingPlan(false);
    }
  }

  async function handleGenerateAll() {
    if (!campaign) return;
    setGenerating(true);
    try {
      const res = await apiFetch<{
        campaign: CampaignDTO;
        assets: AssetDTO[];
        provider: string;
      }>(`/api/campaigns/${campaign.id}/generate-assets`, { method: "POST" });
      setCampaign(res.campaign);
      setAssets(res.assets);
      toast({
        variant: "success",
        title: `Generated ${res.assets.length} marketing drafts`,
        description: `Provider: ${res.provider}`,
      });
      await refreshReadiness(campaign.id);
    } catch (err) {
      toast({
        variant: "error",
        title: "Asset generation failed",
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setGenerating(false);
    }
  }

  async function handleRegenerateAsset(assetId: string) {
    if (!campaign) return;
    setBusyAssetId(assetId);
    try {
      const res = await apiFetch<{ asset: AssetDTO; provider: string }>(
        `/api/assets/${assetId}/regenerate`,
        { method: "POST" }
      );
      setAssets((prev) => prev.map((a) => (a.id === assetId ? res.asset : a)));
      toast({
        variant: "info",
        title: `Regenerated ${res.asset.label}`,
        description: `New draft ready for review (${res.provider}).`,
      });
      await refreshReadiness(campaign.id);
    } catch (err) {
      toast({
        variant: "error",
        title: "Regeneration failed",
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setBusyAssetId(null);
    }
  }

  async function handleEditAsset(
    assetId: string,
    content: AssetContent
  ): Promise<boolean> {
    if (!campaign) return false;
    try {
      const res = await apiFetch<{
        asset: AssetDTO;
        validationReport: { valid: boolean; errors: Array<{ message: string }> };
      }>(`/api/assets/${assetId}`, {
        method: "PATCH",
        body: JSON.stringify({ content }),
      });
      setAssets((prev) => prev.map((a) => (a.id === assetId ? res.asset : a)));
      if (res.validationReport.valid) {
        toast({
          variant: "success",
          title: `${res.asset.label} updated`,
          description: "Compliance checks passed. Ready for approval.",
        });
      } else {
        toast({
          variant: "error",
          title: `Saved with ${res.validationReport.errors.length} compliance issue(s)`,
          description: res.validationReport.errors[0]?.message,
        });
      }
      await refreshReadiness(campaign.id);
      return true;
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not save edits",
        description: err instanceof Error ? err.message : "Validation failed",
      });
      return false;
    }
  }

  async function handleApproveAsset(assetId: string) {
    if (!campaign) return;
    setBusyAssetId(assetId);
    try {
      const res = await apiFetch<{
        asset: AssetDTO;
        campaign: CampaignDTO;
        launchReadiness: LaunchReadinessResult;
      }>(`/api/assets/${assetId}/approve`, { method: "POST" });
      setAssets((prev) => prev.map((a) => (a.id === assetId ? res.asset : a)));
      setCampaign(res.campaign);
      setReadiness(res.launchReadiness);
      toast({
        variant: "success",
        title: `${res.asset.label} approved`,
        description: res.launchReadiness.canLaunch
          ? "All assets approved! Ready to launch."
          : undefined,
      });
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        const maybeAsset = (err.details as { asset?: AssetDTO }).asset;
        if (maybeAsset) {
          setAssets((prev) =>
            prev.map((a) => (a.id === assetId ? maybeAsset : a))
          );
        }
      }
      toast({
        variant: "error",
        title: "Approval blocked by compliance check",
        description: err instanceof Error ? err.message : "Resolve errors first",
      });
      await refreshReadiness(campaign.id);
    } finally {
      setBusyAssetId(null);
    }
  }

  async function handleRunValidation() {
    if (!campaign) return;
    setValidating(true);
    try {
      const res = await apiFetch<{
        assets: AssetDTO[];
        passedCount: number;
        failedCount: number;
      }>(`/api/campaigns/${campaign.id}/validate`, { method: "POST" });
      setAssets(res.assets);
      toast({
        variant: res.failedCount === 0 ? "success" : "error",
        title: `Validation complete`,
        description: `${res.passedCount} passed, ${res.failedCount} failed.`,
      });
      await refreshReadiness(campaign.id);
    } catch (err) {
      toast({
        variant: "error",
        title: "Validation failed",
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setValidating(false);
    }
  }

  async function handleLaunch() {
    if (!campaign) return;
    setLaunching(true);
    try {
      const res = await apiFetch<{
        campaign: CampaignDTO;
        readiness: LaunchReadinessResult;
      }>(`/api/campaigns/${campaign.id}/launch`, { method: "POST" });
      setCampaign(res.campaign);
      setReadiness(res.readiness);
      toast({
        variant: "success",
        title: "Campaign is LIVE!",
        description: "Simulated launch completed and recorded in the audit log.",
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Launch blocked",
        description: err instanceof Error ? err.message : "Verify checklist items",
      });
      await refreshReadiness(campaign.id);
    } finally {
      setLaunching(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const isLive = campaign?.status === "LIVE";

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {campaign ? campaign.eventBrief.eventTitle : "AI Campaign Planner"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {campaign
              ? `${campaign.eventBrief.eventType} • ${campaign.eventBrief.academicProgram} • ${campaign.eventBrief.eventDate}`
              : "Plan, generate, validate, and simulate launching a multi-channel admissions campaign."}
          </p>
        </div>
        {campaign && <CampaignStatusBadge status={campaign.status} />}
      </div>

      {/* 5-step progress indicator */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs overflow-x-auto">
        <ol className="flex items-center justify-between min-w-[600px] gap-2">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const current = step === s.id;
            const completed =
              (s.id === 1 && Boolean(campaign)) ||
              (s.id === 2 && Boolean(campaign?.planApprovedAt)) ||
              (s.id === 3 && assets.length > 0) ||
              (s.id === 4 &&
                assets.length > 0 &&
                assets.every(
                  (a) =>
                    a.validationErrors.length === 0 &&
                    a.approvalStatus === "APPROVED"
                )) ||
              (s.id === 5 && campaign?.status === "LIVE");

            const canJump =
              s.id === 1 ||
              (s.id === 2 && Boolean(campaign)) ||
              (s.id === 3 && Boolean(campaign?.planApprovedAt)) ||
              (s.id === 4 && assets.length > 0) ||
              (s.id === 5 && Boolean(campaign));

            return (
              <React.Fragment key={s.id}>
                <li className="flex-1">
                  <button
                    type="button"
                    disabled={!canJump}
                    onClick={() => canJump && setStep(s.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors",
                      current
                        ? "bg-blue-50 text-blue-800 ring-1 ring-blue-200"
                        : completed
                        ? "text-emerald-700 hover:bg-slate-50"
                        : canJump
                        ? "text-slate-600 hover:bg-slate-50"
                        : "text-slate-400 cursor-not-allowed",
                      canJump && "cursor-pointer"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        current
                          ? "bg-blue-600 text-white"
                          : completed
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {completed && !current ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        s.id
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wider opacity-70">
                        Step {s.id}
                      </p>
                      <p className="truncate text-xs font-semibold flex items-center gap-1">
                        <Icon className="h-3 w-3 shrink-0" />
                        {s.title}
                      </p>
                    </div>
                  </button>
                </li>
                {idx < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "h-0.5 w-4 shrink-0 rounded-full",
                      completed ? "bg-emerald-400" : "bg-slate-200"
                    )}
                  />
                )}
              </React.Fragment>
            );
          })}
        </ol>
      </div>

      {/* Step content */}
      {step === 1 && (
        <StepEventBrief
          initialBrief={campaign?.eventBrief}
          isExisting={Boolean(campaign)}
          isLive={isLive}
          saving={savingBrief}
          onSubmit={handleBriefSubmit}
        />
      )}

      {step === 2 && campaign && (
        <StepRecommendations
          campaign={campaign}
          isLive={isLive}
          saving={savingRecs}
          approving={approvingPlan}
          onBack={() => setStep(1)}
          onSaveRecommendations={handleSaveRecs}
          onRegenerateDefaults={handleRegenerateDefaults}
          onApprovePlan={handleApprovePlan}
        />
      )}

      {step === 3 && campaign && (
        <StepDrafts
          campaign={campaign}
          assets={assets}
          isLive={isLive}
          generating={generating}
          busyAssetId={busyAssetId}
          onBack={() => setStep(2)}
          onNext={() => setStep(4)}
          onGenerateAll={handleGenerateAll}
          onRegenerateAsset={handleRegenerateAsset}
          onEditAsset={handleEditAsset}
          onApproveAsset={handleApproveAsset}
        />
      )}

      {step === 4 && campaign && (
        <StepValidation
          assets={assets}
          isLive={isLive}
          validating={validating}
          busyAssetId={busyAssetId}
          onBack={() => setStep(3)}
          onNext={() => setStep(5)}
          onRunValidation={handleRunValidation}
          onApproveAsset={handleApproveAsset}
          onRegenerateAsset={handleRegenerateAsset}
          onGoToDrafts={() => setStep(3)}
        />
      )}

      {step === 5 && campaign && (
        <StepLaunch
          campaign={campaign}
          readiness={readiness}
          launching={launching}
          onBack={() => setStep(4)}
          onLaunch={handleLaunch}
        />
      )}
    </div>
  );
}
