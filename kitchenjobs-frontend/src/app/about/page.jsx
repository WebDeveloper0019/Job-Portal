import { getTranslations } from "next-intl/server";
import {
  ChefHat,
  BriefcaseBusiness,
  UsersRound,
  ShieldCheck,
  Target,
  Sparkles,
  Building2,
  MapPin,
  Utensils,
  Coffee,
  CakeSlice,
  Hotel,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import PlatformSocialLinks from "@/components/common/PlatformSocialLinks";

export default async function AboutUsPage() {
  const t = await getTranslations("publicPages");
  const stats = [
    { icon: UsersRound, value: t("about_535e52e4a2"), label: t("about_743e748999") },
    { icon: Building2, value: t("about_4e414af41b"), label: t("about_dfce55275b") },
    { icon: BriefcaseBusiness, value: t("about_c253370554"), label: t("about_7270e67cfe") },
    { icon: MapPin, value: t("about_abd1492145"), label: t("about_669c863dd2") },
  ];

  const values = [
    {
      icon: ChefHat,
      title: t("about_e4e3555bfc"),
      desc: t("about_a7331b43bd"),
    },
    {
      icon: ShieldCheck,
      title: t("about_dfbb2a1666"),
      desc: t("about_62916c5efd"),
    },
    {
      icon: Target,
      title: t("about_2802e69da6"),
      desc: t("about_8318728d78"),
    },
  ];

  const categories = [
    { icon: ChefHat, title: t("about_8bf7d9132c") },
    { icon: Utensils, title: t("about_de5bc9d39d") },
    { icon: CakeSlice, title: t("about_51a28eb05d") },
    { icon: Hotel, title: t("about_c4c93a6924") },
    { icon: Coffee, title: t("about_f5937572d7") },
    { icon: Building2, title: t("about_378035a359") },
  ];

  return (
    <main className="body-font bg-white text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
              <Sparkles size={14} />
              {t("about_a2e227735c")}</span>
            
            
            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {t("about_7220b8c7b7")}{" "}
              <span className="text-[#F97316]">
                {t("about_2fe86e40df")}</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              {t("about_04b99691f0")}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                {t("about_3be0e96e4d")}<ArrowRight size={16} />
              </Link>

              <Link
                href="/recruiter/jobs/new"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                {t("about_7b7729f15e")}</Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="grid gap-4 sm:grid-cols-2">
               {stats.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="group relative overflow-hidden rounded-3xl border border-orange-100 bg-white
                     p-6 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.14)]"
                  >
                    <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r
                     from-orange-400 to-orange-500" />

                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]
                     transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                      <Icon size={21} />
                    </div>

                    <h3 className="heading-font mt-5 text-3xl font-extrabold">
                      {item.value}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">{item.label}</p>
                  </div>
                );
              })} 

              
            </div>
          </div>
        </div>
      </section>

      {/* Vision */}
      <section className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-5xl rounded-[2rem] border border-orange-100 bg-gradient-to-br from-[#FFF7ED] to-white p-8 text-center shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-12">
          <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
            {t("about_cd4903482c")}</span>

          <h2 className="heading-font mx-auto mt-6 max-w-3xl text-3xl font-extrabold tracking-tight md:text-4xl">
            {t("about_dad5aa19f2")}</h2>

          <p className="mx-auto mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            {t("about_0ff6cb17b2")}</p>
        </div>
      </section>

      {/* What We Do */}
      <section className="bg-[#FFFBF7] py-20">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="max-w-2xl">
            <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
              {t("about_97f1f68356")}</span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">
              {t("about_873b0f95cd")}</h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {values.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group rounded-3xl border border-orange-100 bg-white p-8 shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                    <Icon size={23} />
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
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
        <div className="text-center">
          <span className="rounded-full bg-orange-50 px-4 py-2 text-xs font-semibold text-[#F97316]">
            {t("about_9a04f9f5fd")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">
            {t("about_2dcbee139f")}</h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group flex items-center gap-4 rounded-3xl border border-orange-100 bg-white p-5 shadow-[0_10px_35px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                  <Icon size={21} />
                </div>

                <h3 className="heading-font font-bold">{item.title}</h3>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mission */}
      <section className="bg-[#FFFBF7] py-20">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)] transition-all duration-300 hover:-translate-y-2">
            <Target className="text-[#F97316]" size={36} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              {t("about_15071e06f8")}</h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              {t("about_05095502c9")}</p>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-gradient-to-br from-[#FFF7ED] to-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]">
            <h2 className="heading-font text-3xl font-extrabold">
              {t("about_12907a3e63")}</h2>

            <p className="mt-4 text-sm leading-7 text-gray-600">
              {t("about_62e90d4687")}</p>
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
        <div className="text-center">
          <span className="rounded-full bg-orange-50 px-4 py-2 text-xs font-semibold text-[#F97316]">
            {t("about_a8e2100913")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">
            {t("about_5aa8ceec05")}</h2>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            ["2026", t("about_a5e09a8e1a")],
            [t("about_e20821b54c"), t("about_07c23970f7")],
            [t("about_c33607debd"), t("about_b6ddbd1f3c")],
          ].map(([year, title]) => (
            <div
              key={title}
              className="group rounded-3xl border border-orange-100 bg-white p-7 shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white shadow-lg shadow-orange-200">
                {year === "2026" ? "01" : year === "Phase 1" ? "02" : "03"}
              </div>

              <p className="mt-5 text-sm font-bold text-[#F97316]">{year}</p>

              <h3 className="heading-font mt-2 text-xl font-bold">{title}</h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {year === "2026"
                  ? "Started with a clear mission to simplify hiring in the hospitality industry."
                  : year === "Phase 1"
                  ? "Job search, profile, resume, applications and saved jobs for candidates."
                  : "Recruiter dashboard, job posting, candidate search and application management."}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 pb-20 lg:px-8">
        <div className="mx-auto max-w-6xl rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
          <PlatformSocialLinks />
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)] transition-all duration-300 hover:scale-[1.01]">
          <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-semibold">
            {t("about_abf258c2a3")}</span>

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("about_4962f57e34")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("about_89044dfd54")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/jobs"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("about_545d4c22f7")}</Link>

            <Link
              href="/register"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("about_0dffe234b4")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
