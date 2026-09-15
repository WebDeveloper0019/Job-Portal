"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CompanyCard from "./CompanyCard";
import { SectionHeader } from "@/components/ui/kitchen";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";

export default function TopHiringCompanies() {
  const { language, localeHref, t } = useLanguage();
  const [companies, setCompanies] = useState([]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const response = await apiFetch(`/companies?activelyHiring=true&limit=6&language=${encodeURIComponent(language)}`);
        const result = await readApiJson(response, t("companiesLoadError"));
        if (active) setCompanies((result.data?.companies || []).map((company) => {
          const activeJobs = Number(company.metrics?.activeJobsCount || 0);
          return {
            id: company.id,
            name: company.name,
            slug: company.slug,
            industry: company.industry,
            jobs: activeJobs,
            location: company.headquarters?.city || "India",
            rating: company.metrics?.reviewsCount
              ? Number(company.metrics.rating || 0).toFixed(1)
              : null,
            verified: company.verified === true,
            activelyHiring: activeJobs > 0,
            image: company.logo || "",
            logo: company.name?.charAt(0) || "C",
          };
        }));
      } catch {
        if (active) setCompanies([]);
      }
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [language, t]);

  return (
    <section className="kj-section-soft">
      <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

      <div className="kj-container relative">
        <div className="mb-14">
          <SectionHeader
            eyebrow={t("topEmployers")}
            title={t("hospitalityBrands")}
            accent={t("hiringRightNow")}
            description={t("topEmployersDescription")}
            action={
              <Link href={localeHref("/companies")} className="kj-button-secondary w-fit px-5">
                {t("viewAllCompanies")} →
              </Link>
            }
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((company) => (
            <CompanyCard key={company.id} company={company} />
          ))}
        </div>
        {!companies.length ? <div className="rounded-2xl border border-dashed border-orange-200 bg-white p-8 text-center text-sm font-semibold text-gray-500">{t("activeCompaniesHere")}</div> : null}
      </div>
    </section>
  );
}
