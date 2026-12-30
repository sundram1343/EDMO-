"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Rocket,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { ChannelIcon, channelBadgeColor } from "@/components/shared/channel-icon";
import { CampaignStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { CHANNEL_META } from "@/lib/campaign-math";
import type { LaunchReadinessResult } from "@/lib/launch-rules";
import type { CampaignDTO } from "@/lib/types";
import { cn, formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";

export function StepLaunch({
  campaign,
  readiness,
  launching,
  onBack,
  onLaunch,
}: {
  campaign: CampaignDTO;
  readiness: LaunchReadinessResult | null;
  launching: boolean;
  onBack: () => void;
  onLaunch: () => Promise<void>;
}) {
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  if (campaign.status === "LIVE") {
    return (
      <Card className="border-emerald-200 bg-gradient-to-b from-emerald-50/60 to-white">
        <CardContent className="flex flex-col items-center py-12 px-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-xs">
            <Rocket className="h-8 w-8" />
          </div>
          <div className="mt-4">
            <CampaignStatusBadge status="LIVE" />
          </div>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            Campaign Successfully Launched!
          </h2>
          <p className="mt-2 max-w-lg text-sm text-slate-600">
            <strong>{campaign.eventBrief.eventTitle}</strong> is now live across{" "}
            {campaign.launchedChannels?.length || campaign.selectedChannels.length}{" "}
            Connected University marketing channels (simulated launch recorded in the audit log).
          </p>

          <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3 text-left">
            <div className="rounded-xl border border-emerald-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Launch Timestamp</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {formatDateTime(campaign.launchedAt)}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Paid Media Budget</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {formatCurrency(campaign.totalBudget)}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Est. Registrations</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {formatNumber(campaign.estimatedRegistrations)}
              </p>
            </div>
          </div>

          <div className="mt-6 w-full max-w-2xl">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Channels Launched
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {(campaign.launchedChannels || campaign.selectedChannels).map(
                (ch) => (
                  <div
                    key={ch}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium",
                      channelBadgeColor(ch)
                    )}
                  >
                    <ChannelIcon channel={ch} className="h-3.5 w-3.5" />
                    {CHANNEL_META[ch]?.name || ch}
                  </div>
                )
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
            <Link href="/audit-logs">
              <Button variant="navy">
                <ShieldCheck className="h-4 w-4" />
                View Audit Log
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  const canLaunch = Boolean(readiness?.canLaunch);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Rocket className="h-5 w-5 text-blue-600" />
                Step 5: Launch Campaign
              </CardTitle>
              <CardDescription>
                Final pre-flight verification. Launching is simulated—no real ad platforms are contacted.
              </CardDescription>
            </div>
            <CampaignStatusBadge status={campaign.status} />
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-5">
          {/* Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Event</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {campaign.eventBrief.eventTitle}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {campaign.eventBrief.academicProgram} •{" "}
                {campaign.eventBrief.eventDate}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Channels &amp; Budget
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {campaign.selectedChannels.length} channel(s) •{" "}
                {formatCurrency(campaign.totalBudget)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Cap: {formatCurrency(campaign.eventBrief.paidBudget)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Projected Registrations
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {formatNumber(campaign.estimatedRegistrations)} /{" "}
                {formatNumber(campaign.eventBrief.registrationGoal)} goal
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Simulated launch audit logged
              </p>
            </div>
          </div>

          {/* Pre-flight checklist */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-800">
              Server-Verified Launch Checklist
            </h3>
            <div className="space-y-2">
              {(readiness?.checks || []).map((check) => (
                <div
                  key={check.id}
                  className={cn(
                    "flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
                    check.passed
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-rose-200 bg-rose-50/60"
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {check.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">
                        {check.label}
                      </p>
                      <p className="text-xs text-slate-600">{check.message}</p>
                    </div>
                  </div>
                  <Badge variant={check.passed ? "emerald" : "rose"}>
                    {check.passed ? "Passed" : "Blocked"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" />
              Back to Validation
            </Button>
            <Button
              size="lg"
              variant="success"
              disabled={!canLaunch}
              onClick={() => setConfirmOpen(true)}
            >
              <Rocket className="h-4 w-4" />
              Simulate Campaign Launch
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Simulated Launch"
        description="This action marks the campaign LIVE in Connected University's workspace and records an immutable audit log entry. No real ad networks are billed."
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-2">
            <p className="font-semibold text-slate-900">
              {campaign.eventBrief.eventTitle}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {campaign.selectedChannels.map((ch) => (
                <Badge key={ch} variant="blue">
                  {CHANNEL_META[ch]?.name || ch}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-slate-600">
              Paid spend allocated: {formatCurrency(campaign.totalBudget)} • Est. registrations:{" "}
              {formatNumber(campaign.estimatedRegistrations)}
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              The backend will re-verify your role, plan approval, asset approvals, and all compliance rules before transitioning status to LIVE.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="success"
              loading={launching}
              onClick={async () => {
                setConfirmOpen(false);
                await onLaunch();
              }}
            >
              <Rocket className="h-4 w-4" />
              Confirm Launch
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
