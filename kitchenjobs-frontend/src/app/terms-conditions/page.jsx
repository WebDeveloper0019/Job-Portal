import { getTranslations } from "next-intl/server";
﻿import {
  ShieldCheck,
  FileText,
  UserCheck,
  Lock,
  AlertTriangle,
  BriefcaseBusiness,
  Mail,
} from "lucide-react";

export default async function TermsConditions() {
  const t = await getTranslations("publicPages");
  const highlights = [
    {
      icon: UserCheck,
      title: t("terms_conditions_b7b1645426"),
      text: t("terms_conditions_19ff478f8d"),
    },
    {
      icon: BriefcaseBusiness,
      title: t("terms_conditions_e70f232b47"),
      text: t("terms_conditions_624f694eca"),
    },
    {
      icon: Lock,
      title: t("terms_conditions_26d8b6785d"),
      text: t("terms_conditions_bae1559bee"),
    },
    {
      icon: ShieldCheck,
      title: t("terms_conditions_2fbb942202"),
      text: t("terms_conditions_9df9ac6038"),
    },
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <ShieldCheck size={16} />
            {t("terms_conditions_173f5f9f26")}</span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            {t("terms_conditions_173f5f9f26")}</h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            {t("terms_conditions_32091d170c")}</p>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          {/* Intro */}
          <div className="space-y-6 text-sm leading-8 text-gray-600 md:text-base">
            <p>
              {t("terms_conditions_a32c745430")}</p>

            <p>
              {t("terms_conditions_a07eb998c4")}</p>
          </div>

          {/* Highlight Cards */}
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                    <Icon size={22} />
                  </div>

                  <h3 className="heading-font mt-5 text-xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Terms Sections */}
          <div className="mt-10 space-y-8">
            {[
              [
                t("terms_conditions_dfa9dfa5ca"),
                t("terms_conditions_8b8b698766"),
              ],
              [
                t("terms_conditions_067b2320ae"),
                t("terms_conditions_1bef89aafd"),
              ],
              [
                t("terms_conditions_b449291481"),
                t("terms_conditions_c52e6bd1d1"),
              ],
              [
                t("terms_conditions_9e4371d515"),
                t("terms_conditions_c7f269d019"),
              ],
              [
                t("terms_conditions_52cf86603a"),
                t("terms_conditions_28bc394b8b"),
              ],
              [
                t("terms_conditions_0ceef38a02"),
                t("terms_conditions_32bf746468"),
              ],
              [
                t("terms_conditions_4cda35a235"),
                t("terms_conditions_aaa6e06af2"),
              ],
              [
                t("terms_conditions_4d782a5dd7"),
                t("terms_conditions_259a8a81d1"),
              ],
              [
                t("terms_conditions_5183b98246"),
                t("terms_conditions_70e6b722c6"),
              ],
            ].map(([title, text]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(249,115,22,0.1)]"
              >
                <h3 className="heading-font text-xl font-bold text-[#111827]">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {text}
                </p>
              </div>
            ))}
          </div>

          {/* Warning Box */}
          <div className="mt-10 rounded-3xl border border-orange-200 bg-orange-50 p-6">
            <div className="flex items-start gap-4">
              <AlertTriangle
                className="mt-1 text-[#F97316]"
                size={24}
              />

              <div>
                <h3 className="heading-font text-lg font-bold">
                  {t("terms_conditions_03d3ba93c6")}</h3>

                <p className="mt-2 text-sm leading-7 text-gray-600">
                  {t("terms_conditions_008579c74d")}</p>
              </div>
            </div>
          </div>

          {/* Business Details */}
          <div className="mt-10 rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                <FileText size={22} />
              </div>

              <div>
                <h2 className="heading-font text-xl font-bold text-[#111827]">
                  {t("terms_conditions_a3ee03fd64")}</h2>

                <div className="mt-3 space-y-2 text-sm leading-7 text-gray-600">
                  <p>
                    {t("terms_conditions_ad175bb7e5")}{" "}
                    <span className="font-semibold text-gray-800">
                      {t("terms_conditions_4305c6eb34")}</span>
                    .
                  </p>
                  <p>
                    {t("terms_conditions_fdd7cd55e6")}</p>
                  <p>
                    {t("terms_conditions_f0101a075b")}{" "}
                    <span className="font-semibold text-gray-800">
                      {t("terms_conditions_01d3d65519")}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="mt-10 rounded-[2rem] bg-[#111827] p-8 text-white">
            <Mail className="text-[#F97316]" size={32} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              {t("terms_conditions_98b67063cf")}</h2>

            <p className="mt-3 text-sm leading-7 text-gray-300">
              {t("terms_conditions_1321ab556b")}</p>

            <a
              href="mailto:support@kitchenjobs.in"
              className="mt-5 inline-flex rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("terms_conditions_4e1e1e7616")}</a>
          </div>
        </div>
      </section>
    </main>
  );
}

