"use client";

import * as React from "react";
import { FileSearch, Search } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { AccessDeniedCard, EmptyState } from "@/components/shared/empty-state";
import { AuditActionBadge, RoleBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form-controls";
import { Skeleton } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api-client";
import { AUDIT_ACTIONS, type AuditLogDTO } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export default function AuditLogsPage() {
  const { user, loading: authLoading } = useAuth();
  const [logs, setLogs] = React.useState<AuditLogDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [action, setAction] = React.useState("");
  const [role, setRole] = React.useState("");

  const load = React.useCallback(async () => {
    if (user?.role !== "marketing") {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (action) qs.set("action", action);
      if (role) qs.set("role", role);
      const res = await apiFetch<{ logs: AuditLogDTO[] }>(
        `/api/audit-logs?${qs.toString()}`
      );
      setLogs(res.logs);
    } finally {
      setLoading(false);
    }
  }, [search, action, role, user?.role]);

  React.useEffect(() => {
    const t = setTimeout(() => void load(), 200);
    return () => clearTimeout(t);
  }, [load]);

  if (authLoading) {
    return <Skeleton className="h-80 w-full" />;
  }

  if (user?.role !== "marketing") {
    return (
      <AccessDeniedCard
        title="Audit Logs Restricted"
        message="Only Marketing users are authorized to inspect the compliance and activity audit trail."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Immutable MongoDB activity trail for campaign creation, plan approvals, asset edits, regenerations, compliance blocks, approvals, and launches.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search details, user name, or action..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            className="md:w-56"
            value={action}
            onChange={(e) => setAction(e.target.value)}
          >
            <option value="">All Actions</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a.replaceAll("_", " ")}
              </option>
            ))}
          </Select>
          <Select
            className="md:w-48"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="marketing">Marketing</option>
            <option value="admissions_advisor">Admissions Advisor</option>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="No matching audit entries"
          description="Adjust your filters or perform campaign actions to generate new logs."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-5 py-3.5">Campaign</th>
                  <th className="px-5 py-3.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {log.userName || log.userId.slice(-6)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <RoleBadge role={log.userRole} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <AuditActionBadge action={log.action} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700 max-w-[180px] truncate">
                      {log.campaignTitle || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 max-w-md">
                      {log.details}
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
