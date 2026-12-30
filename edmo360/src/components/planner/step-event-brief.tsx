"use client";

import * as React from "react";
import { ArrowRight, Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { EVENT_TYPES, type EventBrief } from "@/lib/types";

const TIMEZONES = ["EST", "CST", "MST", "PST", "UTC", "IST", "GMT"];

const DEFAULT_BRIEF: EventBrief = {
  eventType: "Webinar",
  academicProgram: "M.S. in Artificial Intelligence",
  eventTitle: "",
  eventDate: "2027-04-15",
  eventTime: "18:00",
  timezone: "EST",
  targetAudience: "",
  registrationGoal: 180,
  paidBudget: 4000,
};

export function StepEventBrief({
  initialBrief,
  isExisting,
  isLive,
  saving,
  onSubmit,
}: {
  initialBrief?: EventBrief;
  isExisting: boolean;
  isLive: boolean;
  saving: boolean;
  onSubmit: (brief: EventBrief) => Promise<void>;
}) {
  const [form, setForm] = React.useState<EventBrief>(
    initialBrief ?? DEFAULT_BRIEF
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (initialBrief) setForm(initialBrief);
  }, [initialBrief]);

  function update<K extends keyof EventBrief>(key: K, value: EventBrief[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validateClient(): boolean {
    const next: Record<string, string> = {};
    if (!form.eventTitle.trim() || form.eventTitle.trim().length < 4) {
      next.eventTitle = "Enter an event title (at least 4 characters).";
    }
    if (!form.academicProgram.trim() || form.academicProgram.trim().length < 2) {
      next.academicProgram = "Enter the academic program.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.eventDate)) {
      next.eventDate = "Choose a valid event date.";
    }
    if (!form.eventTime.trim()) {
      next.eventTime = "Choose an event time.";
    }
    if (!form.targetAudience.trim() || form.targetAudience.trim().length < 4) {
      next.targetAudience = "Describe your target audience.";
    }
    if (!Number.isFinite(form.registrationGoal) || form.registrationGoal < 10) {
      next.registrationGoal = "Registration goal must be at least 10.";
    }
    if (!Number.isFinite(form.paidBudget) || form.paidBudget < 0) {
      next.paidBudget = "Paid budget cannot be negative.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateClient()) return;
    await onSubmit(form);
  }

  function fillExample() {
    setForm({
      eventType: "Virtual Info Session",
      academicProgram: "MBA in Digital Innovation",
      eventTitle: "Fall 2027 Connected University MBA Info Session",
      eventDate: "2027-05-20",
      eventTime: "19:00",
      timezone: "EST",
      targetAudience:
        "Mid-career professionals with 3–8 years of experience exploring flexible graduate degrees",
      registrationGoal: 200,
      paidBudget: 4500,
    });
    setErrors({});
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5 text-blue-600" />
            Step 1: Event Brief
          </CardTitle>
          <CardDescription>
            Define the Connected University event, audience, registration target, and paid advertising cap.
          </CardDescription>
        </div>
        {!isExisting && (
          <Button type="button" variant="outline" size="sm" onClick={fillExample}>
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            Use Sample Brief
          </Button>
        )}
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="eventType">Event Type *</Label>
              <Select
                id="eventType"
                value={form.eventType}
                disabled={isLive}
                onChange={(e) =>
                  update("eventType", e.target.value as EventBrief["eventType"])
                }
              >
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="academicProgram">Academic Program *</Label>
              <Input
                id="academicProgram"
                placeholder="e.g., M.S. in Data Science"
                value={form.academicProgram}
                disabled={isLive}
                onChange={(e) => update("academicProgram", e.target.value)}
              />
              {errors.academicProgram && (
                <p className="text-xs text-rose-600">{errors.academicProgram}</p>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="eventTitle">Event Title *</Label>
              <Input
                id="eventTitle"
                placeholder="e.g., Spring 2027 AI & Data Science Admissions Webinar"
                value={form.eventTitle}
                disabled={isLive}
                onChange={(e) => update("eventTitle", e.target.value)}
              />
              {errors.eventTitle && (
                <p className="text-xs text-rose-600">{errors.eventTitle}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="eventDate">Event Date *</Label>
              <Input
                id="eventDate"
                type="date"
                value={form.eventDate}
                disabled={isLive}
                onChange={(e) => update("eventDate", e.target.value)}
              />
              {errors.eventDate && (
                <p className="text-xs text-rose-600">{errors.eventDate}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="eventTime">Event Time *</Label>
                <Input
                  id="eventTime"
                  type="time"
                  value={form.eventTime}
                  disabled={isLive}
                  onChange={(e) => update("eventTime", e.target.value)}
                />
                {errors.eventTime && (
                  <p className="text-xs text-rose-600">{errors.eventTime}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timezone">Timezone *</Label>
                <Select
                  id="timezone"
                  value={form.timezone}
                  disabled={isLive}
                  onChange={(e) => update("timezone", e.target.value)}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="targetAudience">Target Audience *</Label>
              <Textarea
                id="targetAudience"
                placeholder="Describe prospective students (e.g., working professionals, high school seniors, transfer applicants, career switchers...)"
                value={form.targetAudience}
                disabled={isLive}
                onChange={(e) => update("targetAudience", e.target.value)}
                rows={2}
              />
              {errors.targetAudience && (
                <p className="text-xs text-rose-600">{errors.targetAudience}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="registrationGoal">Registration Goal *</Label>
              <Input
                id="registrationGoal"
                type="number"
                min={10}
                max={50000}
                value={form.registrationGoal}
                disabled={isLive}
                onChange={(e) =>
                  update("registrationGoal", Number(e.target.value))
                }
              />
              <p className="text-xs text-slate-500">
                Target total event registrations across paid and owned channels.
              </p>
              {errors.registrationGoal && (
                <p className="text-xs text-rose-600">
                  {errors.registrationGoal}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="paidBudget">Total Paid Advertising Budget (USD) *</Label>
              <Input
                id="paidBudget"
                type="number"
                min={0}
                step={100}
                max={1000000}
                value={form.paidBudget}
                disabled={isLive}
                onChange={(e) => update("paidBudget", Number(e.target.value))}
              />
              <p className="text-xs text-slate-500">
                Applies to Meta, LinkedIn, Google Search, and Retargeting. Organic &amp; Email are $0 paid spend.
              </p>
              {errors.paidBudget && (
                <p className="text-xs text-rose-600">{errors.paidBudget}</p>
              )}
            </div>
          </div>

          {!isLive && (
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
              <Button type="submit" size="lg" loading={saving}>
                {isExisting
                  ? "Save Brief & View Recommendations"
                  : "Create Campaign & Generate Recommendations"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
