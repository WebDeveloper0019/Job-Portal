"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  ChefHat,
  MapPin,
  Search,
  UserRound,
} from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { translateEasyProfileOption } from "@/lib/easyProfileOptionTranslation";

const popularTags = ["Chef", "Sous Chef", "Commis Chef", "Cook", "Baker"];

export default function HeroSection() {
  const { language, localeHref, t } = useLanguage();
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-orange-50 via-white to-white">
      <div className="kj-glow-orange right-0 top-0 h-[500px] w-[500px]" />

      <div className="kj-container relative py-14 md:py-20 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <div className="kj-eyebrow mb-6">
              <ChefHat size={16} />
              {t("platformEyebrow")}
            </div>

            <p aria-hidden="true" className="kj-heading text-4xl leading-tight sm:text-5xl xl:text-6xl">
              {t("homeHeroTitlePrefix")} <span className="kj-accent">{t("homeHeroTitleAccent")}</span>
            </p>

            <p className="kj-body mt-6 max-w-xl text-lg">
              {t("homeHeroDescription")}
            </p>

            <form action={localeHref("/jobs")} className="kj-card mt-8 bg-white/80 p-4 shadow-xl backdrop-blur-xl">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="relative">
                  <span className="sr-only">{t("jobTitleOrSkill")}</span>
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    name="keyword"
                    placeholder={t("jobTitleOrSkill")}
                    className="kj-input pl-11"
                  />
                </label>

                <label className="relative">
                  <span className="sr-only">{t("location")}</span>
                  <MapPin
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    name="location"
                    placeholder={t("location")}
                    className="kj-input pl-11"
                  />
                </label>

                <button type="submit" className="kj-button-primary h-14">
                  {t("searchJobs")}
                </button>
              </div>
            </form>

            <div className="mt-8">
              <p className="body-font mb-3 text-sm text-gray-500">
                {t("popularSearches")}
              </p>

              <div className="flex flex-wrap gap-3">
                {popularTags.map((tag) => (
                  <Link
                    key={tag}
                    href={localeHref(`/jobs?keyword=${encodeURIComponent(tag)}`)}
                    className="body-font rounded-full border bg-white px-4 py-2 text-sm transition hover:border-orange-300"
                  >
                    {translateEasyProfileOption(tag, language)}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link href={localeHref("/register")} className="kj-button-primary">
                <UserRound size={17} />
                {t("registerCandidate")}
              </Link>

              <Link href="/recruiter" className="kj-button-secondary">
                <Building2 size={17} />
                {t("hireTalent")}
              </Link>
            </div>
          </div>

          <div className="relative flex justify-center">
            <Image
              src="/images/hero-chef.png"
              alt={t("heroChefAlt")}
              width={1200}
              height={1400}
              priority
              sizes="(max-width: 640px) 92vw, (max-width: 1024px) 55vw, 650px"
              className="h-auto w-full max-w-[650px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
