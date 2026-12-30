"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, Sparkles } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ChannelIcon } from "@/components/shared/channel-icon";
import {
  ApprovalStatusBadge,
  CampaignStatusBadge,
} from "@/components/shared/status-badge";
import { Badge, Skeleton } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiFetch } from "@/lib/api-client";
import type {
  AssetDTO,
  CampaignDTO,
  ChannelAdContent,
  LandingPageContent,
  RegistrationFormContent,
} from "@/lib/types";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const [campaign, setCampaign] = React.useState<CampaignDTO | null>(null);
  const [assets, setAssets] = React.useState<AssetDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!params.id) return;
    apiFetch<{ campaign: CampaignDTO; assets: AssetDTO[] }>(
      `/api/campaigns/${params.id}`
    )
      .then((res) => {
        setCampaign(res.campaign);
        setAssets(res.assets);
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <Card>
        <CardContent className="p-10 text-center text-sm text-slate-600">
          Campaign not found.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/campaigns"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Campaigns
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {campaign.eventBrief.eventTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500 flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5" />
            {campaign.eventBrief.eventType} • {campaign.eventBrief.academicProgram} •{" "}
            {formatDate(campaign.eventBrief.eventDate)} at{" "}
            {campaign.eventBrief.eventTime} {campaign.eventBrief.timezone}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <CampaignStatusBadge status={campaign.status} />
          {user?.role === "marketing" && (
            <Link href={`/planner?id=${campaign.id}`}>
              <Button size="sm">
                <Sparkles className="h-3.5 w-3.5" />
                Open in Planner
              </Button>
            </Link>
          )}
        </div>
      </div>

      {user?.role === "admissions_advisor" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          You are viewing this campaign in <strong>read-only mode</strong> as an Admissions Advisor. Editing, approving, and launching are restricted to Marketing users.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Paid Budget Allocated</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatCurrency(campaign.totalBudget)}
            </p>
            <p className="text-xs text-slate-500">
              of {formatCurrency(campaign.eventBrief.paidBudget)} cap
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Est. Registrations</p>
            <p className="mt-1 text-2xl font-bold text-indigo-700">
              {formatNumber(campaign.estimatedRegistrations)}
            </p>
            <p className="text-xs text-slate-500">
              Goal: {formatNumber(campaign.eventBrief.registrationGoal)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Selected Channels</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {campaign.selectedChannels.length}
            </p>
            <p className="text-xs text-slate-500">
              {assets.length} asset(s) generated
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Marketing Assets</CardTitle>
          <CardDescription>Read-only preview of generated assets</CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          {assets.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No marketing assets have been generated for this campaign yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-xl border border-slate-200 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <ChannelIcon channel={asset.channel} />
                      {asset.label}
                    </span>
                    <ApprovalStatusBadge status={asset.approvalStatus} />
                  </div>
                  {asset.type === "channel_ad" && (() => {
                    const ad = asset.content as ChannelAdContent;
                    return (
                      <div className="text-xs space-y-1">
                        <p className="font-semibold text-slate-800">{ad.headline}</p>
                        <p className="text-slate-600">{ad.description}</p>
                        <Badge variant="blue">{ad.cta}</Badge>
                      </div>
                    );
                  })()}
                  {asset.type === "landing_page" && (() => {
                    const lp = asset.content as LandingPageContent;
                    return (
                      <div className="text-xs space-y-1">
                        <p className="font-semibold text-slate-800">{lp.heroHeadline}</p>
                        <p className="text-slate-600">{lp.heroSubheadline}</p>
                      </div>
                    );
                  })()}
                  {asset.type === "registration_form" && (() => {
                    const rf = asset.content as RegistrationFormContent;
                    return (
                      <div className="text-xs space-y-1">
                        <p className="font-semibold text-slate-800">{rf.title}</p>
                        <p className="text-slate-600">
                          Email consent mandatory:{" "}
                          <strong>{rf.emailConsentRequired ? "Yes" : "No"}</strong>
                        </p>
                      </div>
                    );
                  })()}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
