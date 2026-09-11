"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

export default function Employers() {
  const { t, localeHref } = useLanguage();
  return (
    <section className="kj-container py-16">
      <div className="kj-card grid gap-8 overflow-hidden bg-gradient-to-br from-orange-50 via-white to-white p-8 lg:grid-cols-[1fr_360px] lg:p-10">
        <div>
          <div className="kj-eyebrow bg-white shadow-sm">
            <Building2 size={16} />
            {t("forRecruiters")}
          </div>

          <h2 className="kj-heading mt-5 text-3xl">
            {t("recruiterHomeTitle")}
          </h2>

          <p className="kj-body mt-4 max-w-2xl text-sm">
            {t("recruiterHomeDescription")}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/recruiter/register" className="kj-button-primary">
              {t("startHiring")}
              <ArrowRight size={16} />
            </Link>

            <Link href={localeHref("/contact-sales")} className="kj-button-secondary">
              {t("talkToSales")}
            </Link>
          </div>
        </div>

        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 rounded-[40px] bg-orange-100/40 blur-3xl" />

          <div className="kj-card relative overflow-hidden p-4 shadow-[0_25px_70px_rgba(249,115,22,0.12)]">
            <Image
              src="/images/recruiter-illustration.webp"
              alt={t("recruiterIllustrationAlt")}
              width={420}
              height={280}
              sizes="(max-width: 1024px) 280px, 360px"
              loading="lazy"
              className="h-auto w-full max-w-[420px] object-contain"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
