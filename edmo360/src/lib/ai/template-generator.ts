import { formatDate } from "../utils";
import type {
  ChannelAdContent,
  ChannelKey,
  EventBrief,
  LandingPageContent,
  RegistrationFormContent,
} from "../types";
import type { TextGenerator } from "./types";

function clampText(text: string, maxLength: number): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace > maxLength * 0.5) {
    return sliced.slice(0, lastSpace).trim();
  }
  return sliced.trim();
}

function shortProgramName(program: string): string {
  const trimmed = program.trim();
  if (trimmed.length <= 16) return trimmed;
  const words = trimmed.split(/\s+/);
  if (words.length >= 2 && words[0].length + words[1].length + 1 <= 16) {
    return `${words[0]} ${words[1]}`;
  }
  return clampText(trimmed, 16);
}

export class TemplateGenerator implements TextGenerator {
  readonly provider = "template" as const;

  async generateChannelAd(
    brief: EventBrief,
    channel: ChannelKey,
    targetAudience: string,
    variation = 0
  ): Promise<ChannelAdContent> {
    const v = Math.abs(variation) % 3;
    const formattedDate = formatDate(brief.eventDate);
    const shortProg = shortProgramName(brief.academicProgram);
    const eventLower = brief.eventType.toLowerCase();

    switch (channel) {
      case "google_search": {
        // Strictly <= 30 chars for headline and <= 90 chars for description.
        const headlines = [
          `${shortProg} Info Event`,
          `Explore ${shortProg}`,
          `Join ${shortProg} Event`,
        ];
        const descriptions = [
          `Join Connected University on ${formattedDate} for our ${eventLower}. Meet faculty & ask questions.`,
          `Discover our ${shortProg} ${eventLower} on ${formattedDate}. Learn admissions timelines. Register.`,
          `Attend our ${shortProg} ${eventLower} at Connected University. Live faculty Q&A. Save your seat.`,
        ];
        const ctas = ["Register Now", "Save Your Seat", "Reserve Spot"];
        return {
          headline: clampText(headlines[v], 30),
          description: clampText(descriptions[v], 90),
          cta: ctas[v],
          audienceMessaging: `Tailored for ${targetAudience}: concise, high-intent search messaging highlighting ${brief.academicProgram} faculty insights, flexible formats, and transparent admissions guidance—no hype or unsupported claims.`,
        };
      }

      case "meta_ads": {
        const headlines = [
          `Discover ${brief.academicProgram} at Connected University`,
          `Your Next Chapter Starts at Our ${brief.eventType}`,
          `Meet Faculty & Explore ${brief.academicProgram}`,
        ];
        const descriptions = [
          `Curious about ${brief.academicProgram}? Join ${brief.eventTitle} on ${formattedDate} at ${brief.eventTime} ${brief.timezone}. Hear directly from faculty, explore curriculum highlights, and get practical admissions guidance.`,
          `Step inside Connected University during ${brief.eventTitle}. Connect with program advisors, preview student projects, and learn how to prepare a strong application on ${formattedDate}.`,
          `Planning your academic future? Attend our live ${eventLower} for ${brief.academicProgram} on ${formattedDate}. Ask questions in real time and explore campus resources designed for your goals.`,
        ];
        const ctas = ["Register Free", "Save Your Spot", "RSVP Today"];
        return {
          headline: headlines[v],
          description: descriptions[v],
          cta: ctas[v],
          audienceMessaging: `Built for ${targetAudience} scrolling Instagram & Facebook: visual storytelling focused on community, real faculty interaction, and clear event date/time details.`,
        };
      }

      case "linkedin_ads": {
        const headlines = [
          `Advance Your Knowledge in ${brief.academicProgram}`,
          `${brief.academicProgram} ${brief.eventType}: Live Admissions Session`,
          `Connect With Connected University Faculty on ${formattedDate}`,
        ];
        const descriptions = [
          `Designed for ambitious learners evaluating ${brief.academicProgram}. Join ${brief.eventTitle} on ${formattedDate} (${brief.eventTime} ${brief.timezone}) to review curriculum outcomes, cohort structure, and application milestones.`,
          `Hear how Connected University structures ${brief.academicProgram} for real-world impact. Attend our upcoming ${eventLower} to meet faculty leads and explore tuition planning options.`,
          `Take a closer look at our ${brief.academicProgram} curriculum and admissions process during ${brief.eventTitle}. Live Q&A with faculty and advisors included.`,
        ];
        const ctas = ["Register on Event Page", "Reserve Your Seat", "Request Event Invite"];
        return {
          headline: headlines[v],
          description: descriptions[v],
          cta: ctas[v],
          audienceMessaging: `Positioned for ${targetAudience} on LinkedIn: professional, evidence-based tone emphasizing curriculum depth, academic flexibility, and direct access to admissions advisors.`,
        };
      }

      case "retargeting": {
        const headlines = [
          `Still Exploring ${brief.academicProgram}?`,
          `Seats Open for ${brief.eventTitle}`,
          `Finish Your RSVP for Our ${brief.eventType}`,
        ];
        const descriptions = [
          `You recently explored ${brief.academicProgram} at Connected University. Complete your registration for ${brief.eventTitle} on ${formattedDate} and get your admissions questions answered live.`,
          `Don't miss our upcoming ${eventLower} on ${formattedDate} at ${brief.eventTime} ${brief.timezone}. Get faculty insights, curriculum walkthroughs, and application tips in one session.`,
          `Ready for the next step? Save your spot for ${brief.eventTitle} before registration closes and receive calendar reminders plus a pre-event guide.`,
        ];
        const ctas = ["Complete Registration", "Claim Your Seat", "Join Live Session"];
        return {
          headline: headlines[v],
          description: descriptions[v],
          cta: ctas[v],
          audienceMessaging: `Warm-audience reminder for ${targetAudience}: acknowledges prior program interest, reduces friction, and highlights immediate event value without pressure tactics.`,
        };
      }

      case "organic_social": {
        const headlines = [
          `Join Us: ${brief.eventTitle}`,
          `Inside ${brief.academicProgram} — Live ${brief.eventType}`,
          `Mark Your Calendar for ${formattedDate}!`,
        ];
        const descriptions = [
          `We're hosting ${brief.eventTitle} on ${formattedDate} at ${brief.eventTime} ${brief.timezone}! Drop your questions about ${brief.academicProgram}, meet Connected University faculty, and connect with fellow prospective students.`,
          `Ever wondered what studying ${brief.academicProgram} at Connected University really looks like? Join our upcoming ${eventLower} for a candid look at courses, support services, and admissions tips.`,
          `Countdown is on! Register for our ${brief.academicProgram} ${eventLower} to chat with advisors, hear student perspectives, and map out your application timeline.`,
        ];
        const ctas = ["Link in Bio to RSVP", "Register Today", "Share With a Friend"];
        return {
          headline: headlines[v],
          description: descriptions[v],
          cta: ctas[v],
          audienceMessaging: `Community-first copy for ${targetAudience}: approachable, conversational voice encouraging comments, shares, and peer referrals across Connected University channels.`,
        };
      }

      case "email_marketing": {
        const headlines = [
          `You're Invited: ${brief.eventTitle}`,
          `Explore ${brief.academicProgram} With Connected University`,
          `Reminder: ${brief.eventType} on ${formattedDate}`,
        ];
        const descriptions = [
          `Hello! Because you expressed interest in ${brief.academicProgram}, we'd love to invite you to ${brief.eventTitle} on ${formattedDate} at ${brief.eventTime} ${brief.timezone}. You'll meet faculty, review program requirements, and have time for live Q&A with our admissions team.`,
          `Learn how Connected University supports ${brief.academicProgram} students from inquiry to graduation. Save your seat for our ${eventLower} on ${formattedDate} and receive our downloadable event checklist upon registering.`,
          `Planning your next academic move? Join our admissions advisors and faculty leads for ${brief.eventTitle}. Reserve your spot today to receive your direct session link and agenda.`,
        ];
        const ctas = ["Confirm My Seat", "RSVP Now", "Save My Spot"];
        return {
          headline: headlines[v],
          description: descriptions[v],
          cta: ctas[v],
          audienceMessaging: `Direct CRM invitation for opted-in ${targetAudience}: personalized, clear agenda expectations, and transparent admissions guidance with unsubscribe compliance.`,
        };
      }
    }
  }

  async generateLandingPage(
    brief: EventBrief,
    variation = 0
  ): Promise<LandingPageContent> {
    const v = Math.abs(variation) % 3;
    const formattedDate = formatDate(brief.eventDate);
    const heroHeadlines = [
      `${brief.eventTitle}`,
      `Explore ${brief.academicProgram} at Connected University`,
      `Your Inside Look at ${brief.academicProgram}`,
    ];
    const heroSubheadlines = [
      `Join Connected University for an interactive ${brief.eventType.toLowerCase()} designed for ${brief.targetAudience}. Meet faculty, discover curriculum details, and get clear answers on admissions.`,
      `Connect directly with program faculty and admissions advisors to see how ${brief.academicProgram} fits your academic goals and schedule.`,
      `Reserve your seat for ${brief.eventTitle} on ${formattedDate} and leave with an actionable roadmap for your application journey.`,
    ];

    return {
      heroHeadline: heroHeadlines[v],
      heroSubheadline: heroSubheadlines[v],
      eventDetails: `Event Type: ${brief.eventType} | Program: ${brief.academicProgram} | Date: ${formattedDate} | Time: ${brief.eventTime} ${brief.timezone} | Host: Connected University Office of Admissions`,
      benefits: [
        `Live walkthrough of the ${brief.academicProgram} curriculum, learning format, and key milestones`,
        "Direct Q&A session with Connected University faculty and admissions advisors",
        "Practical guidance on application requirements, deadlines, and preparation tips",
        "Overview of student support services, advising resources, and financial aid review timelines",
      ],
      ctaText: v === 1 ? "Save Your Spot Today" : "Register for Free",
    };
  }

  async generateRegistrationForm(
    brief: EventBrief,
    variation = 0
  ): Promise<RegistrationFormContent> {
    const v = Math.abs(variation) % 2;
    return {
      title:
        v === 0
          ? `Register for ${brief.eventTitle}`
          : `Save Your Seat: ${brief.academicProgram} ${brief.eventType}`,
      description: `Complete the form below to receive your Connected University event details, calendar invite, and preparation resources for ${formatDate(brief.eventDate)}.`,
      fields: [
        {
          name: "fullName",
          label: "Full Name",
          type: "text",
          required: true,
          placeholder: "Jordan Taylor",
        },
        {
          name: "email",
          label: "Email Address",
          type: "email",
          required: true,
          placeholder: "jordan.taylor@example.edu",
        },
        {
          name: "phone",
          label: "Phone Number",
          type: "tel",
          required: false,
          placeholder: "(555) 234-5678",
        },
        {
          name: "academicInterest",
          label: "Academic Interest",
          type: "select",
          required: true,
          placeholder: brief.academicProgram,
        },
        {
          name: "emailConsent",
          label: "Email Communication Consent",
          type: "checkbox",
          required: true,
        },
      ],
      emailConsentRequired: true,
      emailConsentLabel:
        "I agree to receive email communications from Connected University regarding this event, admissions updates, and related academic program information. I can unsubscribe at any time.",
      submitText: "Complete Registration",
    };
  }
}
