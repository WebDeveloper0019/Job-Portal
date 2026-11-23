"use client";

import Link from "next/link";
import CompanyLogo from "@/components/company/CompanyLogo";
import { ArrowRight, BriefcaseBusiness, Clock3, MapPin } from "lucide-react";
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
        <div className="rounded-[32px] border border-orange-100 bg-white p-7 text-center shadow-sm sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
            <BriefcaseBusiness size={26} />
          </span>
          {archived ? <><span className="mt-5 inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-black uppercase tracking-wide text-red-700">{t("applicationsClosed")}</span><h1 className="heading-font mt-4 text-3xl font-bold text-[#1F2937]">{translateOpportunityText(archived.title, language)}</h1><p className="mt-2 text-sm font-semibold text-gray-700">{archived.company}{archived.location ? ` · ${translateOpportunityText(archived.location, language)}` : ""}</p></> : <h1 className="heading-font mt-5 text-3xl font-bold text-[#1F2937]">{t("opportunityExpired", { opportunity: noun })}</h1>}
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-gray-500">
            {archived ? t("archivedOpportunityText", { date: closedDate || t("recently") }) : t("opportunityExpiredText")}
          </p>
          <Link
            href={localeHref(listingHref)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
          >
            {t(isInternship ? "browseAllInternships" : "browseAllJobs")}
            <ArrowRight size={17} />
          </Link>
          {archived ? <p className="mt-4 text-xs font-semibold text-gray-500">{t("archivedOpportunitySafety")}</p> : null}
        </div>

        {similar.length > 0 && (
          <section className="mt-10">
            <h2 className="heading-font text-2xl font-bold text-[#1F2937]">
              {t(isInternship ? "similarInternships" : "similarJobs")}
            </h2>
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
