import { getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  ChefHat,
  ClipboardCheck,
  GraduationCap,
  MapPin,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  UsersRound,
} from "lucide-react";

export default async function CareerGuidePage() {
  const t = await getTranslations("publicPages");
  const guides = [
    {
      icon: ChefHat,
      title: t("career_guide_f56b55b782"),
      desc: t("career_guide_341882e148"),
    },
    {
      icon: ClipboardCheck,
      title: t("career_guide_2042fd2aef"),
      desc: t("career_guide_033ad43038"),
    },
    {
      icon: UsersRound,
      title: t("career_guide_f34528e9fd"),
      desc: t("career_guide_9219177c25"),
    },
    {
      icon: TrendingUp,
      title: t("career_guide_ede3d1c130"),
      desc: t("career_guide_8735b72519"),
    },
  ];

  const steps = [
    ["01", t("career_guide_6cda88bdf5"), t("career_guide_ad7e9c0a2c")],
    ["02", t("career_guide_10404bd619"), t("career_guide_f47171405f")],
    ["03", t("career_guide_b0c14c3d7f"), t("career_guide_6bed082110")],
    ["04", t("career_guide_a7606d2c2c"), t("career_guide_35ad9f1293")],
  ];

  const categories = [
    t("career_guide_8bf7d9132c"),
    t("career_guide_de5bc9d39d"),
    t("career_guide_51a28eb05d"),
    t("career_guide_c4c93a6924"),
    t("career_guide_f5937572d7"),
    t("career_guide_378035a359"),
    t("career_guide_2d9a2fae0f"),
    t("career_guide_9f1970d24b"),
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
              {t("career_guide_a5395a373a")}</span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {t("career_guide_fc29c02886")}{" "}
              <span className="text-[#F97316]">{t("career_guide_b7c037d5fc")}</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              {t("career_guide_e4faa1c6f4")}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                {t("career_guide_3be0e96e4d")}<ArrowRight size={16} />
              </Link>

              <Link
                href="/blog"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                {t("career_guide_78e4bda83b")}</Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#FFFBF7] p-6">
              <BookOpen className="text-[#F97316]" size={38} />

              <h2 className="heading-font mt-5 text-2xl font-extrabold">
                {t("career_guide_e03540b040")}</h2>

              <div className="mt-6 space-y-4">
                {[
                  t("career_guide_e3e6352e7a"),
                  t("career_guide_aaf255d033"),
                  t("career_guide_2c36ca056e"),
                  t("career_guide_dacfc043ed"),
                  t("career_guide_23032fce0c"),
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-gray-700"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
                      ✓
                    </span>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-5 md:grid-cols-4">
          {[
            [t("career_guide_d640c7421d"), t("career_guide_9b8abb9dad")],
            [t("career_guide_4effe44735"), t("career_guide_e68d0b8d98")],
            [t("career_guide_66d0f523a3"), t("career_guide_b36c5ecae9")],
            [t("career_guide_72b28d4cab"), t("career_guide_412e0f09fb")],
          ].map(([value, label]) => (
            <div
              key={label}
              className="rounded-3xl border border-orange-100 bg-white p-6 text-center shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
            >
              <h3 className="heading-font text-3xl font-extrabold text-[#F97316]">
                {value}
              </h3>
              <p className="mt-2 text-sm text-gray-500">{label}</p>
            </div>
          ))}
        </div>

        <div className="mt-16">
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("career_guide_12dabf7481")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("career_guide_427a314046")}</h2>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {guides.map((item) => {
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
        </div>
      </section>

      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:items-center">
            <div>
              <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
                {t("career_guide_7ec4ac8af9")}</span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
                {t("career_guide_d6d5117d7c")}</h2>

              <p className="mt-4 text-sm leading-7 text-gray-600 md:text-base">
                {t("career_guide_4bc5644575")}</p>
            </div>

            <div className="grid gap-5">
              {steps.map(([num, title, desc]) => (
                <div
                  key={title}
                  className="group flex gap-5 rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white shadow-lg shadow-orange-200">
                    {num}
                  </div>

                  <div>
                    <h3 className="heading-font text-xl font-bold">{title}</h3>
                    <p className="mt-2 text-sm leading-7 text-gray-600">
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
                {t("career_guide_0f178c0268")}</span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold">
                {t("career_guide_a04d7badcf")}</h2>
            </div>

            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("career_guide_cf89bb5127")}<ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((item) => (
              <Link
                key={item}
                href="/jobs"
                className="group flex items-center justify-between rounded-2xl border border-orange-100 bg-[#FFFBF7] px-5 py-4 text-sm font-semibold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
              >
                <span className="flex items-center gap-2">
                  <BriefcaseBusiness size={16} className="text-[#F97316]" />
                  {item}
                </span>
                <ArrowRight
                  size={15}
                  className="opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("career_guide_a73ab0325b")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("career_guide_cf05f62287")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("career_guide_0dffe234b4")}</Link>

            <Link
              href="/jobs"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("career_guide_3be0e96e4d")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
