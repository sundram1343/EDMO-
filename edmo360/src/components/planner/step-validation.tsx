"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { ChannelIcon } from "@/components/shared/channel-icon";
import { ApprovalStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AssetDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StepValidation({
  assets,
  isLive,
  validating,
  busyAssetId,
  onBack,
  onNext,
  onRunValidation,
  onApproveAsset,
  onRegenerateAsset,
  onGoToDrafts,
}: {
  assets: AssetDTO[];
  isLive: boolean;
  validating: boolean;
  busyAssetId: string | null;
  onBack: () => void;
  onNext: () => void;
  onRunValidation: () => Promise<void>;
  onApproveAsset: (assetId: string) => Promise<void>;
  onRegenerateAsset: (assetId: string) => Promise<void>;
  onGoToDrafts: () => void;
}) {
  const totalChecks = assets.reduce(
    (sum, a) => sum + (a.validationChecks?.length || 0),
    0
  );
  const passedChecks = assets.reduce(
    (sum, a) =>
      sum + (a.validationChecks?.filter((c) => c.passed).length || 0),
    0
  );
  const failedAssets = assets.filter((a) => a.validationErrors.length > 0);
  const approvedCount = assets.filter(
    (a) => a.approvalStatus === "APPROVED"
  ).length;

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">
              Server Compliance Checks
            </p>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {passedChecks} / {totalChecks}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Passing checks</p>
          </CardContent>
        </Card>
        <Card
          className={cn(
            failedAssets.length > 0 && "border-rose-300 bg-rose-50/40"
          )}
        >
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Blocked Assets</p>
            <p
              className={cn(
                "mt-1.5 text-2xl font-bold",
                failedAssets.length > 0 ? "text-rose-700" : "text-emerald-700"
              )}
            >
              {failedAssets.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {failedAssets.length === 0
                ? "No compliance violations"
                : "Edit or regenerate to resolve"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">
              Approval Progress
            </p>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {approvedCount} / {assets.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Assets approved</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              Step 4: Validation &amp; Compliance
            </CardTitle>
            <CardDescription>
              All rules execute server-side before approval is permitted: Google character limits (30/90), no guaranteed admission or outcome claims, and mandatory email consent.
            </CardDescription>
          </div>
          {!isLive && (
            <Button
              variant="outline"
              size="sm"
              loading={validating}
              onClick={() => void onRunValidation()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Re-run Server Validation
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-5 space-y-4">
          {assets.map((asset) => {
            const hasErrors = asset.validationErrors.length > 0;
            const busy = busyAssetId === asset.id;

            return (
              <div
                key={asset.id}
                className={cn(
                  "rounded-xl border p-4",
                  hasErrors
                    ? "border-rose-300 bg-rose-50/30"
                    : "border-slate-200 bg-white"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ChannelIcon
                      channel={asset.channel}
                      className="text-slate-600"
                    />
                    <span className="text-sm font-semibold text-slate-900">
                      {asset.label}
                    </span>
                    <ApprovalStatusBadge status={asset.approvalStatus} />
                  </div>
                  {!isLive && (
                    <div className="flex items-center gap-2">
                      {hasErrors && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={onGoToDrafts}
                          >
                            Edit Copy
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={busy}
                            onClick={() => void onRegenerateAsset(asset.id)}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Regenerate
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant={
                          asset.approvalStatus === "APPROVED"
                            ? "secondary"
                            : "success"
                        }
                        loading={busy}
                        disabled={asset.approvalStatus === "APPROVED"}
                        onClick={() => void onApproveAsset(asset.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {asset.approvalStatus === "APPROVED"
                          ? "Approved"
                          : "Approve"}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(asset.validationChecks || []).map((check) => (
                    <div
                      key={check.ruleId}
                      className={cn(
                        "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs",
                        check.passed
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                          : "border-rose-200 bg-rose-50 text-rose-800"
                      )}
                    >
                      {check.passed ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                      )}
                      <div>
                        <p className="font-semibold">{check.label}</p>
                        <p className="mt-0.5 opacity-90">{check.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" />
              Back to Drafts
            </Button>
            <Button size="lg" onClick={onNext}>
              Continue to Launch
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
