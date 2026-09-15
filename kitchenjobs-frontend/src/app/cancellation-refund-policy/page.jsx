import { getTranslations } from "next-intl/server";
﻿import {
  AlertTriangle,
  Clock3,
  CreditCard,
  FileText,
  Mail,
  RefreshCcw,
  ShieldCheck,
} from "lucide-react";

export const metadata = {
  title: "Cancellation & Refund Policy | KitchenJobs.in",
  description:
    "Read KitchenJobs.in cancellation and refund policy for eligible candidate and recruiter paid services.",
};

export default async function CancellationRefundPolicy() {
  const t = await getTranslations("publicPages");
  const policyCards = [
    {
      icon: RefreshCcw,
      title: t("cancellation_refund_policy_9b12b7d2df"),
      text: t("cancellation_refund_policy_2b5418a821"),
    },
    {
      icon: CreditCard,
      title: t("cancellation_refund_policy_9bc09d1ed5"),
      text: t("cancellation_refund_policy_2518ba5879"),
    },
    {
      icon: Clock3,
      title: t("cancellation_refund_policy_835f810bf0"),
      text: t("cancellation_refund_policy_44cf1cf620"),
    },
    {
      icon: ShieldCheck,
      title: t("cancellation_refund_policy_b4e5dcf440"),
      text: t("cancellation_refund_policy_f75c6cbfee"),
    },
  ];

  const cancellationRules = [
    t("cancellation_refund_policy_938a763bf5"),
    t("cancellation_refund_policy_f475a6e57a"),
    t("cancellation_refund_policy_4b0f56a7b8"),
    t("cancellation_refund_policy_72ed0e3d61"),
  ];

  const refundRules = [
    t("cancellation_refund_policy_39ac5d016a"),
    t("cancellation_refund_policy_d73e3792fe"),
    t("cancellation_refund_policy_0d3e5af4e3"),
    t("cancellation_refund_policy_6a5a00b872"),
  ];

  const nonRefundableItems = [
    t("cancellation_refund_policy_9ccd52ad33"),
    t("cancellation_refund_policy_839174f58f"),
    t("cancellation_refund_policy_90051fac32"),
    t("cancellation_refund_policy_c8a2cef0a8"),
    t("cancellation_refund_policy_3e0e0bc153"),
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <RefreshCcw size={16} />
            {t("cancellation_refund_policy_a4239c6e52")}</span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            {t("cancellation_refund_policy_d5a3fb28c9")}</h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            {t("cancellation_refund_policy_8389ce857b")}</p>

          <p className="mt-4 text-sm font-semibold text-gray-700">
            {t("cancellation_refund_policy_a0b6d3def9")}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="rounded-3xl border border-orange-100 bg-orange-50/70 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#F97316] shadow-sm">
                <FileText size={22} />
              </div>
              <div>
                <h2 className="heading-font text-2xl font-bold">
                  {t("cancellation_refund_policy_15a5e7040e")}</h2>
                <p className="mt-3 text-sm leading-8 text-gray-600 md:text-base">
                  {t("cancellation_refund_policy_6b79918783")}</p>
              </div>
            </div>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {policyCards.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-orange-100 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_20px_45px_rgba(249,115,22,0.10)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                    <Icon size={22} />
                  </div>
                  <h3 className="heading-font mt-5 text-lg font-bold">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 space-y-10">
            <PolicySection title={t("cancellation_refund_policy_95f8600e3e")} items={cancellationRules} />

            <PolicySection title={t("cancellation_refund_policy_44a0b355fa")} items={refundRules} />

            <PolicySection
              title={t("cancellation_refund_policy_a0b266ddc2")}
              items={nonRefundableItems}
            />

            <div className="rounded-3xl border border-gray-200 bg-gray-50 p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-start">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#F97316] shadow-sm">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h2 className="heading-font text-xl font-bold">
                    {t("cancellation_refund_policy_6bca31a02c")}</h2>
                  <p className="mt-3 text-sm leading-8 text-gray-600 md:text-base">
                    {t("cancellation_refund_policy_c1c173569b")}</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-orange-100 bg-white p-6">
              <h2 className="heading-font text-xl font-bold">
                {t("cancellation_refund_policy_eaae68d7fb")}</h2>
              <p className="mt-3 text-sm leading-8 text-gray-600 md:text-base">
                {t("cancellation_refund_policy_76ad0977a7")}</p>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-orange-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F97316]">
                    {t("cancellation_refund_policy_5ad63e605f")}</p>
                  <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-600">
                    <li>{t("cancellation_refund_policy_01a98130a8")}</li>
                    <li>{t("cancellation_refund_policy_52d6e73f77")}</li>
                    <li>{t("cancellation_refund_policy_2a406530ab")}</li>
                    <li>{t("cancellation_refund_policy_65d5165f25")}</li>
                    <li>{t("cancellation_refund_policy_1d3aa1f823")}</li>
                  </ul>
                </div>

                <div className="rounded-2xl bg-gray-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500">
                    {t("cancellation_refund_policy_2b5c3d2672")}</p>
                  <a
                    href="mailto:support@kitchenjobs.in"
                    className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#F97316] hover:text-orange-700"
                  >
                    <Mail size={16} />
                    {t("cancellation_refund_policy_4e1e1e7616")}</a>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {t("cancellation_refund_policy_2bf64a3499")}</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-6">
              <h2 className="heading-font text-xl font-bold">
                {t("cancellation_refund_policy_5056ad45e3")}</h2>
              <div className="mt-4 space-y-2 text-sm leading-7 text-gray-600 md:text-base">
                <p>
                  <span className="font-semibold text-gray-900">
                    {t("cancellation_refund_policy_4305c6eb34")}</span>
                </p>
                <p>
                  {t("cancellation_refund_policy_a61533582e")}</p>
                <p>
                  <span className="font-semibold text-gray-900">{t("cancellation_refund_policy_f0101a075b")}</span>{" "}
                  {t("cancellation_refund_policy_01d3d65519")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function PolicySection({ title, items }) {
  return (
    <section>
      <h2 className="heading-font text-xl font-bold">{title}</h2>
      <ul className="mt-4 space-y-3 text-sm leading-7 text-gray-600 md:text-base">
        {items.map((item) => (
          <li key={item} className="flex gap-3">
            <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#F97316]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

