import { getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  ChefHat,
  ClipboardCheck,
  Clock,
  HelpCircle,
  MessageCircle,
  Search,
  Sparkles,
  Target,
  UserCheck,
  UsersRound,
  XCircle,
} from "lucide-react";

export default async function InterviewTipsPage() {
  const t = await getTranslations("publicPages");
  const interviewTypes = [
    {
      icon: ChefHat,
      title: t("interview_tips_98d456e201"),
      desc: t("interview_tips_15fceb2c2e"),
    },
    {
      icon: BriefcaseBusiness,
      title: t("interview_tips_07c9f01d0e"),
      desc: t("interview_tips_059767966c"),
    },
    {
      icon: UserCheck,
      title: t("interview_tips_81d8363415"),
      desc: t("interview_tips_3b52e7b66f"),
    },
    {
      icon: UsersRound,
      title: t("interview_tips_96b2ddfcab"),
      desc: t("interview_tips_bbbf5ef6dc"),
    },
  ];

  const questions = [
    [
      t("interview_tips_4f2a069fe1"),
      t("interview_tips_fad26241a5"),
    ],
    [
      t("interview_tips_6c2ffef372"),
      t("interview_tips_0701ed086d"),
    ],
    [
      t("interview_tips_6c66c7cde0"),
      t("interview_tips_2d371c6b31"),
    ],
    [
      t("interview_tips_fa44e87cea"),
      t("interview_tips_544e3e468d"),
    ],
  ];

  const checklist = [
    t("interview_tips_942e5736fb"),
    t("interview_tips_596ca97df2"),
    t("interview_tips_cac25bcbb9"),
    t("interview_tips_6d05443047"),
    t("interview_tips_42ed9c4f6d"),
    t("interview_tips_a2b89e771c"),
    t("interview_tips_8e1f4740e1"),
    t("interview_tips_f2f9e38342"),
  ];

  const mistakes = [
    t("interview_tips_745d13ce88"),
    t("interview_tips_b4360fe159"),
    t("interview_tips_2d5d581244"),
    t("interview_tips_e983d24689"),
    t("interview_tips_ebcf4edf83"),
    t("interview_tips_aa2d004427"),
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
              {t("interview_tips_f34528e9fd")}</span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {t("interview_tips_0f07d46f75")}{" "}
              <span className="text-[#F97316]">{t("interview_tips_28923a564a")}</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              {t("interview_tips_ad40275205")}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                {t("interview_tips_7a8230dac3")}<ArrowRight size={16} />
              </Link>

              <Link
                href="/resume-tips"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                {t("interview_tips_dd5605165e")}</Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#FFFBF7] p-6">
              <MessageCircle className="text-[#F97316]" size={38} />

              <h2 className="heading-font mt-5 text-2xl font-extrabold">
                {t("interview_tips_67bfc9c1d3")}</h2>

              <div className="mt-6 space-y-4">
                {[
                  [t("interview_tips_6422e3e78f"), t("interview_tips_55ed27987d")],
                  [t("interview_tips_8eab0f09df"), t("interview_tips_028851853b")],
                  [t("interview_tips_66d0f523a3"), t("interview_tips_437ee3e3d7")],
                  [t("interview_tips_5049c0bd16"), t("interview_tips_bc2203b552")],
                ].map(([title, desc]) => (
                  <div key={title} className="rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-gray-800">{title}</p>
                      <BadgeCheck size={18} className="text-[#F97316]" />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="mx-auto max-w-6xl px-5 pt-12 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-4 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
          <div className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4">
            <Search size={20} className="text-[#F97316]" />
            <input
              type="text"
              placeholder={t("interview_tips_774721554c")}
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
        </div>
      </section>

      {/* Interview Categories */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("interview_tips_9992f78e79")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("interview_tips_b0a5cfe2ad")}</h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {interviewTypes.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                  <Icon size={24} />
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
      </section>

      {/* Questions */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[0.9fr_1.1fr] md:items-start lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <HelpCircle className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              {t("interview_tips_05d9cb4507")}</h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              {t("interview_tips_b4e76adb9a")}</p>

            <Link
              href="/blog/top-interview-questions-for-cooks"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("interview_tips_4dfa14c548")}<ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid gap-5">
            {questions.map(([question, answer], index) => (
              <div
                key={question}
                className="rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white">
                    {index + 1}
                  </div>

                  <div>
                    <h3 className="heading-font text-xl font-bold">
                      {question}
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-gray-600">
                      {answer}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("interview_tips_bec842e16d")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("interview_tips_a3d81cb922")}</h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-4">
          {[
            ["01", t("interview_tips_ed3fc84b17"), t("interview_tips_bb3adc8838")],
            ["02", t("interview_tips_61accbf9ce"), t("interview_tips_060c243cd3")],
            ["03", t("interview_tips_70f6d80b43"), t("interview_tips_e6ac742a75")],
            ["04", t("interview_tips_7d28f801df"), t("interview_tips_517fa29cd8")],
          ].map(([num, title, desc]) => (
            <div
              key={title}
              className="group rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white shadow-lg shadow-orange-200">
                {num}
              </div>

              <h3 className="heading-font mt-5 text-xl font-bold">{title}</h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Checklist + Mistakes */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <ClipboardCheck className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              {t("interview_tips_6326652eda")}</h2>

            <div className="mt-6 space-y-3">
              {checklist.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-semibold text-gray-700"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
                    ✓
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <XCircle className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              {t("interview_tips_181ab324cb")}</h2>

            <div className="mt-6 space-y-3">
              {mistakes.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-semibold text-gray-700"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
                    !
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Tips */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
                {t("interview_tips_a7346ac6a9")}</span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold">
                {t("interview_tips_84cc467127")}</h2>
            </div>

            <Clock className="text-[#F97316]" size={36} />
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              t("interview_tips_64fcbb9495"),
              t("interview_tips_2604f820a0"),
              t("interview_tips_538de2bc53"),
              t("interview_tips_efabb7595f"),
              t("interview_tips_4432bcccb6"),
              t("interview_tips_089708eecd"),
            ].map((item) => (
              <div
                key={item}
                className="group flex items-center gap-3 rounded-2xl border border-orange-100 bg-[#FFFBF7] px-5 py-4 text-sm font-semibold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
                  ✓
                </span>
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("interview_tips_b437c48be3")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("interview_tips_dd492db042")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/jobs"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("interview_tips_545d4c22f7")}</Link>

            <Link
              href="/resume-tips"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("interview_tips_dd5605165e")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}