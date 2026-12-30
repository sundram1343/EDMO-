import { describe, expect, it } from "vitest";
import {
  calculateBudgetSummary,
  calculateEstimatedRegistrations,
  generateDefaultRecommendations,
} from "@/lib/campaign-math";
import type { EventBrief } from "@/lib/types";

const sampleBrief: EventBrief = {
  eventType: "Webinar",
  academicProgram: "M.S. in Data Science",
  eventTitle: "Spring 2027 Data Science Webinar",
  eventDate: "2027-03-10",
  eventTime: "18:00",
  timezone: "EST",
  targetAudience: "Working professionals",
  registrationGoal: 200,
  paidBudget: 4000,
};

describe("Budget and registration calculations", () => {
  it("10. calculates estimated registrations as Budget / Channel CPR and generates 6 channels", () => {
    expect(calculateEstimatedRegistrations(1000, 25, true)).toBe(40);
    expect(calculateEstimatedRegistrations(1000, 32, true)).toBe(31);
    expect(calculateEstimatedRegistrations(0, 40, true)).toBe(0);

    const recs = generateDefaultRecommendations(sampleBrief);
    expect(recs).toHaveLength(6);

    const summary = calculateBudgetSummary(
      recs,
      sampleBrief.paidBudget,
      sampleBrief.registrationGoal
    );
    expect(summary.totalSelectedPaidBudget).toBeLessThanOrEqual(
      sampleBrief.paidBudget
    );
    expect(summary.exceedsBudget).toBe(false);
    expect(summary.remainingPaidBudget).toBe(
      sampleBrief.paidBudget - summary.totalSelectedPaidBudget
    );
  });

  it("10b. ensures organic and email channels never consume paid budget", () => {
    const recs = generateDefaultRecommendations(sampleBrief).map((r) => {
      if (r.channel === "organic_social" || r.channel === "email_marketing") {
        return { ...r, selected: true, budget: 9999 };
      }
      return { ...r, selected: false };
    });

    const summary = calculateBudgetSummary(recs, 1000, 100);
    expect(summary.totalSelectedPaidBudget).toBe(0);
    expect(summary.remainingPaidBudget).toBe(1000);
    expect(summary.exceedsBudget).toBe(false);
  });

  it("10c. flags when selected paid channel budgets exceed paid cap", () => {
    const recs = generateDefaultRecommendations(sampleBrief).map((r) =>
      r.channel === "meta_ads" ? { ...r, selected: true, budget: 5000 } : r
    );
    const summary = calculateBudgetSummary(recs, 4000, 200);
    expect(summary.exceedsBudget).toBe(true);
    expect(summary.remainingPaidBudget).toBeLessThan(0);
  });
});
