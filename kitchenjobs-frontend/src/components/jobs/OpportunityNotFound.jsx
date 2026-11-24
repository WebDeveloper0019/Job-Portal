"use client";

import Link from "next/link";
import CompanyLogo from "@/components/company/CompanyLogo";
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Clock3, Compass, MapPin } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { translateOpportunityText } from "@/lib/opportunityTranslation";
import { getLocaleConfig } from "@/i18n/localeRegistry";

export default function OpportunityNotFound({
  type,
  archived = null,
  similar = [],
}) {
  const { t, language, localeHref } = useLanguage();
  const isInternship = type === "internship";
  const listingHref = isInternship ? "/internships" : "/jobs";
  const noun = isInternship ? t("internship") : t("job");
  const closedDateValue = archived?.closedAt || archived?.internshipDeadline || archived?.expiresAt;
  const closedDate = closedDateValue && Number.isFinite(Date.parse(closedDateValue))
    ? new Intl.DateTimeFormat(getLocaleConfig(language).tag, { day: "numeric", month: "long", year: "numeric" }).format(new Date(closedDateValue))
    : "";

  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className={`grid overflow-hidden rounded-[32px] border shadow-sm ${archived ? "border-slate-800 bg-[#152238] lg:grid-cols-[1.55fr_0.75fr]" : "border-orange-100 bg-white"}`}>
          <div className={`p-7 sm:p-10 ${archived ? "text-left" : "text-center"}`}>
            <span className={`grid h-14 w-14 place-items-center rounded-2xl ${archived ? "bg-white/10 text-orange-300" : "mx-auto bg-orange-50 text-[#F97316]"}`}>
              <BriefcaseBusiness size={26} />
            </span>
            {archived ? (
              <>
                <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-red-300/20 bg-red-400/10 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-red-200">
                  <Clock3 size={14} />
                  {t("applicationsClosed")}
                </span>
                <h1 className="heading-font mt-4 text-3xl font-bold text-white sm:text-4xl">
                  {translateOpportunityText(archived.title, language)}
                </h1>
                <p className="mt-2 text-sm font-semibold text-slate-200">
                  {archived.company}{archived.location ? ` · ${translateOpportunityText(archived.location, language)}` : ""}
                </p>
              </>
            ) : (
              <h1 className="heading-font mt-5 text-3xl font-bold text-[#1F2937]">{t("opportunityExpired", { opportunity: noun })}</h1>
            )}
            <p className={`mt-4 max-w-2xl text-sm leading-7 ${archived ? "text-slate-300" : "mx-auto text-gray-500"}`}>
              {archived ? t("archivedOpportunityText", { date: closedDate || t("recently") }) : t("opportunityExpiredText")}
            </p>
            <div className={`mt-7 flex flex-wrap gap-3 ${archived ? "justify-start" : "justify-center"}`}>
              {archived && similar.length > 0 ? (
                <a
                  href="#similar-opportunities"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-500"
                >
                  {t(isInternship ? "similarInternships" : "similarJobs")}
                  <ArrowRight size={17} />
                </a>
              ) : null}
              <Link
                href={localeHref(listingHref)}
                className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition ${archived ? "border border-white/20 bg-white/10 text-white hover:bg-white/15" : "bg-[#F97316] text-white shadow-lg shadow-orange-200 hover:bg-orange-600"}`}
              >
                {t(isInternship ? "browseAllInternships" : "browseAllJobs")}
                <Compass size={17} />
              </Link>
            </div>
          </div>

          {archived ? (
            <aside className="border-t border-white/10 bg-white/[0.06] p-7 sm:p-10 lg:border-l lg:border-t-0">
              <h2 className="heading-font text-xl font-bold text-white">{t("archivedNextTitle")}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">{t("archivedNextText")}</p>
              <ol className="mt-6 space-y-4">
                {["archivedNextStepOne", "archivedNextStepTwo", "archivedNextStepThree"].map((key) => (
                  <li key={key} className="flex gap-3 text-sm leading-6 text-slate-100">
                    <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-300" size={18} />
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ol>
            </aside>
          ) : null}
        </div>

        {similar.length > 0 && (
          <section id="similar-opportunities" className="mt-10 scroll-mt-24">
            <h2 className="heading-font text-2xl font-bold text-[#1F2937]">
              {t(isInternship ? "similarInternships" : "similarJobs")}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">{t("similarOpportunityHelp")}</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {similar.map((item) => (
                <Link
                  key={item.id}
                  href={localeHref(`${listingHref}/${item.slug}`)}
                  className="flex gap-4 rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-orange-200"
                >
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <CompanyLogo src={item.logo} name={item.company} sizes="56px" />
                  </span>
                  <span className="min-w-0">
                    <span className="heading-font block truncate text-base font-bold text-[#1F2937]">
                      {translateOpportunityText(item.title, language)}
                    </span>
                    <span className="mt-1 block truncate text-sm text-gray-600">
                      {item.company}
                    </span>
                    <span className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} />
                        {translateOpportunityText(item.location, language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={13} />
                        {translateOpportunityText(item.posted, language)}
                      </span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
