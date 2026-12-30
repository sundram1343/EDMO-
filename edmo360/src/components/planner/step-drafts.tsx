"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { ChannelIcon, channelBadgeColor } from "@/components/shared/channel-icon";
import { ApprovalStatusBadge } from "@/components/shared/status-badge";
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
import { Input, Label, Textarea } from "@/components/ui/form-controls";
import {
  GOOGLE_DESCRIPTION_MAX_LENGTH,
  GOOGLE_HEADLINE_MAX_LENGTH,
} from "@/lib/compliance";
import type {
  AssetContent,
  AssetDTO,
  CampaignDTO,
  ChannelAdContent,
  LandingPageContent,
  RegistrationFormContent,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export function StepDrafts({
  campaign,
  assets,
  isLive,
  generating,
  busyAssetId,
  onBack,
  onNext,
  onGenerateAll,
  onRegenerateAsset,
  onEditAsset,
  onApproveAsset,
}: {
  campaign: CampaignDTO;
  assets: AssetDTO[];
  isLive: boolean;
  generating: boolean;
  busyAssetId: string | null;
  onBack: () => void;
  onNext: () => void;
  onGenerateAll: () => Promise<void>;
  onRegenerateAsset: (assetId: string) => Promise<void>;
  onEditAsset: (assetId: string, content: AssetContent) => Promise<boolean>;
  onApproveAsset: (assetId: string) => Promise<void>;
}) {
  const [editing, setEditing] = React.useState<AssetDTO | null>(null);
  const [draftContent, setDraftContent] = React.useState<AssetContent | null>(
    null
  );
  const [savingEdit, setSavingEdit] = React.useState(false);

  function openEdit(asset: AssetDTO) {
    setEditing(asset);
    setDraftContent(JSON.parse(JSON.stringify(asset.content)) as AssetContent);
  }

  async function saveEdit() {
    if (!editing || !draftContent) return;
    setSavingEdit(true);
    try {
      const ok = await onEditAsset(editing.id, draftContent);
      if (ok) {
        setEditing(null);
        setDraftContent(null);
      }
    } finally {
      setSavingEdit(false);
    }
  }

  const channelAds = assets.filter((a) => a.type === "channel_ad");
  const landingPage = assets.find((a) => a.type === "landing_page");
  const regForm = assets.find((a) => a.type === "registration_form");

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-blue-600" />
              Step 3: Generate Marketing Drafts
            </CardTitle>
            <CardDescription>
              Generate channel-specific ad copy, a landing page, and a compliant registration form. Edit, regenerate, or approve each asset individually.
            </CardDescription>
          </div>
          {!isLive && (
            <Button
              type="button"
              loading={generating}
              disabled={!campaign.planApprovedAt}
              onClick={() => void onGenerateAll()}
            >
              <Sparkles className="h-4 w-4" />
              {assets.length > 0 ? "Regenerate All Drafts" : "Generate Marketing Drafts"}
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-5">
          {!campaign.planApprovedAt ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
              Approve your campaign plan in Step 2 before generating drafts.
            </div>
          ) : assets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-14 text-center px-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Ready to generate {campaign.selectedChannels.length + 2} marketing assets
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Creates copy for all {campaign.selectedChannels.length} approved channels plus 1 landing page and 1 registration form with explicit email consent.
              </p>
              <Button
                className="mt-5"
                size="lg"
                loading={generating}
                onClick={() => void onGenerateAll()}
              >
                <Sparkles className="h-4 w-4" />
                Generate Drafts Now
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Channel Ads */}
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-800">
                  Channel Advertisements ({channelAds.length})
                </h3>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {channelAds.map((asset) => {
                    const ad = asset.content as ChannelAdContent;
                    const isGoogle = asset.channel === "google_search";
                    const busy = busyAssetId === asset.id;

                    return (
                      <div
                        key={asset.id}
                        className={cn(
                          "flex flex-col justify-between rounded-xl border bg-white p-4 shadow-xs",
                          asset.validationErrors.length > 0
                            ? "border-rose-300"
                            : asset.approvalStatus === "APPROVED"
                            ? "border-emerald-200"
                            : "border-slate-200"
                        )}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={cn(
                                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                                  channelBadgeColor(asset.channel)
                                )}
                              >
                                <ChannelIcon channel={asset.channel} />
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-900">
                                  {asset.label}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  Generator: {asset.generatorProvider}
                                </p>
                              </div>
                            </div>
                            <ApprovalStatusBadge status={asset.approvalStatus} />
                          </div>

                          <div className="mt-4 space-y-2.5 text-sm">
                            <div>
                              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                                <span>Headline</span>
                                {isGoogle && (
                                  <span
                                    className={cn(
                                      ad.headline.length > GOOGLE_HEADLINE_MAX_LENGTH
                                        ? "text-rose-600 font-semibold"
                                        : "text-emerald-600"
                                    )}
                                  >
                                    {ad.headline.length}/{GOOGLE_HEADLINE_MAX_LENGTH}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 font-semibold text-slate-900">
                                {ad.headline}
                              </p>
                            </div>

                            <div>
                              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                                <span>Description</span>
                                {isGoogle && (
                                  <span
                                    className={cn(
                                      ad.description.length >
                                        GOOGLE_DESCRIPTION_MAX_LENGTH
                                        ? "text-rose-600 font-semibold"
                                        : "text-emerald-600"
                                    )}
                                  >
                                    {ad.description.length}/
                                    {GOOGLE_DESCRIPTION_MAX_LENGTH}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-slate-600 text-xs leading-relaxed">
                                {ad.description}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-medium text-slate-500">
                                CTA:
                              </span>
                              <Badge variant="blue">{ad.cta}</Badge>
                            </div>

                            <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                              <span className="font-medium text-slate-700">
                                Audience Messaging:{" "}
                              </span>
                              {ad.audienceMessaging}
                            </div>
                          </div>

                          {asset.validationErrors.length > 0 && (
                            <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                              <p className="flex items-center gap-1.5 font-semibold">
                                <AlertCircle className="h-3.5 w-3.5" />
                                Validation Blocked:
                              </p>
                              <ul className="mt-1 list-disc pl-5 space-y-0.5">
                                {asset.validationErrors.map((err, i) => (
                                  <li key={i}>{err}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {!isLive && (
                          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => openEdit(asset)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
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
                    );
                  })}
                </div>
              </div>

              {/* Landing Page + Registration Form */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {landingPage && (
                  <div
                    className={cn(
                      "flex flex-col justify-between rounded-xl border bg-white p-4 shadow-xs",
                      landingPage.validationErrors.length > 0
                        ? "border-rose-300"
                        : landingPage.approvalStatus === "APPROVED"
                        ? "border-emerald-200"
                        : "border-slate-200"
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border bg-indigo-50 text-indigo-700 border-indigo-200">
                            <ChannelIcon channel="landing_page" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              Event Landing Page
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Generator: {landingPage.generatorProvider}
                            </p>
                          </div>
                        </div>
                        <ApprovalStatusBadge
                          status={landingPage.approvalStatus}
                        />
                      </div>

                      {(() => {
                        const lp = landingPage.content as LandingPageContent;
                        return (
                          <div className="mt-4 space-y-3 text-xs">
                            <div className="rounded-lg bg-[#0B1528] p-4 text-white">
                              <p className="text-[10px] uppercase tracking-wider text-blue-300">
                                Hero Preview
                              </p>
                              <h4 className="mt-1 text-base font-bold leading-snug">
                                {lp.heroHeadline}
                              </h4>
                              <p className="mt-1.5 text-slate-300 leading-relaxed">
                                {lp.heroSubheadline}
                              </p>
                              <span className="mt-3 inline-flex rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white">
                                {lp.ctaText}
                              </span>
                            </div>
                            <p className="text-slate-600">
                              <strong className="text-slate-800">
                                Details:{" "}
                              </strong>
                              {lp.eventDetails}
                            </p>
                            <div>
                              <p className="font-semibold text-slate-800 mb-1">
                                Key Benefits:
                              </p>
                              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                                {lp.benefits.map((b, i) => (
                                  <li key={i}>{b}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        );
                      })()}

                      {landingPage.validationErrors.length > 0 && (
                        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                          {landingPage.validationErrors.join(" • ")}
                        </div>
                      )}
                    </div>

                    {!isLive && (
                      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(landingPage)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          loading={busyAssetId === landingPage.id}
                          onClick={() => void onRegenerateAsset(landingPage.id)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Regenerate
                        </Button>
                        <Button
                          size="sm"
                          variant={
                            landingPage.approvalStatus === "APPROVED"
                              ? "secondary"
                              : "success"
                          }
                          loading={busyAssetId === landingPage.id}
                          disabled={landingPage.approvalStatus === "APPROVED"}
                          onClick={() => void onApproveAsset(landingPage.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {landingPage.approvalStatus === "APPROVED"
                            ? "Approved"
                            : "Approve"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {regForm && (
                  <div
                    className={cn(
                      "flex flex-col justify-between rounded-xl border bg-white p-4 shadow-xs",
                      regForm.validationErrors.length > 0
                        ? "border-rose-300"
                        : regForm.approvalStatus === "APPROVED"
                        ? "border-emerald-200"
                        : "border-slate-200"
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border bg-teal-50 text-teal-700 border-teal-200">
                            <ChannelIcon channel="registration_form" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              Event Registration Form
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Required fields + email consent
                            </p>
                          </div>
                        </div>
                        <ApprovalStatusBadge status={regForm.approvalStatus} />
                      </div>

                      {(() => {
                        const rf = regForm.content as RegistrationFormContent;
                        return (
                          <div className="mt-4 space-y-2.5 text-xs">
                            <p className="text-sm font-semibold text-slate-900">
                              {rf.title}
                            </p>
                            <p className="text-slate-600">{rf.description}</p>
                            <div className="space-y-1.5 rounded-lg bg-slate-50 p-3">
                              {rf.fields.map((field) => (
                                <div
                                  key={field.name}
                                  className="flex items-center justify-between text-xs"
                                >
                                  <span className="text-slate-700 font-medium">
                                    {field.label}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    {field.type} •{" "}
                                    {field.required ? "Required" : "Optional"}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div
                              className={cn(
                                "rounded-lg border p-2.5",
                                rf.emailConsentRequired
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-rose-200 bg-rose-50 text-rose-800"
                              )}
                            >
                              <p className="font-semibold">
                                Email Consent:{" "}
                                {rf.emailConsentRequired
                                  ? "Mandatory Checkbox Enabled"
                                  : "Missing Mandatory Consent"}
                              </p>
                              <p className="mt-0.5 leading-relaxed">
                                {rf.emailConsentLabel || "(No consent label set)"}
                              </p>
                            </div>
                          </div>
                        );
                      })()}

                      {regForm.validationErrors.length > 0 && (
                        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                          {regForm.validationErrors.join(" • ")}
                        </div>
                      )}
                    </div>

                    {!isLive && (
                      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(regForm)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          loading={busyAssetId === regForm.id}
                          onClick={() => void onRegenerateAsset(regForm.id)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Regenerate
                        </Button>
                        <Button
                          size="sm"
                          variant={
                            regForm.approvalStatus === "APPROVED"
                              ? "secondary"
                              : "success"
                          }
                          loading={busyAssetId === regForm.id}
                          disabled={regForm.approvalStatus === "APPROVED"}
                          onClick={() => void onApproveAsset(regForm.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {regForm.approvalStatus === "APPROVED"
                            ? "Approved"
                            : "Approve"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Button type="button" variant="outline" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" />
              Back to Recommendations
            </Button>
            <Button
              type="button"
              size="lg"
              disabled={assets.length === 0}
              onClick={onNext}
            >
              Continue to Validation
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Edit Asset Dialog */}
      <Dialog
        open={Boolean(editing && draftContent)}
        onClose={() => {
          setEditing(null);
          setDraftContent(null);
        }}
        title={editing ? `Edit ${editing.label}` : "Edit Asset"}
        description="Saving edits resets approval status and immediately runs server-side compliance validation."
        maxWidth="max-w-xl"
      >
        {editing && draftContent && (
          <div className="space-y-4">
            {editing.type === "channel_ad" && (() => {
              const ad = draftContent as ChannelAdContent;
              const isGoogle = editing.channel === "google_search";
              return (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="edit-headline">Headline</Label>
                      {isGoogle && (
                        <span
                          className={cn(
                            "text-xs font-medium",
                            ad.headline.length > GOOGLE_HEADLINE_MAX_LENGTH
                              ? "text-rose-600"
                              : "text-emerald-600"
                          )}
                        >
                          {ad.headline.length}/{GOOGLE_HEADLINE_MAX_LENGTH} chars
                        </span>
                      )}
                    </div>
                    <Input
                      id="edit-headline"
                      value={ad.headline}
                      onChange={(e) =>
                        setDraftContent({ ...ad, headline: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="edit-description">Description</Label>
                      {isGoogle && (
                        <span
                          className={cn(
                            "text-xs font-medium",
                            ad.description.length > GOOGLE_DESCRIPTION_MAX_LENGTH
                              ? "text-rose-600"
                              : "text-emerald-600"
                          )}
                        >
                          {ad.description.length}/{GOOGLE_DESCRIPTION_MAX_LENGTH} chars
                        </span>
                      )}
                    </div>
                    <Textarea
                      id="edit-description"
                      value={ad.description}
                      onChange={(e) =>
                        setDraftContent({ ...ad, description: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-cta">Call to Action</Label>
                    <Input
                      id="edit-cta"
                      value={ad.cta}
                      onChange={(e) =>
                        setDraftContent({ ...ad, cta: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-msg">Audience Messaging</Label>
                    <Textarea
                      id="edit-msg"
                      value={ad.audienceMessaging}
                      onChange={(e) =>
                        setDraftContent({
                          ...ad,
                          audienceMessaging: e.target.value,
                        })
                      }
                    />
                  </div>
                </>
              );
            })()}

            {editing.type === "landing_page" && (() => {
              const lp = draftContent as LandingPageContent;
              return (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-hero">Hero Headline</Label>
                    <Input
                      id="edit-hero"
                      value={lp.heroHeadline}
                      onChange={(e) =>
                        setDraftContent({ ...lp, heroHeadline: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-sub">Hero Subheadline</Label>
                    <Textarea
                      id="edit-sub"
                      value={lp.heroSubheadline}
                      onChange={(e) =>
                        setDraftContent({
                          ...lp,
                          heroSubheadline: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-details">Event Details</Label>
                    <Textarea
                      id="edit-details"
                      value={lp.eventDetails}
                      onChange={(e) =>
                        setDraftContent({ ...lp, eventDetails: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-benefits">
                      Benefits (one per line)
                    </Label>
                    <Textarea
                      id="edit-benefits"
                      rows={4}
                      value={lp.benefits.join("\n")}
                      onChange={(e) =>
                        setDraftContent({
                          ...lp,
                          benefits: e.target.value.split("\n"),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-lp-cta">CTA Text</Label>
                    <Input
                      id="edit-lp-cta"
                      value={lp.ctaText}
                      onChange={(e) =>
                        setDraftContent({ ...lp, ctaText: e.target.value })
                      }
                    />
                  </div>
                </>
              );
            })()}

            {editing.type === "registration_form" && (() => {
              const rf = draftContent as RegistrationFormContent;
              return (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-rf-title">Form Title</Label>
                    <Input
                      id="edit-rf-title"
                      value={rf.title}
                      onChange={(e) =>
                        setDraftContent({ ...rf, title: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-rf-desc">Description</Label>
                    <Textarea
                      id="edit-rf-desc"
                      value={rf.description}
                      onChange={(e) =>
                        setDraftContent({ ...rf, description: e.target.value })
                      }
                    />
                  </div>
                  <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rf.emailConsentRequired}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setDraftContent({
                          ...rf,
                          emailConsentRequired: checked,
                          fields: rf.fields.map((f) =>
                            f.name === "emailConsent"
                              ? { ...f, required: checked }
                              : f
                          ),
                        });
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    <span className="font-medium text-slate-800">
                      Require explicit email consent checkbox
                    </span>
                  </label>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-rf-consent">Email Consent Text</Label>
                    <Textarea
                      id="edit-rf-consent"
                      value={rf.emailConsentLabel}
                      onChange={(e) =>
                        setDraftContent({
                          ...rf,
                          emailConsentLabel: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-rf-submit">Submit Button Text</Label>
                    <Input
                      id="edit-rf-submit"
                      value={rf.submitText}
                      onChange={(e) =>
                        setDraftContent({ ...rf, submitText: e.target.value })
                      }
                    />
                  </div>
                </>
              );
            })()}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(null);
                  setDraftContent(null);
                }}
              >
                Cancel
              </Button>
              <Button loading={savingEdit} onClick={() => void saveEdit()}>
                Save &amp; Validate
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
