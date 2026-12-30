"use client";

import * as React from "react";
import Link from "next/link";
import { Megaphone, Plus, Search } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { CampaignStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form-controls";
import { Skeleton } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api-client";
import { CAMPAIGN_STATUSES, type CampaignDTO } from "@/lib/types";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";

export default function CampaignsPage() {
  const { user } = useAuth();
  const isMarketing = user?.role === "marketing";
  const [campaigns, setCampaigns] = React.useState<CampaignDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      if (search.trim()) qs.set("search", search.trim());
      const res = await apiFetch<{ campaigns: CampaignDTO[] }>(
        `/api/campaigns?${qs.toString()}`
      );
      setCampaigns(res.campaigns);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  React.useEffect(() => {
    const t = setTimeout(() => void load(), 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campaigns
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse all Connected University admissions campaigns.
          </p>
        </div>
        {isMarketing && (
          <Link href="/planner">
            <Button>
              <Plus className="h-4 w-4" />
              New Campaign
            </Button>
          </Link>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search by event title, program, or event type..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            className="sm:w-52"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            {CAMPAIGN_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replaceAll("_", " ")}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No campaigns match your filters"
          description="Try clearing your search filter or create a new admissions campaign."
          actionLabel={isMarketing ? "Create Campaign" : undefined}
          actionHref={isMarketing ? "/planner" : undefined}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Campaign</th>
                  <th className="px-5 py-3.5">Event Date</th>
                  <th className="px-5 py-3.5">Channels</th>
                  <th className="px-5 py-3.5">Paid Budget</th>
                  <th className="px-5 py-3.5">Est. Regs</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {c.eventBrief.eventTitle}
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.eventBrief.eventType} • {c.eventBrief.academicProgram}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDate(c.eventBrief.eventDate)}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {c.selectedChannels.length} selected
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {formatCurrency(c.totalBudget)} /{" "}
                      <span className="font-normal text-slate-500">
                        {formatCurrency(c.eventBrief.paidBudget)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold text-indigo-700 whitespace-nowrap">
                      {formatNumber(c.estimatedRegistrations)} /{" "}
                      {formatNumber(c.eventBrief.registrationGoal)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <CampaignStatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <Link
                        href={
                          isMarketing
                            ? `/planner?id=${c.id}`
                            : `/campaigns/${c.id}`
                        }
                      >
                        <Button size="sm" variant="outline">
                          {isMarketing ? "Open Planner" : "View Details"}
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
