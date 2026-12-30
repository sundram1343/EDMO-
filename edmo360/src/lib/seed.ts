import { TemplateGenerator } from "./ai/template-generator";
import { hashPassword } from "./auth";
import {
  calculateBudgetSummary,
  generateDefaultRecommendations,
} from "./campaign-math";
import { validateAssetCompliance } from "./compliance";
import { Asset } from "./models/Asset";
import { AuditLog } from "./models/AuditLog";
import { Campaign } from "./models/Campaign";
import { User } from "./models/User";
import type { EventBrief } from "./types";

export const DEMO_ACCOUNTS = [
  {
    name: "Maya Lin",
    email: "marketing@example.edu",
    password: "Marketing123!",
    role: "marketing" as const,
    title: "Director of Enrollment Marketing",
  },
  {
    name: "Devon Brooks",
    email: "advisor@example.edu",
    password: "Advisor123!",
    role: "admissions_advisor" as const,
    title: "Senior Admissions Advisor",
  },
];

export async function ensureDemoUsers(): Promise<void> {
  for (const account of DEMO_ACCOUNTS) {
    const existing = await User.findOne({ email: account.email });
    if (!existing) {
      const passwordHash = await hashPassword(account.password);
      await User.create({
        name: account.name,
        email: account.email,
        passwordHash,
        role: account.role,
      });
    }
  }
}

export async function seedSampleData(): Promise<{ createdCampaigns: number }> {
  await ensureDemoUsers();

  const marketingUser = await User.findOne({ email: "marketing@example.edu" });
  if (!marketingUser) return { createdCampaigns: 0 };

  const existingCount = await Campaign.countDocuments();
  if (existingCount > 0) {
    return { createdCampaigns: 0 };
  }

  const generator = new TemplateGenerator();

  // Sample 1: LIVE campaign
  const brief1: EventBrief = {
    eventType: "Webinar",
    academicProgram: "M.S. in Data Science",
    eventTitle: "Spring 2027 Data Science Career & Curriculum Webinar",
    eventDate: "2027-02-18",
    eventTime: "18:00",
    timezone: "EST",
    targetAudience: "Working STEM professionals and recent quantitative graduates",
    registrationGoal: 220,
    paidBudget: 5000,
  };
  const recs1 = generateDefaultRecommendations(brief1);
  const sum1 = calculateBudgetSummary(recs1, brief1.paidBudget, brief1.registrationGoal);

  const liveCampaign = await Campaign.create({
    eventBrief: brief1,
    recommendations: recs1,
    selectedChannels: sum1.selectedChannels,
    totalBudget: sum1.totalSelectedPaidBudget,
    estimatedRegistrations: sum1.totalEstimatedRegistrations,
    status: "LIVE",
    planApprovedAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
    planApprovedBy: marketingUser._id,
    launchedAt: new Date(Date.now() - 1000 * 60 * 60 * 18),
    launchedBy: marketingUser._id,
    launchedChannels: sum1.selectedChannels,
    createdBy: marketingUser._id,
  });

  for (const rec of recs1) {
    const content = await generator.generateChannelAd(
      brief1,
      rec.channel,
      rec.targetAudience
    );
    const report = validateAssetCompliance({
      type: "channel_ad",
      channel: rec.channel,
      content,
    });
    await Asset.create({
      campaignId: liveCampaign._id,
      type: "channel_ad",
      channel: rec.channel,
      label: rec.channelName,
      content,
      generatorProvider: "template",
      approvalStatus: "APPROVED",
      validationErrors: [],
      validationChecks: report.checks,
      approvedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
      approvedBy: marketingUser._id,
    });
  }

  const lp1 = await generator.generateLandingPage(brief1);
  const lp1Report = validateAssetCompliance({
    type: "landing_page",
    channel: "landing_page",
    content: lp1,
  });
  await Asset.create({
    campaignId: liveCampaign._id,
    type: "landing_page",
    channel: "landing_page",
    label: "Event Landing Page",
    content: lp1,
    generatorProvider: "template",
    approvalStatus: "APPROVED",
    validationErrors: [],
    validationChecks: lp1Report.checks,
    approvedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    approvedBy: marketingUser._id,
  });

  const rf1 = await generator.generateRegistrationForm(brief1);
  const rf1Report = validateAssetCompliance({
    type: "registration_form",
    channel: "registration_form",
    content: rf1,
  });
  await Asset.create({
    campaignId: liveCampaign._id,
    type: "registration_form",
    channel: "registration_form",
    label: "Event Registration Form",
    content: rf1,
    generatorProvider: "template",
    approvalStatus: "APPROVED",
    validationErrors: [],
    validationChecks: rf1Report.checks,
    approvedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    approvedBy: marketingUser._id,
  });

  // Sample 2: IN_REVIEW campaign with pending assets
  const brief2: EventBrief = {
    eventType: "Open House",
    academicProgram: "B.S. in Cybersecurity",
    eventTitle: "Connected University Cybersecurity Campus Open House",
    eventDate: "2027-03-12",
    eventTime: "10:00",
    timezone: "EST",
    targetAudience: "High school seniors, transfer students, and parents in the Northeast",
    registrationGoal: 150,
    paidBudget: 3500,
  };
  const recs2 = generateDefaultRecommendations(brief2).map((r) =>
    r.channel === "linkedin_ads" ? { ...r, selected: false } : r
  );
  const sum2 = calculateBudgetSummary(recs2, brief2.paidBudget, brief2.registrationGoal);

  const reviewCampaign = await Campaign.create({
    eventBrief: brief2,
    recommendations: recs2,
    selectedChannels: sum2.selectedChannels,
    totalBudget: sum2.totalSelectedPaidBudget,
    estimatedRegistrations: sum2.totalEstimatedRegistrations,
    status: "IN_REVIEW",
    planApprovedAt: new Date(Date.now() - 1000 * 60 * 60 * 8),
    planApprovedBy: marketingUser._id,
    createdBy: marketingUser._id,
  });

  for (const rec of recs2.filter((r) => r.selected)) {
    const content = await generator.generateChannelAd(
      brief2,
      rec.channel,
      rec.targetAudience
    );
    const report = validateAssetCompliance({
      type: "channel_ad",
      channel: rec.channel,
      content,
    });
    const preApproved = rec.channel === "meta_ads";
    await Asset.create({
      campaignId: reviewCampaign._id,
      type: "channel_ad",
      channel: rec.channel,
      label: rec.channelName,
      content,
      generatorProvider: "template",
      approvalStatus: preApproved ? "APPROVED" : "PENDING",
      validationErrors: [],
      validationChecks: report.checks,
      approvedAt: preApproved ? new Date(Date.now() - 1000 * 60 * 60 * 3) : undefined,
      approvedBy: preApproved ? marketingUser._id : undefined,
    });
  }

  const lp2 = await generator.generateLandingPage(brief2);
  const lp2Report = validateAssetCompliance({
    type: "landing_page",
    channel: "landing_page",
    content: lp2,
  });
  await Asset.create({
    campaignId: reviewCampaign._id,
    type: "landing_page",
    channel: "landing_page",
    label: "Event Landing Page",
    content: lp2,
    generatorProvider: "template",
    approvalStatus: "PENDING",
    validationErrors: [],
    validationChecks: lp2Report.checks,
  });

  const rf2 = await generator.generateRegistrationForm(brief2);
  const rf2Report = validateAssetCompliance({
    type: "registration_form",
    channel: "registration_form",
    content: rf2,
  });
  await Asset.create({
    campaignId: reviewCampaign._id,
    type: "registration_form",
    channel: "registration_form",
    label: "Event Registration Form",
    content: rf2,
    generatorProvider: "template",
    approvalStatus: "PENDING",
    validationErrors: [],
    validationChecks: rf2Report.checks,
  });

  await AuditLog.insertMany([
    {
      userId: marketingUser._id,
      userName: marketingUser.name,
      userRole: marketingUser.role,
      action: "CAMPAIGN_CREATED",
      campaignId: liveCampaign._id,
      details: `Created campaign "${brief1.eventTitle}" with $${brief1.paidBudget.toLocaleString()} paid budget.`,
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 80),
    },
    {
      userId: marketingUser._id,
      userName: marketingUser.name,
      userRole: marketingUser.role,
      action: "PLAN_APPROVED",
      campaignId: liveCampaign._id,
      details: `Approved 6-channel campaign plan estimating ${sum1.totalEstimatedRegistrations} registrations.`,
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 72),
    },
    {
      userId: marketingUser._id,
      userName: marketingUser.name,
      userRole: marketingUser.role,
      action: "CAMPAIGN_LAUNCHED",
      campaignId: liveCampaign._id,
      details: `Simulated launch across ${sum1.selectedChannels.length} channels.`,
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 18),
    },
    {
      userId: marketingUser._id,
      userName: marketingUser.name,
      userRole: marketingUser.role,
      action: "CAMPAIGN_CREATED",
      campaignId: reviewCampaign._id,
      details: `Created campaign "${brief2.eventTitle}" with $${brief2.paidBudget.toLocaleString()} paid budget.`,
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 10),
    },
    {
      userId: marketingUser._id,
      userName: marketingUser.name,
      userRole: marketingUser.role,
      action: "PLAN_APPROVED",
      campaignId: reviewCampaign._id,
      details: `Approved ${sum2.selectedChannels.length}-channel campaign plan estimating ${sum2.totalEstimatedRegistrations} registrations.`,
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8),
    },
  ]);

  return { createdCampaigns: 2 };
}
