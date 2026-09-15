import { getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  ChefHat,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Search,
  Sparkles,
  Target,
  UserCheck,
  XCircle,
} from "lucide-react";

export default async function ResumeTipsPage() {
  const t = await getTranslations("publicPages");
  const resumeTypes = [
    {
      icon: ChefHat,
      title: t("resume_tips_d2ed55aa6f"),
      desc: t("resume_tips_d11e9fa6b3"),
    },
    {
      icon: BriefcaseBusiness,
      title: t("resume_tips_4576e58861"),
      desc: t("resume_tips_e789f1399a"),
    },
    {
      icon: FileText,
      title: t("resume_tips_e78ab4d2d2"),
      desc: t("resume_tips_837da9ff95"),
    },
    {
      icon: UserCheck,
      title: t("resume_tips_fbb4f50f04"),
      desc: t("resume_tips_833ea0ca1f"),
    },
  ];

  const checklist = [
    t("resume_tips_4c1499a90a"),
    t("resume_tips_0d4666a839"),
    t("resume_tips_0111f0e96e"),
    t("resume_tips_91721b4ec1"),
    t("resume_tips_cf4cd7e18f"),
    t("resume_tips_b4bcf01276"),
    t("resume_tips_1f262c8d45"),
    t("resume_tips_4d4feba0ec"),
  ];

  const mistakes = [
    t("resume_tips_c21fef3271"),
    t("resume_tips_5563be81b8"),
    t("resume_tips_96563e914c"),
    t("resume_tips_2c9e0ca882"),
    t("resume_tips_fcf9e237e4"),
    t("resume_tips_6cb8729962"),
  ];

  const articles = [
    {
      title: t("resume_tips_61d1aa9a61"),
      category: "Chef Resume",
      readTime: "6 min read",
      desc: t("resume_tips_f8e84da016"),
    },
    {
      title: t("resume_tips_5b42d6a96e"),
      category: "Cook Resume",
      readTime: "5 min read",
      desc: t("resume_tips_77dbe757f7"),
    },
    {
      title: t("resume_tips_5a2d0f035a"),
      category: "Resume Skills",
      readTime: "4 min read",
      desc: t("resume_tips_0d493f28c1"),
    },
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
              {t("resume_tips_d967eeeac2")}</span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {t("resume_tips_20dddf2e08")}{" "}
              <span className="text-[#F97316]">{t("resume_tips_7a3e0ea72a")}</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              {t("resume_tips_e0fb8a43be")}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                {t("resume_tips_2ed68e6882")}<ArrowRight size={16} />
              </Link>

              <Link
                href="/jobs"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                {t("resume_tips_3be0e96e4d")}</Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#FFFBF7] p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                <FileText size={28} />
              </div>

              <h2 className="heading-font mt-5 text-2xl font-extrabold">
                {t("resume_tips_17201dfa31")}</h2>

              <div className="mt-6 space-y-4">
                {[
                  [t("resume_tips_66d0f523a3"), t("resume_tips_b002d2d024")],
                  [t("resume_tips_8eab0f09df"), t("resume_tips_6c3da98c39")],
                  [t("resume_tips_2f343666aa"), t("resume_tips_5902ef9626")],
                  [t("resume_tips_2b5c3d2672"), t("resume_tips_87d2870e65")],
                ].map(([title, desc]) => (
                  <div
                    key={title}
                    className="rounded-2xl bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-gray-800">
                        {title}
                      </p>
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
              placeholder={t("resume_tips_7bf423f39e")}
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
        </div>
      </section>

      {/* Resume Types */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("resume_tips_904d4baf2c")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("resume_tips_7e8456a527")}</h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {resumeTypes.map((item) => {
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

      {/* Featured Guide */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[0.9fr_1.1fr] md:items-center lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <ClipboardCheck className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              {t("resume_tips_226fff31f1")}</h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              {t("resume_tips_42b9e9fc4e")}</p>

            <Link
              href="/blog/how-to-write-chef-resume"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("resume_tips_4dfa14c548")}<ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid gap-5">
            {[
              [t("resume_tips_569d22cc98"), t("resume_tips_cedd2e0bfe")],
              [t("resume_tips_4c69852522"), t("resume_tips_56d64f5a8d")],
              [t("resume_tips_bf1e4a1235"), t("resume_tips_6273756f97")],
              [t("resume_tips_7fcf7b8504"), t("resume_tips_9fcdea641e")],
            ].map(([title, desc]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              >
                <h3 className="heading-font text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Articles */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
              {t("resume_tips_9cae94fc7e")}</span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold">
              {t("resume_tips_2d1c000168")}</h2>
          </div>

          <Link
            href="/blog"
            className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-5 py-3 text-sm font-bold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316] hover:shadow-lg"
          >
            {t("resume_tips_c06dc954a1")}<ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {articles.map((item) => (
            <div
              key={item.title}
              className="group rounded-[2rem] border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#F97316]">
                {item.category}
              </span>

              <h3 className="heading-font mt-4 text-xl font-bold leading-snug">
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {item.desc}
              </p>

              <div className="mt-5 flex items-center justify-between">
                <span className="text-xs text-gray-500">{item.readTime}</span>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#F97316]">
                  {t("resume_tips_9b9a8d05a7")}<ArrowRight size={14} />
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Checklist + Mistakes */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <GraduationCap className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              {t("resume_tips_1757704498")}</h2>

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
              {t("resume_tips_a2931eeee7")}</h2>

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

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("resume_tips_3c9e0b2d97")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("resume_tips_7b7d3d6199")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("resume_tips_2ed68e6882")}</Link>

            <Link
              href="/jobs"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("resume_tips_3be0e96e4d")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}