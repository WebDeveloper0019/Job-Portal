"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  FileText,
  GraduationCap,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { CATEGORIES } from "@/constants/categories";
import { translateEasyProfileOption } from "@/lib/easyProfileOptionTranslation";
import { translateOpportunityText } from "@/lib/opportunityTranslation";
import { apiFetch } from "@/lib/apiClient";
import { useLanguage } from "@/i18n/useLanguage";

const resources = [
  { labelKey: "buildYourResume", href: "/resume-tips", icon: FileText },
  { labelKey: "careerAdvice", href: "/career-guide", icon: BookOpen },
  { labelKey: "interviewPreparation", href: "/interview-tips", icon: Sparkles },
];

const textValue = (value, fallback = "") => {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map((item) => textValue(item)).filter(Boolean).join(", ");
  return fallback;
};

export default function MobileHome({ howItWorks, trustAndFaq, initialJobs, initialInternships }) {
  const { language, localeHref, t } = useLanguage();
  const [jobs, setJobs] = useState(initialJobs?.slice(0, 5) || []);
  const [internships, setInternships] = useState(initialInternships || []);
  const [loading, setLoading] = useState(!initialJobs || !initialInternships);

  useEffect(() => {
    let active = true;
    const load = async (type) => {
      const query = new URLSearchParams({ limit: "5", sort: "latest", opportunityType: type, language });
      if (type === "internships") query.set("jobType", "internship");
      const response = await apiFetch(`/jobs?${query}`);
      const result = await response.json().catch(() => ({}));
      return response.ok ? result.data?.jobs || [] : [];
    };

    Promise.all([load("jobs"), load("internships")])
      .then(([jobRows, internshipRows]) => {
        if (active) {
          setJobs(jobRows);
          setInternships(internshipRows);
        }
      })
      .catch(() => {
        if (active) { setJobs([]); setInternships([]); }
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [language]);

  return (
    <div className="kj-mobile-page md:hidden">
      <section className="border-b border-orange-100 bg-gradient-to-b from-orange-50 via-orange-50/50 to-white py-6">
        <div className="kj-mobile-container">
          <p className="text-[11px] font-black uppercase leading-4 tracking-[0.13em] text-orange-600">
            {t("platformEyebrow")}
          </p>
          <p aria-hidden="true" className="mt-2.5 max-w-[22rem] text-[clamp(1.75rem,8.2vw,2.25rem)] font-black leading-[1.12] tracking-[-0.035em] text-slate-950">
            {t("homeHeroTitlePrefix")} <span className="text-orange-500">{t("homeHeroTitleAccent")}</span>
          </p>
          <p className="mt-2.5 text-[15px] leading-6 text-slate-600">
            {t("homeHeroDescription")}
          </p>

          <form action={localeHref("/jobs")} className="mt-5 grid gap-2.5 rounded-[20px] border border-orange-100 bg-white p-3 shadow-[0_12px_32px_rgba(15,23,42,0.07)]">
            <label className="relative block min-w-0">
              <span className="sr-only">{t("searchJobsCompaniesSkills")}</span>
              <Search aria-hidden="true" size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input name="keyword" placeholder={t("searchJobsCompaniesSkills")} className="h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100" />
            </label>
            <div className="grid min-w-0 gap-2.5 min-[360px]:grid-cols-[minmax(0,1fr)_7.25rem]">
              <label className="relative block min-w-0">
                <span className="sr-only">{t("location")}</span>
                <MapPin aria-hidden="true" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input name="location" placeholder={t("cityOrLocation")} className="h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100" />
              </label>
              <button className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-3 text-sm font-black text-white shadow-sm transition hover:bg-orange-600 active:scale-[0.98]">
                <Search aria-hidden="true" size={17} />
                {t("search")}
              </button>
            </div>
          </form>
        </div>
      </section>

      <MobileSection title={t("quickCategories")} action={t("viewAll")} href="/jobs">
        <div className="kj-mobile-rail flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1.5 scrollbar-hide">
          {CATEGORIES.map(({ title, href, icon: Icon }) => (
            <Link key={title} href={localeHref(href)} className="flex h-[108px] w-[112px] shrink-0 snap-start flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-3 text-center shadow-sm transition active:scale-[0.98]">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" size={19} /></span>
              <span className="mt-2 line-clamp-2 text-xs font-black leading-4 text-slate-800">{translateEasyProfileOption(title.replace(" Jobs", ""), language)}</span>
            </Link>
          ))}
        </div>
      </MobileSection>

      <MobileSection title={t("popularJobsNearYou")} action={t("viewAllJobs")} href="/jobs">
        <OpportunityRow items={jobs} loading={loading} type="job" />
      </MobileSection>

      <MobileSection title={t("internshipsForYou")} action={t("viewAll")} href="/internships" icon={GraduationCap}>
        <OpportunityRow items={internships} loading={loading} type="internship" />
      </MobileSection>

      {howItWorks}

      <MobileSection title={t("careerResources")}>
        <div className="grid gap-2.5">
          {resources.map(({ labelKey, href, icon: Icon }) => (
            <Link key={labelKey} href={localeHref(href)} className="flex min-h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm transition active:scale-[0.99]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" size={18} /></span>
              <span className="min-w-0 text-sm font-bold text-slate-800">{t(labelKey)}</span>
              <ChevronRight aria-hidden="true" size={18} className="ml-auto shrink-0 text-slate-400" />
            </Link>
          ))}
        </div>
      </MobileSection>

      {trustAndFaq}

      <section className="kj-mobile-section pt-2">
        <div className="kj-mobile-container">
          <div className="rounded-[22px] bg-slate-950 p-5 text-white shadow-[0_18px_40px_rgba(15,23,42,0.18)]">
            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-orange-300">{t("takeNextStep")}</p>
            <h2 className="mt-2.5 max-w-[19rem] text-xl font-black leading-7">{t("findWorkOrTraining")}</h2>
            <div className="mt-5 grid gap-2.5 min-[340px]:grid-cols-2">
              <Link href={localeHref("/jobs")} className="grid min-h-12 place-items-center rounded-xl bg-orange-500 px-3 text-center text-sm font-black transition hover:bg-orange-600 active:scale-[0.98]">{t("findJobs")}</Link>
              <Link href={localeHref("/internships")} className="grid min-h-12 place-items-center rounded-xl border border-white/25 bg-white/5 px-3 text-center text-sm font-black transition hover:bg-white/10 active:scale-[0.98]">{t("internships")}</Link>
            </div>
          </div>

          <Link href={localeHref("/hiring-solutions")} className="mt-4 flex min-h-[72px] items-center gap-3 rounded-[20px] border border-orange-200 bg-orange-50 px-4 py-3 shadow-sm transition active:scale-[0.99]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-orange-600 shadow-sm"><Building2 aria-hidden="true" size={21} /></span>
            <span className="min-w-0"><strong className="block text-sm font-black text-slate-950">{t("hiringKitchenTalent")}</strong><span className="mt-0.5 block text-xs leading-4 text-slate-600">{t("recruiterSolutions")}</span></span>
            <ArrowRight aria-hidden="true" size={19} className="ml-auto shrink-0 text-orange-600" />
          </Link>
        </div>
      </section>
    </div>
  );
}

function MobileSection({ title, action, href, icon: Icon, children }) {
  const { localeHref } = useLanguage();
  return (
    <section className="kj-mobile-section">
      <div className="kj-mobile-container">
        <div className="mb-3.5 flex min-h-11 items-center justify-between gap-3">
          <h2 className="flex min-w-0 items-center gap-2 text-[17px] font-black leading-6 text-slate-950">
            {Icon ? <Icon aria-hidden="true" size={19} className="shrink-0 text-orange-600" /> : null}
            <span>{title}</span>
          </h2>
          {action ? <Link href={localeHref(href)} className="flex min-h-11 shrink-0 items-center gap-0.5 rounded-lg px-1 text-xs font-black text-orange-600">{action}<ChevronRight aria-hidden="true" size={15} /></Link> : null}
        </div>
        {children}
      </div>
    </section>
  );
}

function OpportunityRow({ items, loading, type }) {
  const { t, localeHref } = useLanguage();
  if (loading) {
    return <div className="kj-mobile-rail flex gap-3 overflow-hidden">{[1, 2].map((item) => <div key={item} className="h-[184px] w-[min(82vw,320px)] shrink-0 animate-pulse rounded-2xl bg-slate-200" />)}</div>;
  }

  if (!items.length) {
    const isInternship = type === "internship";
    return <div className="grid min-h-40 place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-6 text-center"><div><BriefcaseBusiness aria-hidden="true" size={23} className="mx-auto text-slate-400" /><p className="mt-2 text-sm font-black text-slate-700">{t(isInternship ? "noInternshipsAvailableTitle" : "noJobsAvailableTitle")}</p><p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">{t(isInternship ? "noInternshipsAvailableDescription" : "noJobsAvailableDescription")}</p><div className="mt-4 flex flex-wrap justify-center gap-2"><Link href={localeHref(isInternship ? "/internships" : "/jobs")} className="rounded-xl bg-orange-500 px-3 py-2 text-xs font-black text-white">{t(isInternship ? "browseInternships" : "viewAllJobs")}</Link><Link href={localeHref("/register")} className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-black text-orange-700">{t("createFreeProfile")}</Link></div></div></div>;
  }

  return <div className="kj-mobile-rail flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1.5 scrollbar-hide">{items.map((item) => <CompactOpportunity key={item.id || item._id} item={item} type={type} />)}</div>;
}

function CompactOpportunity({ item, type }) {
  const { localeHref, t, language } = useLanguage();
  const href = localeHref(type === "internship" ? `/internships/${item.slug}` : `/jobs/${item.slug}`);
  const company = textValue(item.company || item.companyName, "Kitchen employer");
  const location = translateOpportunityText(textValue(item.location || item.city, "India"), language);
  const experience = translateOpportunityText(textValue(item.experience), language);
  const salary = translateOpportunityText(textValue(item.salary || item.stipend), language);

  return (
    <Link href={href} className="flex min-h-[184px] w-[min(82vw,320px)] shrink-0 snap-start flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition active:scale-[0.99]">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600">{type === "internship" ? <GraduationCap aria-hidden="true" size={19} /> : <BriefcaseBusiness aria-hidden="true" size={19} />}</span>
        <div className="min-w-0"><h3 className="line-clamp-2 text-[15px] font-black leading-5 text-slate-950">{textValue(item.title, "Kitchen opportunity")}</h3><p className="mt-1 truncate text-xs font-semibold text-slate-500">{company}</p></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-600">
        <span className="max-w-full truncate rounded-lg bg-slate-50 px-2 py-1.5">{location}</span>
        {experience ? <span className="rounded-lg bg-slate-50 px-2 py-1.5">{experience}</span> : null}
        {salary ? <span className="rounded-lg bg-slate-50 px-2 py-1.5">{salary}</span> : null}
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 pt-3"><span className="truncate text-[11px] text-slate-400">{translateOpportunityText(textValue(item.posted || item.postedAt, t("recentlyPosted")), language)}</span><span className="grid min-h-10 shrink-0 place-items-center rounded-xl bg-orange-500 px-3.5 text-xs font-black text-white">{t("view")}</span></div>
    </Link>
  );
}
