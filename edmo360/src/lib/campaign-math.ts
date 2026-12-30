import type { ChannelKey, ChannelRecommendation, EventBrief } from "./types";

export const CHANNEL_META: Record<
  ChannelKey,
  { name: string; isPaid: boolean; defaultCpr: number; defaultWeight: number }
> = {
  meta_ads: {
    name: "Meta Ads",
    isPaid: true,
    defaultCpr: 28,
    defaultWeight: 0.3,
  },
  linkedin_ads: {
    name: "LinkedIn Ads",
    isPaid: true,
    defaultCpr: 52,
    defaultWeight: 0.25,
  },
  google_search: {
    name: "Google Search Ads",
    isPaid: true,
    defaultCpr: 38,
    defaultWeight: 0.28,
  },
  retargeting: {
    name: "Retargeting",
    isPaid: true,
    defaultCpr: 18,
    defaultWeight: 0.17,
  },
  organic_social: {
    name: "Organic Social Media",
    isPaid: false,
    defaultCpr: 0,
    defaultWeight: 0,
  },
  email_marketing: {
    name: "Email Marketing",
    isPaid: false,
    defaultCpr: 0,
    defaultWeight: 0,
  },
};

export function calculateEstimatedRegistrations(
  budget: number,
  costPerRegistration: number,
  isPaid: boolean,
  registrationGoal = 100
): number {
  if (!isPaid) {
    // Organic & email channels do not consume paid budget; estimate conservative owned-channel reach.
    const safeGoal = Math.max(0, Number.isFinite(registrationGoal) ? registrationGoal : 0);
    return Math.max(5, Math.round(safeGoal * 0.12));
  }
  const safeBudget = Number.isFinite(budget) ? Math.max(0, budget) : 0;
  const safeCpr = Number.isFinite(costPerRegistration) ? costPerRegistration : 0;
  if (safeCpr <= 0) return 0;
  return Math.floor(safeBudget / safeCpr);
}

export interface BudgetSummary {
  paidBudgetCap: number;
  totalSelectedPaidBudget: number;
  remainingPaidBudget: number;
  exceedsBudget: boolean;
  totalEstimatedRegistrations: number;
  registrationGoal: number;
  goalProgressPercent: number;
  selectedChannels: ChannelKey[];
}

export function calculateBudgetSummary(
  recommendations: ChannelRecommendation[],
  paidBudgetCap: number,
  registrationGoal: number
): BudgetSummary {
  const safeCap = Math.max(0, Number.isFinite(paidBudgetCap) ? paidBudgetCap : 0);
  const safeGoal = Math.max(1, Number.isFinite(registrationGoal) ? registrationGoal : 1);

  let totalSelectedPaidBudget = 0;
  let totalEstimatedRegistrations = 0;
  const selectedChannels: ChannelKey[] = [];

  for (const rec of recommendations) {
    if (!rec.selected) continue;
    selectedChannels.push(rec.channel);
    if (rec.isPaid) {
      totalSelectedPaidBudget += Math.max(0, Number.isFinite(rec.budget) ? rec.budget : 0);
    }
    totalEstimatedRegistrations += Math.max(
      0,
      Number.isFinite(rec.estimatedRegistrations) ? rec.estimatedRegistrations : 0
    );
  }

  const remainingPaidBudget = safeCap - totalSelectedPaidBudget;
  const exceedsBudget = totalSelectedPaidBudget > safeCap;
  const goalProgressPercent = Math.min(
    100,
    Math.round((totalEstimatedRegistrations / safeGoal) * 100)
  );

  return {
    paidBudgetCap: safeCap,
    totalSelectedPaidBudget: Math.round(totalSelectedPaidBudget),
    remainingPaidBudget: Math.round(remainingPaidBudget),
    exceedsBudget,
    totalEstimatedRegistrations: Math.round(totalEstimatedRegistrations),
    registrationGoal: Math.round(safeGoal),
    goalProgressPercent,
    selectedChannels,
  };
}

export function normalizeRecommendations(
  recommendations: ChannelRecommendation[],
  registrationGoal: number
): ChannelRecommendation[] {
  return recommendations.map((rec) => {
    const meta = CHANNEL_META[rec.channel];
    const isPaid = meta.isPaid;
    const budget = isPaid ? Math.max(0, Math.round(rec.budget)) : 0;
    const costPerRegistration = isPaid
      ? Math.max(1, Math.round(rec.costPerRegistration || meta.defaultCpr))
      : 0;
    const estimatedRegistrations = isPaid
      ? calculateEstimatedRegistrations(budget, costPerRegistration, true, registrationGoal)
      : rec.channel === "email_marketing"
      ? Math.max(8, Math.round(registrationGoal * 0.16))
      : Math.max(5, Math.round(registrationGoal * 0.1));

    return {
      ...rec,
      channelName: meta.name,
      isPaid,
      budget,
      costPerRegistration,
      estimatedRegistrations,
    };
  });
}

export function generateDefaultRecommendations(
  brief: EventBrief
): ChannelRecommendation[] {
  const paidCap = Math.max(0, Math.round(brief.paidBudget));
  const isGraduateOrTech =
    /mba|master|data|ai|cyber|analytics|executive|engineering|computer/i.test(
      `${brief.academicProgram} ${brief.targetAudience}`
    );

  // Allocate budgets proportionally without exceeding total paid budget.
  const cprs = {
    meta_ads: isGraduateOrTech ? 32 : 24,
    linkedin_ads: isGraduateOrTech ? 48 : 58,
    google_search: isGraduateOrTech ? 40 : 34,
    retargeting: 18,
  };

  const weights = isGraduateOrTech
    ? { meta_ads: 0.25, linkedin_ads: 0.3, google_search: 0.28, retargeting: 0.17 }
    : { meta_ads: 0.34, linkedin_ads: 0.18, google_search: 0.3, retargeting: 0.18 };

  const metaBudget = Math.floor((paidCap * weights.meta_ads) / 50) * 50;
  const linkedinBudget = Math.floor((paidCap * weights.linkedin_ads) / 50) * 50;
  const googleBudget = Math.floor((paidCap * weights.google_search) / 50) * 50;
  const retargetingBudget = Math.max(
    0,
    paidCap - (metaBudget + linkedinBudget + googleBudget)
  );

  const organicEst = Math.max(5, Math.round(brief.registrationGoal * 0.1));
  const emailEst = Math.max(8, Math.round(brief.registrationGoal * 0.16));

  return [
    {
      channel: "meta_ads",
      channelName: "Meta Ads",
      isPaid: true,
      selected: true,
      targetAudience: `${brief.targetAudience} — lookalike & interest audiences across Instagram and Facebook`,
      rationale: `Strong visual discovery channel for ${brief.eventType.toLowerCase()} promotion with scalable awareness and event-reminder lead ads.`,
      budget: metaBudget,
      costPerRegistration: cprs.meta_ads,
      estimatedRegistrations: calculateEstimatedRegistrations(
        metaBudget,
        cprs.meta_ads,
        true,
        brief.registrationGoal
      ),
    },
    {
      channel: "linkedin_ads",
      channelName: "LinkedIn Ads",
      isPaid: true,
      selected: true,
      targetAudience: `Career-focused prospects, alumni networks, and professionals interested in ${brief.academicProgram}`,
      rationale: `Reaches high-intent degree seekers using precise job-title, education, and industry targeting aligned with ${brief.academicProgram}.`,
      budget: linkedinBudget,
      costPerRegistration: cprs.linkedin_ads,
      estimatedRegistrations: calculateEstimatedRegistrations(
        linkedinBudget,
        cprs.linkedin_ads,
        true,
        brief.registrationGoal
      ),
    },
    {
      channel: "google_search",
      channelName: "Google Search Ads",
      isPaid: true,
      selected: true,
      targetAudience: `Active searchers querying "${brief.academicProgram}" programs, admissions events, and Connected University`,
      rationale: `Captures bottom-of-funnel prospective students actively researching ${brief.academicProgram} admissions and ${brief.eventType.toLowerCase()} dates.`,
      budget: googleBudget,
      costPerRegistration: cprs.google_search,
      estimatedRegistrations: calculateEstimatedRegistrations(
        googleBudget,
        cprs.google_search,
        true,
        brief.registrationGoal
      ),
    },
    {
      channel: "retargeting",
      channelName: "Retargeting",
      isPaid: true,
      selected: true,
      targetAudience: `Recent Connected University program-page visitors and incomplete registration form starters`,
      rationale: `Lowest paid CPR channel that converts warm prospects who explored ${brief.academicProgram} within the last 30 days.`,
      budget: retargetingBudget,
      costPerRegistration: cprs.retargeting,
      estimatedRegistrations: calculateEstimatedRegistrations(
        retargetingBudget,
        cprs.retargeting,
        true,
        brief.registrationGoal
      ),
    },
    {
      channel: "organic_social",
      channelName: "Organic Social Media",
      isPaid: false,
      selected: true,
      targetAudience: `Current followers, prospective student communities, faculty advocates, and campus ambassadors`,
      rationale: `Owned distribution channel with zero paid media spend; amplifies faculty highlights, countdown posts, and student stories.`,
      budget: 0,
      costPerRegistration: 0,
      estimatedRegistrations: organicEst,
    },
    {
      channel: "email_marketing",
      channelName: "Email Marketing",
      isPaid: false,
      selected: true,
      targetAudience: `Existing CRM inquiries and opted-in prospective students matching ${brief.academicProgram}`,
      rationale: `Zero paid media cost with highest conversion velocity through targeted invitations and automated reminder sequences.`,
      budget: 0,
      costPerRegistration: 0,
      estimatedRegistrations: emailEst,
    },
  ];
}
