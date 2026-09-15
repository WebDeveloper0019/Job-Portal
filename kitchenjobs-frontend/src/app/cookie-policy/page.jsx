import { getTranslations } from "next-intl/server";
import Link from "next/link";
import CookiePreferenceButton from "@/components/privacy/CookiePreferenceButton";
import {
  ArrowRight,
  BarChart3,
  Cookie,
  FileText,
  Lock,
  Mail,
  Settings,
  ShieldCheck,
  Sparkles,
  ToggleLeft,
  UserCheck,
} from "lucide-react";

export default async function CookiesPage() {
  const t = await getTranslations("publicPages");
  const cookieTypes = [
    {
      icon: Lock,
      title: t("cookie_policy_b68d841d95"),
      desc: t("cookie_policy_74bbd5b1f7"),
    },
    {
      icon: BarChart3,
      title: t("cookie_policy_a88287b9cd"),
      desc: t("cookie_policy_23c492c55f"),
    },
    {
      icon: Settings,
      title: t("cookie_policy_95d3520f4a"),
      desc: t("cookie_policy_049af1d681"),
    },
    {
      icon: UserCheck,
      title: t("cookie_policy_283462cc36"),
      desc: t("cookie_policy_34ceea05fe"),
    },
    {
      icon: Cookie,
      title: t("cookie_policy_07119a7ce6"),
      desc: t("cookie_policy_fe205516b8"),
    },
  ];

  const sections = [
    [
      t("cookie_policy_0d223b8958"),
      t("cookie_policy_8ed963b89a"),
    ],
    [
      t("cookie_policy_bac9e3a982"),
      t("cookie_policy_27ec8c8575"),
    ],
    [
      t("cookie_policy_57d6c18e5b"),
      t("cookie_policy_d83dc92165"),
    ],
    [
      t("cookie_policy_4d572d128e"),
      t("cookie_policy_83179c35e4"),
    ],
    [
      t("cookie_policy_558239287d"),
      t("cookie_policy_6fab70475f"),
    ],
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <Sparkles size={16} />
            {t("cookie_policy_ee290b3ddb")}</span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            {t("cookie_policy_ee290b3ddb")}</h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            {t("cookie_policy_36836884ee")}</p>

          <p className="mt-4 text-sm font-semibold text-[#F97316]">
            {t("cookie_policy_e54ebe4996")}</p>
        </div>
      </section>

      {/* Content */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="space-y-6 text-sm leading-8 text-gray-600 md:text-base">
            <p>
              {t("cookie_policy_970443f18b")}</p>

            <p>
              {t("cookie_policy_e576287236")}</p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {cookieTypes.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                    <Icon size={22} />
                  </div>

                  <h2 className="heading-font mt-5 text-xl font-bold">
                    {item.title}
                  </h2>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 space-y-8">
            {sections.map(([title, text]) => (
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
            <div className="rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6">
              <h3 className="heading-font text-xl font-bold text-[#111827]">
                {t("cookie_policy_2696093ce6")}</h3>
              <p className="mt-3 text-sm leading-7 text-gray-600">
                {t("cookie_policy_1740719275")}{" "}
                <a
                  href="https://policies.google.com/technologies/ads"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-orange-600 underline underline-offset-4"
                >
                  {t("cookie_policy_f89525d7d1")}</a>{" "}
                {t("cookie_policy_6201111b83")}{" "}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-orange-600 underline underline-offset-4"
                >
                  {t("cookie_policy_78d88c9f6f")}</a>
                .
              </p>
            </div>
          </div>

          <div className="mt-10 rounded-3xl border border-orange-200 bg-orange-50 p-6">
            <div className="flex items-start gap-4">
              <ToggleLeft className="mt-1 text-[#F97316]" size={26} />

              <div>
                <h3 className="heading-font text-lg font-bold">
                  {t("cookie_policy_82b2efe773")}</h3>

                <p className="mt-2 text-sm leading-7 text-gray-600">
                  {t("cookie_policy_12a17bb3db")}</p>
                <CookiePreferenceButton className="mt-4 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600" />
              </div>
            </div>
          </div>

          <div className="mt-10 rounded-[2rem] bg-[#111827] p-8 text-white">
            <Mail className="text-[#F97316]" size={32} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              {t("cookie_policy_98b67063cf")}</h2>

            <p className="mt-3 text-sm leading-7 text-gray-300">
              {t("cookie_policy_f79d023899")}</p>

            <a
              href="mailto:support@kitchenjobs.in"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("cookie_policy_4e1e1e7616")}<ArrowRight size={15} />
            </a>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/privacy-policy"
              className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-5 py-3 text-sm font-bold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316] hover:shadow-lg"
            >
              <ShieldCheck size={16} />
              {t("cookie_policy_506ff39462")}</Link>

            <Link
              href="/terms-conditions"
              className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-5 py-3 text-sm font-bold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316] hover:shadow-lg"
            >
              <FileText size={16} />
              {t("cookie_policy_173f5f9f26")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
