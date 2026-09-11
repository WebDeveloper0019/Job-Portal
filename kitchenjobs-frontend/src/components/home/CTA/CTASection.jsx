"use client";

import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Search,
} from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

export default function CTASection() {
  const { localeHref, t } = useLanguage();
  return (
    <section className="kj-section">
      <div className="kj-container">
        <div className="relative overflow-hidden rounded-[40px] bg-gradient-to-r from-orange-500 to-orange-600 p-8 text-white md:p-12 lg:p-16">
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/10 blur-3xl" />

          <div className="relative mx-auto max-w-4xl text-center">
            <span className="inline-flex rounded-full bg-white/15 px-4 py-2 text-sm font-medium backdrop-blur-md">
              {t("joinKitchenJobsToday")}
            </span>

            <h2 className="mt-6 text-4xl font-bold leading-tight md:text-5xl">
              {t("readyNextCareerStep")}
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-orange-100">
              {t("careerCtaDescription")}
            </p>

            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <Link
                href={localeHref("/jobs")}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-7 py-4 font-semibold text-orange-500 transition hover:bg-orange-50"
              >
                <Search size={18} />
                {t("findJobs")}
                <ArrowRight size={18} />
              </Link>

              <Link
                href="/recruiter/register"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-7 py-4 font-semibold backdrop-blur-md transition hover:bg-white/20"
              >
                <BriefcaseBusiness size={18} />
                {t("postAJob")}
                <ArrowRight size={18} />
              </Link>
            </div>

            <p className="mt-8 text-sm text-orange-100">
              {t("builtForIndiaKitchen")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
