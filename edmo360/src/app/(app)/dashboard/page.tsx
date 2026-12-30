"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckSquare,
  Megaphone,
  Plus,
  Rocket,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ChannelIcon } from "@/components/shared/channel-icon";
import { EmptyState } from "@/components/shared/empty-state";
import {
  ApprovalStatusBadge,
  AuditActionBadge,
  CampaignStatusBadge,
} from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api-client";
import type { AssetDTO, AuditLogDTO, CampaignDTO } from "@/lib/types";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  formatRelativeTime,
} from "@/lib/utils";

interface DashboardResponse {
  stats: {
    totalCampaigns: number;
    liveCampaigns: number;
    inProgressCampaigns: number;
    pendingApprovals: number;
    totalAssets: number;
    totalEstimatedRegistrations: number;
    totalAllocatedPaidBudget: number;
  };
  recentCampaigns: CampaignDTO[];
  pendingAssets: AssetDTO[];
  recentActivity: AuditLogDTO[];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = React.useState<DashboardResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    apiFetch<DashboardResponse>("/api/dashboard")
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Failed to load dashboard");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <EmptyState
        icon={Activity}
        title="Unable to load dashboard"
        description={error || "Please verify your database connection."}
        actionLabel="Retry"
        onAction={() => window.location.reload()}
      />
    );
  }

  const isMarketing = user?.role === "marketing";
  const { stats } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Connected University admissions campaign overview and approval status.
          </p>
        </div>
        {isMarketing && (
          <Link href="/planner">
            <Button>
              <Plus className="h-4 w-4" />
              Create Campaign
            </Button>
          </Link>
        )}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Total Campaigns
              </p>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Megaphone className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {stats.totalCampaigns}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.inProgressCampaigns} in progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Live Campaigns
              </p>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Rocket className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {stats.liveCampaigns}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatCurrency(stats.totalAllocatedPaidBudget)} allocated paid spend
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Pending Approvals
              </p>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <CheckSquare className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {stats.pendingApprovals}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              of {stats.totalAssets} total marketing assets
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Est. Registrations
              </p>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {formatNumber(stats.totalEstimatedRegistrations)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Projected across active plans
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Campaigns */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>Recent Campaigns</CardTitle>
              <CardDescription>
                Latest admissions events and launch progress
              </CardDescription>
            </div>
            <Link
              href="/campaigns"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {data.recentCampaigns.length === 0 ? (
              <EmptyState
                icon={Megaphone}
                title="No campaigns yet"
                description="Start your first event brief to generate multi-channel recommendations."
                actionLabel={isMarketing ? "Launch Campaign Planner" : undefined}
                actionHref={isMarketing ? "/planner" : undefined}
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recentCampaigns.map((c) => (
                  <Link
                    key={c.id}
                    href={isMarketing ? `/planner?id=${c.id}` : `/campaigns/${c.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 hover:bg-slate-50/80 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {c.eventBrief.eventTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {c.eventBrief.eventType} • {c.eventBrief.academicProgram} •{" "}
                        {formatDate(c.eventBrief.eventDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right hidden sm:block">
                        <p className="text-xs font-semibold text-slate-800">
                          {formatCurrency(c.totalBudget)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ~{formatNumber(c.estimatedRegistrations)} regs
                        </p>
                      </div>
                      <CampaignStatusBadge status={c.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>Pending Approvals</CardTitle>
              <CardDescription>
                Drafts awaiting compliance sign-off
              </CardDescription>
            </div>
            <Link
              href="/approvals"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
            >
              Review queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {data.pendingAssets.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                All generated marketing assets are approved.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.pendingAssets.slice(0, 5).map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <ChannelIcon channel={asset.channel} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {asset.label}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {asset.campaignTitle || "Campaign"}
                        </p>
                      </div>
                    </div>
                    <ApprovalStatusBadge status={asset.approvalStatus} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Audit trail of campaign, draft, approval, and launch actions
            </CardDescription>
          </div>
          {isMarketing && (
            <Link
              href="/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
            >
              Open Audit Logs <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </CardHeader>
        <CardContent className="pt-4">
          {!isMarketing ? (
            <p className="py-4 text-sm text-slate-500">
              Detailed audit logs are restricted to users with the Marketing role.
            </p>
          ) : data.recentActivity.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">
              No recent activity recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentActivity.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AuditActionBadge action={log.action} />
                      <span className="text-xs font-medium text-slate-700">
                        {log.userName || log.userRole}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{log.details}</p>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">
                    {formatRelativeTime(log.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
