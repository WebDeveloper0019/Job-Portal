"use client";

import { CheckCircle2, CircleAlert, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

export default function EmployerTrustSignals({ companyVerified = false }) {
  const { t } = useLanguage();
  return <section className="rounded-2xl border border-sky-100 bg-white p-4 shadow-sm sm:rounded-[28px] sm:p-6">
    <div className="flex items-center gap-2"><ShieldCheck size={21} className="text-sky-700" /><h3 className="text-lg font-black text-slate-900">{t("employerTrustChecks")}</h3></div>
    <div className="mt-4 space-y-3 text-sm font-bold text-slate-700"><p className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-600" />{t("listingReviewed")}</p><p className="flex items-center gap-2">{companyVerified ? <CheckCircle2 size={17} className="text-emerald-600" /> : <CircleAlert size={17} className="text-amber-600" />}{companyVerified ? t("companyDocumentsVerified") : t("companyDocumentsNotVerified")}</p></div>
    <p className="mt-4 text-xs font-semibold leading-5 text-slate-500">{t("verificationNotGuarantee")}</p>
  </section>;
}
