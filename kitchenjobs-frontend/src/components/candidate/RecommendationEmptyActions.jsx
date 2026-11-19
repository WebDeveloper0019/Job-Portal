"use client";

import Link from "next/link";
import { Bell, Search, SlidersHorizontal } from "lucide-react";

export default function RecommendationEmptyActions({ internships = false, t, localeHref }) {
  const browseHref = internships ? "/internships" : "/jobs";
  return (
    <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/40 p-5 text-center">
      <h3 className="font-black text-slate-900">{internships ? t("noRecommendedInternships") : t("noRecommendedJobs")}</h3>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">{t("recommendationEmptyHelp")}</p>
      <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row sm:flex-wrap">
        <Link href={localeHref(browseHref)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-black text-white"><Search size={16} />{internships ? t("exploreInternships") : t("browseJobs")}</Link>
        <Link href={localeHref("/candidate/profile")} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 text-sm font-black text-orange-700"><SlidersHorizontal size={16} />{t("updateJobPreferences")}</Link>
        <Link href={localeHref("/candidate/job-alerts")} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-700"><Bell size={16} />{t("manageJobAlerts")}</Link>
      </div>
    </div>
  );
}

