"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  GraduationCap,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth, type AuthUser } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/form-controls";
import { apiFetch } from "@/lib/api-client";

const DEMO_USERS = [
  {
    label: "Marketing Admin",
    name: "Maya Lin",
    email: "marketing@example.edu",
    password: "Marketing123!",
    desc: "Full access: create, generate, edit, approve, launch & view audit logs",
  },
  {
    label: "Admissions Advisor",
    name: "Devon Brooks",
    email: "advisor@example.edu",
    password: "Advisor123!",
    desc: "Read-only: blocked from planner, edits, approvals, launch & audit logs",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ user: AuthUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setUser(data.user);
      toast({
        variant: "success",
        title: `Welcome back, ${data.user.name}`,
        description: `Signed in as ${
          data.user.role === "marketing" ? "Marketing" : "Admissions Advisor"
        }.`,
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function applyDemo(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left branding panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#0B1528] p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-sm">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">EDMO 360</p>
            <p className="text-xs text-slate-400">Connected University</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-600/20 px-3 py-1 text-xs font-medium text-blue-300 ring-1 ring-inset ring-blue-500/30">
            <Sparkles className="h-3.5 w-3.5" />
            Agentic Admissions Marketing Platform
          </div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Plan, validate, and launch enrollment campaigns in minutes.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Turn event briefs into 6-channel recommendations, generate compliant ads, landing pages, and registration forms, and enforce server-side guardrails before every launch.
          </p>

          <ul className="space-y-3 pt-2 text-sm text-slate-200">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              Automated CPR &amp; registration projections across 6 channels
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              Strict server-side compliance checks &amp; email consent gating
            </li>
            <li className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-emerald-400 shrink-0" />
              Role-based access control &amp; MongoDB-persisted audit logs
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          Connected University • Demo Environment (example.edu accounts only)
        </p>
      </div>

      {/* Right login form */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1528] text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">EDMO 360</p>
              <p className="text-xs text-slate-500">Connected University</p>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Sign in to Campaign Planner
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Use your Connected University credentials or pick a demo account below.
            </p>
          </div>

          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="marketing@example.edu"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  loading={loading}
                >
                  Sign In
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Demo Accounts (Click to Autofill)
            </p>
            <div className="grid gap-2.5">
              {DEMO_USERS.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => applyDemo(demo.email, demo.password)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {demo.label} — {demo.name}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono text-slate-600">
                      {demo.email}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{demo.desc}</p>
                  <p className="mt-1 text-[11px] font-mono text-slate-400">
                    Password: {demo.password}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
