"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, CheckSquare, ExternalLink, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { ChannelIcon } from "@/components/shared/channel-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { ApprovalStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/form-controls";
import { Skeleton } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api-client";
import type {
  AssetDTO,
  ChannelAdContent,
  LandingPageContent,
  RegistrationFormContent,
} from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

export default function ApprovalsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isMarketing = user?.role === "marketing";

  const [assets, setAssets] = React.useState<AssetDTO[]>([]);
  const [statusFilter, setStatusFilter] = React.useState("PENDING");
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== "ALL" ? `?status=${statusFilter}` : "";
      const res = await apiFetch<{ assets: AssetDTO[] }>(`/api/assets${qs}`);
      setAssets(res.assets);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleApprove(id: string) {
    setBusyId(id);
    try {
      await apiFetch(`/api/assets/${id}/approve`, { method: "POST" });
      toast({ variant: "success", title: "Asset approved" });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Approval blocked",
        description: err instanceof Error ? err.message : "Compliance failed",
      });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRegenerate(id: string) {
    setBusyId(id);
    try {
      await apiFetch(`/api/assets/${id}/regenerate`, { method: "POST" });
      toast({ variant: "info", title: "Asset regenerated" });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Regeneration failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Approvals Queue
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review marketing drafts and run server-side compliance sign-off.
          </p>
        </div>
        <Select
          className="w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="PENDING">Pending Review</option>
          <option value="NEEDS_REVISION">Needs Revision</option>
          <option value="APPROVED">Approved</option>
          <option value="ALL">All Assets</option>
        </Select>
      </div>

      {!isMarketing && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Admissions Advisors can inspect asset status but cannot approve or regenerate drafts (enforced via HTTP 403 on backend APIs).
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : assets.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No assets in this queue"
          description="Try switching the status filter or generate drafts inside the Campaign Planner."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {assets.map((asset) => {
            const busy = busyId === asset.id;
            const summaryText =
              asset.type === "channel_ad"
                ? (asset.content as ChannelAdContent).headline
                : asset.type === "landing_page"
                ? (asset.content as LandingPageContent).heroHeadline
                : (asset.content as RegistrationFormContent).title;

            return (
              <Card key={asset.id}>
                <CardContent className="p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <ChannelIcon channel={asset.channel} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {asset.label}
                        </p>
                        <ApprovalStatusBadge status={asset.approvalStatus} />
                        <span className="text-xs text-slate-400">
                          Updated {formatRelativeTime(asset.updatedAt)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-blue-700">
                        {asset.campaignTitle || "Campaign"}
                      </p>
                      <p className="text-sm text-slate-700 truncate max-w-2xl">
                        {summaryText}
                      </p>
                      {asset.validationErrors.length > 0 && (
                        <p className="text-xs text-rose-600 font-medium">
                          {asset.validationErrors.join(" • ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={
                        isMarketing
                          ? `/planner?id=${asset.campaignId}`
                          : `/campaigns/${asset.campaignId}`
                      }
                    >
                      <Button size="sm" variant="outline">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open
                      </Button>
                    </Link>
                    {isMarketing && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          loading={busy}
                          onClick={() => void handleRegenerate(asset.id)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Regenerate
                        </Button>
                        <Button
                          size="sm"
                          variant={
                            asset.approvalStatus === "APPROVED"
                              ? "secondary"
                              : "success"
                          }
                          loading={busy}
                          disabled={asset.approvalStatus === "APPROVED"}
                          onClick={() => void handleApprove(asset.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {asset.approvalStatus === "APPROVED"
                            ? "Approved"
                            : "Approve"}
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
