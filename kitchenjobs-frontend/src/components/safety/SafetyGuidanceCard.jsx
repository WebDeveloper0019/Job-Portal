"use client";

import { ShieldCheck } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import SpeakTextButton from "@/components/localization/SpeakTextButton";

export default function SafetyGuidanceCard() {
  const { t } = useLanguage();
  const guidance = [t("neverPayForJob"), t("neverShareFinancialSecrets"), t("verifyWorkplaceBeforeTravel"), t("keepHiringOnKitchenJobs")];
  return (
    <section className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 shadow-sm sm:rounded-[28px] sm:p-6">
      <div className="flex items-center gap-2 text-emerald-800"><ShieldCheck size={22} /><h3 className="text-lg font-black">{t("staySafeWhileApplying")}</h3></div>
      <ul className="mt-4 space-y-2 text-sm font-semibold leading-6 text-emerald-950">{guidance.map((item) => <li key={item}>• {item}</li>)}</ul>
      <SpeakTextButton className="mt-4 w-full" text={guidance.join(". ")} />
    </section>
  );
}
