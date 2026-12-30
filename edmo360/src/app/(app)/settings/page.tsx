"use client";

import * as React from "react";
import { CheckCircle2, Cpu, ShieldCheck, User } from "lucide-react";
import { RoleBadge } from "@/components/shared/status-badge";
import { Badge, Skeleton } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiFetch } from "@/lib/api-client";

interface SettingsPayload {
  user: { id: string; name: string; email: string; role: "marketing" | "admissions_advisor" };
  aiProvider: {
    configuredProvider: "template" | "groq";
    activeProvider: "template" | "groq";
    groqKeyConfigured: boolean;
  };
  complianceRules: string[];
}

export default function SettingsPage() {
  const [data, setData] = React.useState<SettingsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    apiFetch<SettingsPayload>("/api/settings")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Account profile, AI generation provider status, and active compliance guardrails.
        </p>
      </div>

      {data && (
        <>
          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2">
                <User className="h-4 w-4 text-blue-600" />
                Account &amp; Role
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Name</p>
                <p className="mt-1 font-semibold text-slate-900">{data.user.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="mt-1 font-mono text-xs text-slate-700">{data.user.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Role</p>
                <div className="mt-1">
                  <RoleBadge role={data.user.role} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-indigo-600" />
                AI Content Generator
              </CardTitle>
              <CardDescription>
                Controlled via AI_PROVIDER and GROQ_API_KEY environment variables (never hardcoded).
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <span className="text-slate-700 font-medium">Active Provider</span>
                <Badge variant={data.aiProvider.activeProvider === "groq" ? "emerald" : "blue"}>
                  {data.aiProvider.activeProvider === "groq"
                    ? "GroqGenerator (LLM)"
                    : "TemplateGenerator (Offline Ready)"}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <span className="text-slate-700 font-medium">GROQ_API_KEY Configured</span>
                <Badge variant={data.aiProvider.groqKeyConfigured ? "emerald" : "default"}>
                  {data.aiProvider.groqKeyConfigured ? "Yes" : "Not set (using Template fallback)"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Server-Side Compliance Rules
              </CardTitle>
              <CardDescription>
                Independently enforced before asset approval and campaign launch.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <ul className="space-y-2.5 text-sm text-slate-700">
                {data.complianceRules.map((rule, i) => (
                  <li key={i} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    {rule}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
