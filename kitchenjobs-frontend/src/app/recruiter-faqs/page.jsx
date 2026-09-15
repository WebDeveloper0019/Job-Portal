import { getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ClipboardCheck,
  HelpCircle,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Target,
  UsersRound,
} from "lucide-react";

export default async function RecruiterFAQsPage() {
  const t = await getTranslations("publicPages");
  const faqs = [
    {
      question: t("recruiter_faqs_8c6b8b0e41"),
      answer:
        t("recruiter_faqs_328bc359b5"),
    },
    {
      question: t("recruiter_faqs_57920319f1"),
      answer:
        t("recruiter_faqs_d8b11701c1"),
    },
    {
      question: t("recruiter_faqs_f6f8ab74b1"),
      answer:
        t("recruiter_faqs_b016b76ad8"),
    },
    {
      question: t("recruiter_faqs_428e4d4087"),
      answer:
        t("recruiter_faqs_4467c7c144"),
    },
    {
      question: t("recruiter_faqs_df634d8462"),
      answer:
        t("recruiter_faqs_5b28182f8d"),
    },
    {
      question: t("recruiter_faqs_0812abb3b3"),
      answer:
        t("recruiter_faqs_d28794af1b"),
    },
    {
      question: t("recruiter_faqs_997abb2f1d"),
      answer:
        t("recruiter_faqs_dd965e3c2f"),
    },
    {
      question: t("recruiter_faqs_98d34c9587"),
      answer:
        t("recruiter_faqs_ac344ca3fb"),
    },
  ];

  const categories = [
    {
      icon: BriefcaseBusiness,
      title: t("recruiter_faqs_2f5ef937fa"),
      desc: t("recruiter_faqs_7a73adef87"),
    },
    {
      icon: UsersRound,
      title: t("recruiter_faqs_7bb05675a7"),
      desc: t("recruiter_faqs_a8f2d4eeb9"),
    },
    {
      icon: ShieldCheck,
      title: t("recruiter_faqs_7140f4f19d"),
      desc: t("recruiter_faqs_d4339c4538"),
    },
    {
      icon: ClipboardCheck,
      title: t("recruiter_faqs_98e33b0f31"),
      desc: t("recruiter_faqs_52447dfd2f"),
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
              {t("recruiter_faqs_381e78abb1")}</span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {t("recruiter_faqs_f66fb0d84e")}{" "}
              <span className="text-[#F97316]">{t("recruiter_faqs_d84b7baf47")}</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              {t("recruiter_faqs_2c7ad5c814")}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/recruiter"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                {t("recruiter_faqs_362f9728eb")}<ArrowRight size={16} />
              </Link>

              <Link
                href="/contact"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                {t("recruiter_faqs_f8d47b82e2")}</Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#111827] p-7 text-white">
              <HelpCircle className="text-[#F97316]" size={42} />

              <h2 className="heading-font mt-6 text-2xl font-extrabold">
                {t("recruiter_faqs_934560ad31")}</h2>

              <p className="mt-4 text-sm leading-7 text-gray-300">
                {t("recruiter_faqs_d9c54c2f02")}</p>

              <div className="mt-6 space-y-3">
                {[t("recruiter_faqs_f511963855"), t("recruiter_faqs_f7349a3e26"), t("recruiter_faqs_32ec04aa71")].map(
                  (item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold"
                    >
                      <BadgeCheck size={17} className="text-[#F97316]" />
                      {item}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="grid gap-5 md:grid-cols-4">
          {categories.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group rounded-3xl border border-orange-100 bg-white p-6 shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                  <Icon size={23} />
                </div>

                <h3 className="heading-font mt-5 text-xl font-bold">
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

      <section className="mx-auto max-w-5xl px-5 pb-16 lg:px-8">
        <div className="text-center">
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("recruiter_faqs_dfbe4d437b")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("recruiter_faqs_e956a9404b")}</h2>
        </div>

        <div className="mt-10 space-y-4">
          {faqs.map((item, index) => (
            <details
              key={item.question}
              className="group rounded-3xl border border-orange-100 bg-white p-6 shadow-[0_10px_35px_rgba(249,115,22,0.05)] transition-all duration-300 open:border-orange-200 open:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              open={index === 0}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5">
                <h3 className="heading-font text-lg font-bold text-[#111827]">
                  {item.question}
                </h3>

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[#F97316] transition-all duration-300 group-open:rotate-180 group-open:bg-[#F97316] group-open:text-white">
                  <ChevronDown size={18} />
                </span>
              </summary>

              <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-600">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <Building2 className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              {t("recruiter_faqs_7df1ac5fcd")}</h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              {t("recruiter_faqs_34daaa54f8")}</p>

            <Link
              href="/contact"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("recruiter_faqs_f8d47b82e2")}<ArrowRight size={16} />
            </Link>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <MessageCircle className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              {t("recruiter_faqs_095ad1a2a0")}</h2>

            <p className="mt-4 text-sm leading-7 text-gray-600">
              {t("recruiter_faqs_a4dad2b019")}</p>

            <Link
              href="/hiring-solutions"
              className="mt-7 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-100"
            >
              {t("recruiter_faqs_1fa959731e")}<ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("recruiter_faqs_61e3c3557c")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("recruiter_faqs_298c076b30")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/recruiter"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("recruiter_faqs_362f9728eb")}</Link>

            <Link
              href="/contact"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("recruiter_faqs_be6ac359e0")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
