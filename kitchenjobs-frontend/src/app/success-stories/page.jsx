"use client";

import Link from "next/link";
import { useLanguage } from "@/i18n/useLanguage";
import {
  ArrowRight,
  BriefcaseBusiness,
  FileText,
  Search,
  UserRoundCheck,
} from "lucide-react";

export default function PlatformGuidePage() {
  const { t, localeHref } = useLanguage();
  const candidateSteps = [
    {icon: UserRoundCheck, title: t("guideFocusedProfile"), description: t("guideFocusedProfileText")},
    {icon: Search, title: t("guideRelevantOpenings"), description: t("guideRelevantOpeningsText")},
    {icon: FileText, title: t("guideTrackProgress"), description: t("guideTrackProgressText")},
  ];
  return (
    <main className="min-h-screen bg-[#FFFBF7] text-slate-950">
      <section className="border-b border-orange-100 bg-[#FFF7ED]">
        <div className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-orange-600">
            {t("platformGuide")}
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-black tracking-tight md:text-5xl">
            {t("platformGuideTitle")}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
            {t("platformGuideDescription")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          {candidateSteps.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                <Icon size={22} />
              </span>
              <h2 className="mt-5 text-xl font-black">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-5 pb-20 md:grid-cols-2 lg:px-8">
        <div className="rounded-3xl bg-slate-950 p-8 text-white">
          <Search className="text-orange-400" size={30} />
          <h2 className="mt-5 text-2xl font-black">{t("forCandidates")}</h2>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            {t("platformCandidatesText")}
          </p>
          <Link href={localeHref("/jobs")} className="mt-6 inline-flex items-center gap-2 font-black text-orange-400">
            {t("browseJobs")} <ArrowRight size={16} />
          </Link>
        </div>
        <div className="rounded-3xl border border-orange-100 bg-white p-8">
          <BriefcaseBusiness className="text-orange-600" size={30} />
          <h2 className="mt-5 text-2xl font-black">{t("forEmployers")}</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            {t("platformEmployersText")}
          </p>
          <Link href="/recruiter" className="mt-6 inline-flex items-center gap-2 font-black text-orange-600">
            {t("exploreRecruiterTools")} <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
