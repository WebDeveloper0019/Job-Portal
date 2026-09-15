import { getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChefHat,
  ClipboardCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UsersRound,
  XCircle,
} from "lucide-react";

export default async function EmployerGuidePage() {
  const t = await getTranslations("publicPages");
  const challenges = [
    {
      title: t("employer_guide_c0e5497cec"),
      desc: t("employer_guide_c768e626ba"),
    },
    {
      title: t("employer_guide_09d9ff850a"),
      desc: t("employer_guide_8a716c7ee4"),
    },
    {
      title: t("employer_guide_a8c58d380a"),
      desc: t("employer_guide_0f2f541415"),
    },
    {
      title: t("employer_guide_1a2fd6f64e"),
      desc: t("employer_guide_f4c8f71532"),
    },
  ];

  const hiringSteps = [
    [
      "01",
      t("employer_guide_a74b931ebf"),
      t("employer_guide_8d21b60059"),
    ],
    [
      "02",
      t("employer_guide_35670316cd"),
      t("employer_guide_dfc0dc612f"),
    ],
    [
      "03",
      t("employer_guide_3655dbaa76"),
      t("employer_guide_2450ce53f0"),
    ],
    [
      "04",
      t("employer_guide_bb965d47b6"),
      t("employer_guide_3d5a407f6f"),
    ],
  ];

  const mistakes = [
    t("employer_guide_71842c5ff9"),
    t("employer_guide_b3297a8cd9"),
    t("employer_guide_0796cddd77"),
    t("employer_guide_3783000201"),
    t("employer_guide_eacc3ea1c2"),
    t("employer_guide_e9ea287c71"),
  ];

  const checklist = [
    t("employer_guide_f08047637d"),
    t("employer_guide_902b713fe0"),
    t("employer_guide_6f92af2def"),
    t("employer_guide_5ece02ee46"),
    t("employer_guide_2448de7b22"),
    t("employer_guide_cafc668580"),
    t("employer_guide_1a472a33e7"),
    t("employer_guide_84bf26a735"),
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              <Sparkles size={16} />
              {t("employer_guide_bded1eeeb7")}</span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {t("employer_guide_9d90209dfb")}<span className="text-[#F97316]"> {t("employer_guide_1771b3724a")}</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              {t("employer_guide_c9e70673c2")}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/recruiter"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                {t("employer_guide_362f9728eb")}<ArrowRight size={16} />
              </Link>

              <Link
                href="/hiring-solutions"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316]"
              >
                {t("employer_guide_ec6e2ae285")}</Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_30px_90px_rgba(249,115,22,0.12)]">
            <Building2 className="text-[#F97316]" size={42} />

            <h2 className="heading-font mt-6 text-2xl font-extrabold">
              {t("employer_guide_ebe379893a")}</h2>

            <div className="mt-6 space-y-3">
              {[
                t("employer_guide_9fb889ca7b"),
                t("employer_guide_0beeae358e"),
                t("employer_guide_8965fed1f0"),
                t("employer_guide_ac4b608c47"),
                t("employer_guide_8898bf3ef2"),
                t("employer_guide_06b5298070"),
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-orange-50 px-4 py-3 text-sm font-semibold text-gray-700"
                >
                  <BadgeCheck size={17} className="text-[#F97316]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Hiring Challenges */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("employer_guide_49acb61e60")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("employer_guide_41c5063484")}</h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {challenges.map((item) => (
            <div
              key={item.title}
              className="rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-3 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <TrendingUp className="text-[#F97316]" size={28} />

              <h3 className="heading-font mt-5 text-xl font-bold">
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Hiring Process */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="text-center">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              {t("employer_guide_653af0d8e4")}</span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              {t("employer_guide_7ee4f0acda")}</h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {hiringSteps.map(([num, title, desc]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-3 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white">
                  {num}
                </div>

                <h3 className="heading-font mt-5 text-xl font-bold">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Checklist + Mistakes */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <ClipboardCheck className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              {t("employer_guide_88cb925527")}</h2>

            <div className="mt-6 space-y-3">
              {checklist.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-semibold"
                >
                  <CheckCircle2 size={18} className="text-[#F97316]" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <XCircle className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              {t("employer_guide_f4bb2ff6b1")}</h2>

            <div className="mt-6 space-y-3">
              {mistakes.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-semibold"
                >
                  <XCircle size={18} className="text-[#F97316]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Tips */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="rounded-[2rem] border border-orange-100 bg-white p-10 shadow-[0_25px_70px_rgba(249,115,22,0.08)]">
            <ShieldCheck className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              {t("employer_guide_28fb607832")}</h2>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {[
                t("employer_guide_5fd3c22772"),
                t("employer_guide_98d486ebee"),
                t("employer_guide_8c9820799c"),
                t("employer_guide_a954228516"),
                t("employer_guide_6c20417803"),
                t("employer_guide_61afca1df5"),
              ].map((tip) => (
                <div
                  key={tip}
                  className="rounded-2xl bg-[#FFFBF7] p-5 text-sm font-semibold text-gray-700"
                >
                  {tip}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={40} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("employer_guide_c97cf3ac24")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("employer_guide_b97d8674a0")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/recruiter"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("employer_guide_362f9728eb")}</Link>

            <Link
              href="/contact-sales"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("employer_guide_484aa05390")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
