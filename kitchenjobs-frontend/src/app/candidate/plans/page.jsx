"use client";

import { useEffect, useState } from "react";
import { Check, Crown, Sparkles, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { StateMessage } from "@/components/ui/kitchen";
import { useLanguage } from "@/i18n/useLanguage";
import PromotionReminder from "@/components/billing/PromotionReminder";

const featureRows = [
  ["applicationsPerDay", "jobApplications", "daily"],
  ["resumeUpload", "resumeUpload"],
  ["resumeTemplateIds", "resumeTemplates", "included"],
  ["resumePdfPrintsPerMonth", "pdfResumePrints", "monthly"],
  ["aiRequestsPerMonth", "aiRequests", "billing"],
  ["aiResumeBuilder", "aiResumeBuilder"],
  ["atsResumeScore", "atsResumeScore"],
  ["coverLetterGenerator", "coverLetterGenerator"],
  ["interviewPrepAi", "interviewPrepAi"],
  ["careerGuidanceAi", "careerGuidanceAi"],
  ["priorityApplications", "priorityApplications"],
  ["premiumProfileBadge", "premiumProfileBadge"],
];

const money = (paise, locale) => {
  const amount = Number(paise || 0);
  const digits = Math.abs(amount) % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat(locale, { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount / 100);
};

export default function CandidatePlansPage() {
  const { t, localeHref, localeTag } = useLanguage();
  const formatLocale = localeTag;
  const cycle = "monthly";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [billingOpen, setBillingOpen] = useState(false);
  const [notice, setNotice] = useState(() => {
    if (typeof window === "undefined") return "";
    const payment = new URLSearchParams(window.location.search).get("payment");
    if (payment === "success") return "success";
    if (["failed", "cancelled"].includes(payment)) return "failed";
    return "";
  });

  useEffect(() => {
    Promise.all([apiFetch("/candidate/plans"), apiFetch("/candidate/billing/transactions")])
      .then(async ([plansResponse, transactionsResponse]) => { const [plansResult, transactionsResult] = await Promise.all([plansResponse.json().catch(() => ({})), transactionsResponse.json().catch(() => ({}))]); if (!plansResponse.ok) throw new Error(plansResult.message); setData(plansResult.data); if (transactionsResponse.ok) setTransactions(transactionsResult.data?.transactions || []); })
      .catch((requestError) => setError(requestError.message || t("candidatePlansLoadError")))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    const receivePaymentResult = (event) => {
      if (event.origin !== window.location.origin || event.data?.type !== "kitchenjobs:candidate-payment-result") return;
      const payment = ["success", "failed", "cancelled"].includes(event.data.payment) ? event.data.payment : "failed";
      window.location.assign(localeHref(`/candidate/plans?payment=${payment}`));
    };
    window.addEventListener("message", receivePaymentResult);
    return () => window.removeEventListener("message", receivePaymentResult);
  }, [localeHref]);

  const checkout = (plan) => {
    window.location.assign(localeHref(`/candidate/checkout?plan=${encodeURIComponent(plan.key)}&cycle=${encodeURIComponent(cycle)}`));
  };


  const formatEntitlement = (formatter, value) => {
    if (formatter === "daily") return value == null ? t("unlimited") : t("perDay", { value });
    if (formatter === "included") return t("includedCount", { value: Array.isArray(value) ? value.length : 0 });
    if (formatter === "monthly") return value ? `${value} ${t("perMonth")}` : t("paidPlansOnly");
    if (formatter === "billing") return value ? t("perBillingMonth", { value }) : t("notIncluded");
    return "";
  };

  if (loading) return <StateMessage type="loading" title={t("loadingCandidatePlans")} />;
  if (!data) return <StateMessage type="error" title={t("plansLoadError")} description={error} />;

  return <div className="min-w-0 space-y-4 sm:space-y-7">
    <PromotionReminder accountType="candidate" />
    <section className="overflow-hidden rounded-[24px] border border-orange-100 bg-white p-4 shadow-sm sm:rounded-[32px] sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><p className="inline-flex items-center gap-2 text-sm font-bold text-orange-600"><Sparkles size={16} />{t("candidatePlans")}</p><h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">{t("chooseJobSearchSupport")}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{t("plansDescription")}</p></div><div className="inline-flex w-fit rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 sm:px-5">{t("monthlyPlansOnly")}</div></div>
    </section>
    {notice ? <p className={`rounded-2xl border p-4 text-sm font-semibold ${notice === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>{t(notice === "success" ? "paymentSuccessNotice" : "paymentFailureNotice")}</p> : null}
    {error ? <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p> : null}
    <p className="rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm font-bold text-orange-800">{t("pricesExcludeGst")}</p>
    <section className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:gap-5 sm:overflow-visible sm:px-0 xl:grid-cols-3">
      {data.plans.map((plan) => { const current = data.currentPlan?.key === plan.key && data.currentPlan?.billingCycle === cycle; const featured = plan.key === "pro"; const pricing = plan.monthlyPricing; const price = pricing?.amount ?? plan.monthlyAmount; const originalPrice = pricing?.originalAmount ?? price; return <article key={plan.key} className={`relative w-[min(86vw,340px)] shrink-0 snap-center rounded-[24px] border bg-white p-4 shadow-sm sm:w-auto sm:rounded-[28px] sm:p-6 ${featured ? "border-orange-400 ring-4 ring-orange-50" : "border-slate-200"}`}>{featured ? <span className="absolute right-4 top-4 rounded-full bg-orange-100 px-3 py-1 text-xs font-black text-orange-700 sm:right-5 sm:top-5">{t("popular")}</span> : null}<div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">{plan.key === "premium" ? <Crown size={21} /> : <Sparkles size={21} />}</div><h2 className="mt-4 text-2xl font-black text-slate-950">{plan.name}</h2>{pricing?.offerApplied ? <p className="mt-3 text-sm font-bold text-emerald-700">{pricing.offerLabel}<span className="ml-2 text-slate-400 line-through">{money(originalPrice, formatLocale)}</span></p> : null}<p className={`${pricing?.offerApplied ? "mt-1" : "mt-3"} text-3xl font-black text-slate-950`}>{money(price, formatLocale)}<span className="text-sm font-semibold text-slate-400">/{t("month")}</span></p><ul className="mt-5 space-y-3 sm:mt-6">{featureRows.slice(0, 5).map(([key, labelKey, formatter]) => { const value = plan.entitlements[key]; const enabled = typeof value === "boolean" ? value : Array.isArray(value) ? value.length > 0 : value !== 0; return <li key={key} className="flex items-start gap-3 text-sm text-slate-600">{enabled ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}<span>{t(labelKey)}{formatter ? `: ${formatEntitlement(formatter, value)}` : ""}</span></li>; })}</ul><details className="mt-3 sm:hidden"><summary className="cursor-pointer text-sm font-bold text-orange-600">{t("viewAll")}</summary><ul className="mt-3 space-y-3">{featureRows.slice(5).map(([key, labelKey, formatter]) => { const value = plan.entitlements[key]; const enabled = typeof value === "boolean" ? value : Array.isArray(value) ? value.length > 0 : value !== 0; return <li key={key} className="flex items-start gap-3 text-sm text-slate-600">{enabled ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}<span>{t(labelKey)}{formatter ? `: ${formatEntitlement(formatter, value)}` : ""}</span></li>; })}</ul></details><ul className="mt-3 hidden space-y-3 sm:block">{featureRows.slice(5).map(([key, labelKey, formatter]) => { const value = plan.entitlements[key]; const enabled = typeof value === "boolean" ? value : Array.isArray(value) ? value.length > 0 : value !== 0; return <li key={key} className="flex items-start gap-3 text-sm text-slate-600">{enabled ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}<span>{t(labelKey)}{formatter ? `: ${formatEntitlement(formatter, value)}` : ""}</span></li>; })}</ul><button type="button" disabled={current || plan.key === "free"} onClick={() => checkout(plan)} className={`mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-black sm:mt-7 ${current || plan.key === "free" ? "bg-slate-100 text-slate-500" : "bg-orange-500 text-white hover:bg-orange-600"} disabled:cursor-not-allowed disabled:opacity-70`}>{current ? t("currentMonthlyPlan") : plan.key === "free" ? t("included") : t("choosePlan", { plan: plan.name })}</button></article>; })}
    </section>
    <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-[28px] sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-black text-slate-950">{t("billingHistory")}</h2><button type="button" onClick={() => setBillingOpen((value) => !value)} aria-expanded={billingOpen} className="min-h-11 rounded-xl border border-orange-200 px-3 text-sm font-bold text-orange-600 md:hidden">{billingOpen ? t("close") : t("viewAll")}</button></div>{billingOpen ? <div className="mt-4 space-y-3 md:hidden">{transactions.length ? transactions.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-950">{item.planName}</h3><p className="mt-1 text-sm capitalize text-slate-500">{item.billingCycle}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold capitalize text-slate-700">{String(item.status).replaceAll("_", " ")}</span></div><div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-3"><strong className="text-slate-950">{money(item.amount, formatLocale)}</strong><time className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString(formatLocale)}</time></div></article>) : <p className="rounded-2xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">{t("noCandidatePayments")}</p>}</div> : null}<div className="mt-4 hidden overflow-x-auto md:block"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-500">{["plan", "cycle", "amount", "status", "date"].map((key) => <th key={key} className="px-3 py-3">{t(key)}</th>)}</tr></thead><tbody>{transactions.length ? transactions.map((item) => <tr key={item.id} className="border-b"><td className="px-3 py-4 font-bold">{item.planName}</td><td className="px-3 py-4 capitalize">{item.billingCycle}</td><td className="px-3 py-4">{money(item.amount, formatLocale)}</td><td className="px-3 py-4 capitalize">{String(item.status).replaceAll("_", " ")}</td><td className="px-3 py-4">{new Date(item.createdAt).toLocaleDateString(formatLocale)}</td></tr>) : <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-500">{t("noCandidatePayments")}</td></tr>}</tbody></table></div></section>
    <p className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-800"><strong>{t("trustNote")}:</strong> {t("trustNoteText")}</p>
  </div>;
}
