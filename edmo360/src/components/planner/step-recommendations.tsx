"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { ChannelIcon, channelBadgeColor } from "@/components/shared/channel-icon";
import { Badge, Progress } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/form-controls";
import {
  calculateBudgetSummary,
  calculateEstimatedRegistrations,
} from "@/lib/campaign-math";
import type { CampaignDTO, ChannelRecommendation } from "@/lib/types";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";

export function StepRecommendations({
  campaign,
  isLive,
  saving,
  approving,
  onBack,
  onSaveRecommendations,
  onRegenerateDefaults,
  onApprovePlan,
}: {
  campaign: CampaignDTO;
  isLive: boolean;
  saving: boolean;
  approving: boolean;
  onBack: () => void;
  onSaveRecommendations: (recs: ChannelRecommendation[]) => Promise<void>;
  onRegenerateDefaults: () => Promise<void>;
  onApprovePlan: (recs: ChannelRecommendation[]) => Promise<void>;
}) {
  const [recs, setRecs] = React.useState<ChannelRecommendation[]>(
    campaign.recommendations
  );

  React.useEffect(() => {
    setRecs(campaign.recommendations);
  }, [campaign.recommendations]);

  const summary = React.useMemo(
    () =>
      calculateBudgetSummary(
        recs,
        campaign.eventBrief.paidBudget,
        campaign.eventBrief.registrationGoal
      ),
    [recs, campaign.eventBrief.paidBudget, campaign.eventBrief.registrationGoal]
  );

  function toggleChannel(channel: ChannelRecommendation["channel"]) {
    if (isLive) return;
    setRecs((prev) =>
      prev.map((r) =>
        r.channel === channel ? { ...r, selected: !r.selected } : r
      )
    );
  }

  function updateBudget(
    channel: ChannelRecommendation["channel"],
    value: string
  ) {
    if (isLive) return;
    const numeric = Math.max(0, Number(value) || 0);
    setRecs((prev) =>
      prev.map((r) => {
        if (r.channel !== channel || !r.isPaid) return r;
        const est = calculateEstimatedRegistrations(
          numeric,
          r.costPerRegistration,
          true,
          campaign.eventBrief.registrationGoal
        );
        return { ...r, budget: numeric, estimatedRegistrations: est };
      })
    );
  }

  return (
    <div className="space-y-5">
      {/* Live budget & goal summary strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className={cn(summary.exceedsBudget && "border-rose-300 bg-rose-50/40")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Selected Paid Budget</span>
              <Wallet className="h-4 w-4 text-blue-600" />
            </div>
            <p
              className={cn(
                "mt-2 text-2xl font-bold tracking-tight",
                summary.exceedsBudget ? "text-rose-700" : "text-slate-900"
              )}
            >
              {formatCurrency(summary.totalSelectedPaidBudget)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              of {formatCurrency(summary.paidBudgetCap)} cap
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Remaining Paid Budget</span>
              <CheckCircle2
                className={cn(
                  "h-4 w-4",
                  summary.exceedsBudget ? "text-rose-600" : "text-emerald-600"
                )}
              />
            </div>
            <p
              className={cn(
                "mt-2 text-2xl font-bold tracking-tight",
                summary.exceedsBudget ? "text-rose-700" : "text-slate-900"
              )}
            >
              {formatCurrency(summary.remainingPaidBudget)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Organic &amp; Email use $0 paid budget
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Est. Registrations</span>
              <TrendingUp className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {formatNumber(summary.totalEstimatedRegistrations)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {summary.selectedChannels.length} channel(s) selected
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Registration Goal</span>
              <Target className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {formatNumber(summary.registrationGoal)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Progress
                value={summary.totalEstimatedRegistrations}
                max={summary.registrationGoal}
                barClassName={
                  summary.goalProgressPercent >= 100
                    ? "bg-emerald-600"
                    : "bg-blue-600"
                }
              />
              <span className="text-xs font-semibold text-slate-700">
                {summary.goalProgressPercent}%
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {summary.exceedsBudget && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Paid Budget Exceeded</p>
            <p className="mt-0.5">
              Your selected paid channels total{" "}
              <strong>{formatCurrency(summary.totalSelectedPaidBudget)}</strong>,
              which exceeds your{" "}
              <strong>{formatCurrency(summary.paidBudgetCap)}</strong> cap by{" "}
              <strong>
                {formatCurrency(Math.abs(summary.remainingPaidBudget))}
              </strong>
              . Reduce channel budgets or deselect a paid channel before approving.
            </p>
          </div>
        </div>
      )}

      {/* Channel cards */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="text-lg">
              Step 2: Campaign Recommendations
            </CardTitle>
            <CardDescription>
              Select channels and tune paid budgets. Formula: Estimated Registrations = Budget / Channel CPR.
            </CardDescription>
          </div>
          {!isLive && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={saving}
              onClick={() => void onRegenerateDefaults()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset AI Allocation
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recs.map((rec) => (
              <div
                key={rec.channel}
                className={cn(
                  "flex flex-col justify-between rounded-xl border p-4 transition-all",
                  rec.selected
                    ? "border-blue-200 bg-blue-50/20 shadow-xs"
                    : "border-slate-200 bg-slate-50/50 opacity-75"
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border",
                          channelBadgeColor(rec.channel)
                        )}
                      >
                        <ChannelIcon channel={rec.channel} className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-slate-900">
                            {rec.channelName}
                          </h4>
                          <Badge variant={rec.isPaid ? "blue" : "emerald"}>
                            {rec.isPaid ? "Paid" : "Owned • $0 Paid"}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {rec.isPaid
                            ? `Est. CPR: ${formatCurrency(rec.costPerRegistration)}`
                            : "Does not consume paid budget"}
                        </p>
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rec.selected}
                        disabled={isLive}
                        onChange={() => toggleChannel(rec.channel)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                      />
                      Active
                    </label>
                  </div>

                  <div className="mt-3 space-y-2 text-xs text-slate-600">
                    <p>
                      <span className="font-semibold text-slate-700">
                        Audience:
                      </span>{" "}
                      {rec.targetAudience}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-700">
                        Why recommended:
                      </span>{" "}
                      {rec.rationale}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-200/80 pt-3">
                  <div className="space-y-1">
                    <Label
                      htmlFor={`budget-${rec.channel}`}
                      className="text-[11px] text-slate-500"
                    >
                      {rec.isPaid ? "Budget (USD)" : "Paid Spend"}
                    </Label>
                    {rec.isPaid ? (
                      <Input
                        id={`budget-${rec.channel}`}
                        type="number"
                        min={0}
                        step={50}
                        value={rec.budget}
                        disabled={isLive || !rec.selected}
                        onChange={(e) =>
                          updateBudget(rec.channel, e.target.value)
                        }
                        className="h-8 text-xs font-medium"
                      />
                    ) : (
                      <div className="flex h-8 items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700">
                        $0 (Free)
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-slate-500">CPR</p>
                    <div className="flex h-8 items-center rounded-lg bg-slate-100 px-2.5 text-xs font-semibold text-slate-700">
                      {rec.isPaid
                        ? formatCurrency(rec.costPerRegistration)
                        : "Owned"}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-slate-500">
                      Est. Regs
                    </p>
                    <div className="flex h-8 items-center rounded-lg bg-indigo-50 px-2.5 text-xs font-bold text-indigo-700">
                      {formatNumber(rec.estimatedRegistrations)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Button type="button" variant="outline" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" />
              Back to Event Brief
            </Button>

            {!isLive && (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  loading={saving}
                  disabled={summary.exceedsBudget}
                  onClick={() => void onSaveRecommendations(recs)}
                >
                  Save Changes
                </Button>
                <Button
                  type="button"
                  size="lg"
                  loading={approving}
                  disabled={
                    summary.exceedsBudget || summary.selectedChannels.length === 0
                  }
                  onClick={() => void onApprovePlan(recs)}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {campaign.planApprovedAt
                    ? "Re-approve Plan & Continue"
                    : "Approve Plan"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
