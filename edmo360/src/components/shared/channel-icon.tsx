import {
  Briefcase,
  ClipboardList,
  Globe,
  Mail,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChannelKey } from "@/lib/types";

export function ChannelIcon({
  channel,
  className,
}: {
  channel: ChannelKey | "landing_page" | "registration_form" | string;
  className?: string;
}) {
  const iconClass = cn("h-4 w-4", className);
  switch (channel) {
    case "meta_ads":
      return <Share2 className={iconClass} />;
    case "linkedin_ads":
      return <Briefcase className={iconClass} />;
    case "google_search":
      return <Search className={iconClass} />;
    case "retargeting":
      return <RefreshCw className={iconClass} />;
    case "organic_social":
      return <Sparkles className={iconClass} />;
    case "email_marketing":
      return <Mail className={iconClass} />;
    case "landing_page":
      return <Globe className={iconClass} />;
    case "registration_form":
      return <ClipboardList className={iconClass} />;
    default:
      return <Sparkles className={iconClass} />;
  }
}

export function channelBadgeColor(channel: string): string {
  switch (channel) {
    case "meta_ads":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "linkedin_ads":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "google_search":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "retargeting":
      return "bg-violet-50 text-violet-700 border-violet-200";
    case "organic_social":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "email_marketing":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "landing_page":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "registration_form":
      return "bg-teal-50 text-teal-700 border-teal-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}
