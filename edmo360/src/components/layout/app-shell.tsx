"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Plus } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { RoleBadge } from "@/components/shared/status-badge";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-500">
                Connected University • Enrollment Marketing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user && <RoleBadge role={user.role} />}
            {user?.role === "marketing" && (
              <Link href="/planner">
                <Button size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New Campaign</span>
                </Button>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
