import { getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Ban,
  Mail,
  MessageSquareWarning,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

export default async function FraudAlertPage() {
  const t = await getTranslations("publicPages");
  const fraudTypes = [
    {
      icon: Wallet,
      title: t("fraud_alert_8e5b40d7f3"),
      desc: t("fraud_alert_90dc509a16"),
    },
    {
      icon: PhoneCall,
      title: t("fraud_alert_47db2f8ffe"),
      desc: t("fraud_alert_e1be0624ef"),
    },
    {
      icon: MessageSquareWarning,
      title: t("fraud_alert_d5a4b7ec25"),
      desc: t("fraud_alert_981ab58054"),
    },
    {
      icon: Ban,
      title: t("fraud_alert_f3a1a5f466"),
      desc: t("fraud_alert_072ffccc7e"),
    },
  ];

  const safetyTips = [
    t("fraud_alert_0c5673005d"),
    t("fraud_alert_e8f1a05c5d"),
    t("fraud_alert_f2ae9b119b"),
    t("fraud_alert_4de4b771e9"),
    t("fraud_alert_99f8c5fd52"),
    t("fraud_alert_5209cf72bf"),
    t("fraud_alert_14ec672a01"),
    t("fraud_alert_08797f8190"),
  ];

  const warningSigns = [
    t("fraud_alert_2197bd28f1"),
    t("fraud_alert_2bd90c4d85"),
    t("fraud_alert_22e7686f12"),
    t("fraud_alert_5ce3cffa9d"),
    t("fraud_alert_2c4a7641de"),
    t("fraud_alert_38acf4b5e9"),
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-red-300/10 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/20 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-red-600 shadow-sm">
            <ShieldAlert size={16} />
            {t("fraud_alert_5d0f1528db")}</span>

          <h1 className="heading-font mt-6 max-w-4xl text-4xl font-extrabold tracking-tight md:text-5xl">
            {t("fraud_alert_72db67a047")}</h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            {t("fraud_alert_2b3a235ecf")}</p>
        </div>
      </section>

      {/* Main Warning */}
      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
        <div className="rounded-[2rem] border border-red-200 bg-red-50 p-8 shadow-sm">
          <div className="flex flex-col gap-5 md:flex-row md:items-center">
            <AlertTriangle
              size={52}
              className="shrink-0 text-red-600"
            />

            <div>
              <h2 className="heading-font text-2xl font-extrabold text-red-700">
                {t("fraud_alert_63db9009bd")}</h2>

              <p className="mt-3 text-sm leading-7 text-gray-700">
                {t("fraud_alert_6f3b30ad3c")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Fraud Types */}
      <section className="mx-auto max-w-6xl px-5 py-10 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            {t("fraud_alert_63766ca1bf")}</span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            {t("fraud_alert_d42410c82a")}</h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {fraudTypes.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                  <Icon size={22} />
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

      {/* Warning Signs */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-[2rem] bg-[#111827] p-8 text-white">
              <ShieldAlert className="text-[#F97316]" size={38} />

              <h2 className="heading-font mt-5 text-3xl font-extrabold">
                {t("fraud_alert_810adc89e5")}</h2>

              <div className="mt-6 space-y-3">
                {warningSigns.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm"
                  >
                    <AlertTriangle
                      size={16}
                      className="text-[#F97316]"
                    />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[2rem] border border-orange-100 bg-white p-8">
              <ShieldCheck className="text-[#F97316]" size={38} />

              <h2 className="heading-font mt-5 text-3xl font-extrabold">
                {t("fraud_alert_3e37646ff7")}</h2>

              <div className="mt-6 space-y-3">
                {safetyTips.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-medium text-gray-700"
                  >
                    <BadgeCheck
                      size={17}
                      className="text-[#F97316]"
                    />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reporting */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-10 shadow-[0_25px_70px_rgba(249,115,22,0.08)]">
          <Mail className="text-[#F97316]" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold">
            {t("fraud_alert_6f4fab0825")}</h2>

          <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-600">
            {t("fraud_alert_beddf59b0e")}</p>

          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href="mailto:support@kitchenjobs.in"
              className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              {t("fraud_alert_4e1e1e7616")}<ArrowRight size={15} />
            </a>

            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-bold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316]"
            >
              {t("fraud_alert_f8d47b82e2")}</Link>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Sparkles className="mx-auto" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            {t("fraud_alert_6b6b5d59b6")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("fraud_alert_4ba56bf84b")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/help-center"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1"
            >
              {t("fraud_alert_4c4968ef0a")}</Link>

            <Link
              href="/contact"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:bg-white/10"
            >
              {t("fraud_alert_f8d47b82e2")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}