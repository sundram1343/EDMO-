import { Badge } from "@/components/ui/badge";
import type { ApprovalStatus, AuditAction, CampaignStatus } from "@/lib/types";

const CAMPAIGN_STATUS_MAP: Record<
  CampaignStatus,
  { label: string; variant: "default" | "blue" | "emerald" | "amber" | "indigo" }
> = {
  DRAFT: { label: "Draft", variant: "default" },
  PLAN_APPROVED: { label: "Plan Approved", variant: "blue" },
  DRAFTS_GENERATED: { label: "Drafts Ready", variant: "indigo" },
  IN_REVIEW: { label: "In Review", variant: "amber" },
  READY_TO_LAUNCH: { label: "Ready to Launch", variant: "blue" },
  LIVE: { label: "LIVE", variant: "emerald" },
};

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const config = CAMPAIGN_STATUS_MAP[status] ?? CAMPAIGN_STATUS_MAP.DRAFT;
  return (
    <Badge variant={config.variant}>
      {status === "LIVE" && (
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      )}
      {config.label}
    </Badge>
  );
}

const APPROVAL_MAP: Record<
  ApprovalStatus,
  { label: string; variant: "amber" | "emerald" | "rose" }
> = {
  PENDING: { label: "Pending Review", variant: "amber" },
  APPROVED: { label: "Approved", variant: "emerald" },
  NEEDS_REVISION: { label: "Needs Revision", variant: "rose" },
};

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  const config = APPROVAL_MAP[status] ?? APPROVAL_MAP.PENDING;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

const AUDIT_ACTION_LABELS: Record<AuditAction, { label: string; variant: "default" | "blue" | "emerald" | "amber" | "rose" | "indigo" }> = {
  CAMPAIGN_CREATED: { label: "Campaign Created", variant: "blue" },
  RECOMMENDATIONS_UPDATED: { label: "Plan Updated", variant: "default" },
  PLAN_APPROVED: { label: "Plan Approved", variant: "indigo" },
  ASSETS_GENERATED: { label: "Assets Generated", variant: "indigo" },
  ASSET_EDITED: { label: "Asset Edited", variant: "amber" },
  ASSET_REGENERATED: { label: "Asset Regenerated", variant: "default" },
  ASSET_VALIDATED: { label: "Asset Validated", variant: "blue" },
  ASSET_APPROVED: { label: "Asset Approved", variant: "emerald" },
  ASSET_APPROVAL_BLOCKED: { label: "Approval Blocked", variant: "rose" },
  CAMPAIGN_LAUNCHED: { label: "Campaign Launched", variant: "emerald" },
};

export function AuditActionBadge({ action }: { action: AuditAction }) {
  const config = AUDIT_ACTION_LABELS[action] ?? {
    label: action,
    variant: "default" as const,
  };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

export function RoleBadge({ role }: { role: "marketing" | "admissions_advisor" }) {
  if (role === "marketing") {
    return <Badge variant="navy">Marketing</Badge>;
  }
  return <Badge variant="amber">Admissions Advisor</Badge>;
}
