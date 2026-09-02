"use client";

import Image from "next/image";
import Link from "next/link";
import {
  BriefcaseBusiness,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

const FEATURES = [
  {
    icon: BriefcaseBusiness,
    titleKey: "kitchenWorkFocused",
    descriptionKey: "kitchenWorkFocusedDescription",
  },
  {
    icon: ShieldCheck,
    titleKey: "verifiedEmployers",
    descriptionKey: "verifiedEmployersDescription",
  },
];

const BENEFITS = ["professionalProfileBenefit", "reviewedJobsBenefit", "easyApplicationsBenefit", "employerDiscoveryBenefit"];

export default function WhyKitchenJobs() {
  const { localeHref, t } = useLanguage();
  return (
    <section className="kj-section">
      <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

      <div className="kj-container relative">
        <div className="grid items-center gap-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="relative">
            <div className="absolute inset-6 rounded-[40px] bg-orange-100/50 blur-3xl" />

            <div className="kj-card relative overflow-hidden bg-orange-50/40 p-4 shadow-[0_25px_80px_rgba(15,23,42,0.10)]">
              <Image
                src="/images/why-kitchenjobs.webp"
                alt={t("careerSupportAlt")}
                width={1200}
                height={900}
                sizes="(max-width: 1024px) 92vw, 560px"
                className="mx-auto h-auto w-full max-w-[720px] rounded-[28px] object-contain"
                loading="lazy"
              />
            </div>
          </div>

          <div className="max-w-xl">
            <span className="kj-eyebrow">{t("whyKitchenJobs")}</span>

            <h2 className="kj-heading mt-6 text-3xl leading-tight">
              {t("buildKitchenCareer")}
              <span className="kj-accent block">{t("withRightEmployers")}</span>
            </h2>

            <p className="kj-body mt-5 text-base">
              {t("whyKitchenJobsDescription")}
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((item) => (
                <FeatureCard key={item.titleKey} icon={item.icon} title={t(item.titleKey)} description={t(item.descriptionKey)} />
              ))}
            </div>

            <div className="mt-7 grid gap-3">
              {BENEFITS.map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle2 size={18} className="shrink-0 text-orange-500" />
                  <p className="body-font text-sm font-semibold text-gray-600">
                    {t(item)}
                  </p>
                </div>
              ))}
            </div>

            <Link href={localeHref("/register")} className="kj-button-primary mt-8">
              {t("createFreeProfile")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="kj-card-interactive p-5">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
        <Icon size={21} />
      </div>
      <h3 className="kj-heading text-base">{title}</h3>
      <p className="body-font mt-2 text-sm leading-6 text-gray-500">
        {description}
      </p>
    </div>
  );
}
