"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/i18n/useLanguage";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChefHat,
  ClipboardCheck,
  Clock,
  FileCheck,
  Filter,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UsersRound,
  Zap,
} from "lucide-react";

export default function HiringSolutionsPage() {
  const { t, localeHref } = useLanguage();
  const seo = useTranslations("seo.hiring-solutions");
  const solutions = [
    {
      icon: BriefcaseBusiness,
      title: t("hiringJobPosting"),
      desc: t("hiringJobPostingText"),
    },
    {
      icon: Search,
      title: t("hiringCandidateSearch"),
      desc: t("hiringCandidateSearchText"),
    },
    {
      icon: Filter,
      title: t("hiringSmartShortlisting"),
      desc: t("hiringSmartShortlistingText"),
    },
    {
      icon: ShieldCheck,
      title: t("hiringVerifiedHiring"),
      desc: t("hiringVerifiedHiringText"),
    },
  ];

  const benefits = [
    [t("hiringHospitalityFocused"), t("hiringHospitalityFocusedText")],
    [t("hiringFasterApplications"), t("hiringFasterApplicationsText")],
    [t("hiringBetterMatching"), t("hiringBetterMatchingText")],
    [t("hiringEmployerDashboard"), t("hiringEmployerDashboardText")],
  ];

  const steps = [
    ["01", t("hiringCreateAccount"), t("hiringCreateAccountText")],
    ["02", t("hiringPostJob"), t("hiringPostJobText")],
    ["03", t("hiringReviewCandidates"), t("hiringReviewCandidatesText")],
    ["04", t("hiringHireFaster"), t("hiringHireFasterText")],
  ];

  const plans = [
    {
      name: t("hiringStarterPlan"),
      desc: t("hiringStarterPlanText"),
      features: [t("hiringBasicPosting"), t("hiringCandidateApplications"), t("hiringEmployerProfile"), t("hiringEmailSupport")],
    },
    {
      name: t("hiringGrowthPlan"),
      desc: t("hiringGrowthPlanText"),
      features: [t("hiringCandidateApplications"), t("hiringSmartShortlisting"), t("hiringFasterApplications"), t("hiringApplicationManagement")],
    },
    {
      name: t("hiringEnterprisePlan"),
      desc: t("hiringEnterprisePlanText"),
      features: [t("hiringBulkSupport"), t("hiringPriorityVisibility"), t("hiringEmployerProfile"), t("hiringDedicatedSupport")],
    },
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              <Sparkles size={16} />
              {t("hiringSolutions")}
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {t("hireReliableTalent")} {" "}
              <span className="text-[#F97316]">{t("hiringIndia")}</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              {t("hiringHeroText")}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/recruiter/register"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                {t("startHiring")} <ArrowRight size={16} />
              </Link>

              <Link
                href={localeHref("/contact-sales")}
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                {t("talkToSales")}
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#111827] p-7 text-white">
              <UsersRound className="text-[#F97316]" size={42} />

              <h2 className="heading-font mt-6 text-2xl font-extrabold">
                {t("builtForHiringTeams")}
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-300">
                {t("builtForHiringTeamsText")}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {[t("chefs"), t("cooks"), t("bakers"), t("hotelStaff")].map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="grid gap-5 md:grid-cols-4">
          {[
            [t("post"), t("hospitalityJobs")],
            [t("manage"), t("candidateProfiles")],
            [t("track"), t("applications")],
            [t("manage"), t("hiringWorkflows")],
          ].map(([value, label]) => (
            <div
              key={label}
              className="rounded-3xl border border-orange-100 bg-white p-6 text-center shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
            >
              <h3 className="heading-font text-3xl font-extrabold text-[#F97316]">
                {value}
              </h3>
              <p className="mt-2 text-sm text-gray-500">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("solutions")}
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("everythingEmployersNeed")}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {solutions.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                  <Icon size={24} />
                </div>

                <h3 className="heading-font mt-6 text-xl font-bold">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[0.9fr_1.1fr] md:items-center lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <Zap className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              {t("whyKitchenJobsHiring")}
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              {t("whyKitchenJobsHiringText")}
            </p>

            <Link
              href="/recruiter/jobs/new"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("postAJob")} <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid gap-5">
            {benefits.map(([title, desc]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              >
                <h3 className="heading-font text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("hiringProcess")}
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("simpleHiringProcess")}
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-4">
          {steps.map(([num, title, desc]) => (
            <div
              key={title}
              className="group rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white shadow-lg shadow-orange-200">
                {num}
              </div>

              <h3 className="heading-font mt-5 text-xl font-bold">{title}</h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="text-center">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              {t("hiringPlans")}
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              {t("flexibleHiringOptions")}
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className="group rounded-[2rem] border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <h3 className="heading-font text-2xl font-extrabold">
                  {plan.name}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {plan.desc}
                </p>

                <div className="mt-6 space-y-3">
                  {plan.features.map((feature) => (
                    <div
                      key={feature}
                      className="flex items-center gap-3 text-sm font-semibold text-gray-700"
                    >
                      <BadgeCheck size={18} className="text-[#F97316]" />
                      {feature}
                    </div>
                  ))}
                </div>

                <Link
                  href={localeHref("/pricing")}
                  className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-5 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-100"
                >
                  {t("hiringViewPricing")} <ArrowRight size={16} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: ChefHat,
              title: t("hiringKitchenRoles"),
              text: t("hiringKitchenRolesText"),
            },
            {
              icon: Building2,
              title: t("hiringHospitalityTeams"),
              text: t("hiringHospitalityTeamsText"),
            },
            {
              icon: FileCheck,
              title: t("hiringVerifiedCompanies"),
              text: t("hiringVerifiedCompaniesText"),
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="rounded-[2rem] border border-orange-100 bg-white p-7 shadow-[0_20px_60px_rgba(249,115,22,0.08)] transition-all duration-300 hover:-translate-y-3 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <Icon className="text-[#F97316]" size={36} />

                <h3 className="heading-font mt-5 text-2xl font-extrabold">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {item.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-8">
        <h2 className="heading-font text-3xl font-extrabold md:text-4xl">{seo("faqTitle")}</h2>
        <div className="mt-7 space-y-3">
          {["post", "verify", "price", "hire"].map((key) => (
            <details key={key} className="group rounded-2xl border border-orange-100 bg-white px-5 py-4 shadow-sm">
              <summary className="cursor-pointer text-sm font-black text-slate-900">{seo(`${key}Question`)}</summary>
              <p className="mt-3 border-t border-orange-100 pt-3 text-sm leading-6 text-slate-600">{seo(`${key}Answer`)}</p>
            </details>
          ))}
        </div>
        <Link href={localeHref("/employer-guide")} className="mt-6 inline-flex text-sm font-bold text-orange-600">{t("employerGuide")}</Link>
      </section>

      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("readyToHireTalent")}
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("readyToHireTalentText")}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/recruiter/register"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("startHiring")}
            </Link>

            <Link
              href={localeHref("/contact-sales")}
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("contactSales")}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
