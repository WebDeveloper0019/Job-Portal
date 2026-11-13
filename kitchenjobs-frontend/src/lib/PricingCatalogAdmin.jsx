"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Check, CircleHelp, CreditCard, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { addRecruiterCartItem } from "@/lib/recruiterCart";

const money = (paise, locale) => {
  const amount = Number(paise || 0);
  const digits = Math.abs(amount) % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat(locale, { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount / 100);
};
const number = (value, locale) => Number(value || 0).toLocaleString(locale);
const allowance = (value, locale, unlimited) => Number(value) >= 999999 ? unlimited : number(value, locale);
const TALENT_POOL_PURCHASES_ENABLED = false;
const selectClass = "mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 outline-none focus:border-orange-400";

function FeaturedHelp({ label, t }) {
  return <details className="min-w-0 flex-1"><summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium text-gray-700"><span>{label}</span><CircleHelp className="h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" /><span className="sr-only">{t("pricingFeaturedLearn")}</span></summary><p className="mt-2 rounded-lg bg-orange-50 p-2.5 text-xs font-normal leading-5 text-gray-600">{t("pricingFeaturedExplanation")}</p></details>;
}

function Feature({ children, featured = false, enabled = true, t }) {
  return <li className={`flex gap-2 text-sm ${enabled ? "text-gray-600" : "text-gray-400"}`}>{enabled ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />}{featured ? <FeaturedHelp label={children} t={t} /> : <span>{children}</span>}</li>;
}

function ProductCard({ title, price, originalPrice, offerLabel, suffix, children, onAdd, action, highlighted = false }) {
  return <article className={`flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm ${highlighted ? "border-orange-300" : "border-gray-200"}`}><h3 className="text-lg font-bold text-gray-900">{title}</h3>{originalPrice ? <div className="mt-3 text-sm font-bold text-emerald-700">{offerLabel}<span className="ml-2 text-gray-400 line-through">{originalPrice}</span></div> : null}<div className={originalPrice ? "mt-1" : "mt-3"}><span className="text-3xl font-black text-gray-900">{price}</span><span className="ml-1 text-sm text-gray-500">{suffix}</span></div><div className="mt-5 flex-1">{children}</div><button type="button" onClick={onAdd} className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 py-3 text-sm font-bold text-white hover:bg-orange-600"><CreditCard className="h-4 w-4" />{action}</button></article>;
}

export default function PricingCatalog({ authenticated = false, currentPlan = "", currentPlanCycle = "" }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("ui");
  const [catalog, setCatalog] = useState(null);
  const [job, setJob] = useState({ jobCredits: 5, featuredCredits: 1, durationDays: 30, customQuestions: 3 });
  const [resume, setResume] = useState({ searches: 100, unlocks: 25 });
  const [ai, setAi] = useState({ credits: 100 });

  useEffect(() => { apiFetch("/billing/recruiter-catalog").then((r) => r.json()).then((result) => { const next = result.data || null; setCatalog(next); if (!next?.products) return; setJob({ jobCredits: next.products.customJob.jobCredits[0], featuredCredits: next.products.customJob.featuredCredits[0], durationDays: next.products.customJob.durationDays[0], customQuestions: next.products.customJob.customQuestions[0] }); setResume({ searches: next.products.resumeDatabase.searches[0], unlocks: next.products.resumeDatabase.unlocks[0] }); setAi({ credits: next.products.aiHiring.credits[0] }); }).catch(() => setCatalog(null)); }, []);

  const pricing = catalog?.pricing;
  const jobPrice = pricing ? job.jobCredits * (pricing.jobCredit + pricing.duration[job.durationDays] + pricing.customQuestions[job.customQuestions]) + job.featuredCredits * pricing.featuredCredit : 0;
  const resumePrice = pricing ? pricing.resumeSearches[resume.searches] + pricing.candidateUnlocks[resume.unlocks] : 0;
  const aiPrice = pricing ? pricing.aiCredits[ai.credits] : 0;
  const offer = (key, original) => { const item = catalog?.addonOfferPricing?.[key]?.monthly; return item?.offerApplied ? { amount: Math.round(original * (100 - Number(item.discountPercent || 0)) / 100), original, applied: true, label: item.offerLabel } : { amount: original, original, applied: false, label: "" }; };
  const buy = (item) => { addRecruiterCartItem({ ...item, billingCycle: "monthly" }); router.push(authenticated ? "/recruiter/checkout" : "/recruiter/register?next=%2Frecruiter%2Fcheckout"); };
  const plans = (catalog?.products?.jobPlans || []).filter((plan) => plan.enabled && plan.monthlyEnabled);
  const options = catalog?.products;
  const features = (plan) => {
    const ent = plan.entitlements || {};
    const value = (key) => Number(ent[key] || 0);
    const count = (key) => allowance(ent[key], locale, t("unlimited"));
    return [
      ["jobCredits", t("pricingJobPostingCredits", { count: count("jobCredits") }), value("jobCredits") > 0],
      ["activeJobLimit", t("pricingActiveJobs", { count: count("activeJobLimit") }), value("activeJobLimit") > 0],
      ["durationDays", t("pricingJobDuration", { count: count("durationDays") }), value("durationDays") > 0],
      ["featuredCredits", t("pricingFeaturedCredits", { count: count("featuredCredits") }), value("featuredCredits") > 0, true],
      ["resumeSearches", t("pricingResumeDatabaseUnavailable"), false],
      ["candidateUnlocks", t("pricingCandidateUnlocks", { count: count("candidateUnlocks") }), value("candidateUnlocks") > 0],
      ["interviewCredits", t("pricingInterviewCredits", { count: count("interviewCredits") }), value("interviewCredits") > 0],
      ["aiCredits", t("pricingAiCredits", { count: count("aiCredits") }), value("aiCredits") > 0],
      ["endorsementCredits", t("pricingEndorsementCredits", { count: count("endorsementCredits") }), value("endorsementCredits") > 0],
      ["customQuestions", t("pricingCustomQuestionsCount", { count: count("customQuestions") }), value("customQuestions") > 0],
      ["analyticsLevel", t("pricingAnalytics", { level: String(ent.analyticsLevel || "basic") }), Boolean(ent.analyticsLevel)]
    ];
  };
  const jobOffer = offer("customJob", jobPrice);
  const resumeOffer = offer("resumeDatabase", resumePrice);
  const aiOffer = offer("aiHiring", aiPrice);

  return <div className="space-y-12">
    <p className="rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm font-bold text-orange-800">Displayed prices exclude GST. The final tax and payable total are shown at checkout.</p>
    <div className="mx-auto w-fit rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700">{t("pricingMonthlyOnly")}</div>
    <section><div className="mb-5"><p className="text-sm font-bold uppercase tracking-wide text-orange-600">{t("pricingJobPlans")}</p><h2 className="mt-1 text-2xl font-bold text-gray-900">{t("pricingChoosePlan")}</h2></div><div className="grid gap-5 md:grid-cols-3">{plans.map((plan) => { const pp = plan.monthlyPricing; const original = pp?.originalAmount ?? plan.monthlyAmount; const isCurrent = String(currentPlan).toLowerCase() === plan.name.toLowerCase() && (!currentPlanCycle || currentPlanCycle === "monthly"); return <ProductCard key={plan.key} title={plan.name} price={money(pp?.amount ?? original, locale)} originalPrice={pp?.offerApplied ? money(original, locale) : ""} offerLabel={pp?.offerLabel} suffix={t("pricingPerMonth")} highlighted={plan.key === "growth"} action={isCurrent ? t("extendCurrentPlan") : t("buyNow")} onAdd={() => buy({ type: "job_plan", planKey: plan.key })}><ul className="space-y-3">{features(plan).map(([key, feature, enabled, featured]) => <Feature key={key} enabled={enabled} featured={featured} t={t}>{feature}</Feature>)}</ul></ProductCard>; })}</div></section>
    {options && pricing ? <section><div className="mb-5"><p className="text-sm font-bold uppercase tracking-wide text-orange-600">{t("pricingCustomPlan")}</p><h2 className="mt-1 text-2xl font-bold text-gray-900">{t("pricingBuildNeeded")}</h2></div><div className="grid gap-5 lg:grid-cols-3">
      {catalog.availability?.customJobMonthly ? <ProductCard title={t("pricingCustomListings")} price={money(jobOffer.amount, locale)} originalPrice={jobOffer.applied ? money(jobOffer.original, locale) : ""} offerLabel={jobOffer.label} suffix={t("pricingPerMonth")} action={t("buyNow")} onAdd={() => buy({ type: "custom_job", ...job })}><div className="space-y-3"><label className="block text-sm font-semibold text-gray-700">{t("pricingJobCredits")}<select className={selectClass} value={job.jobCredits} onChange={(e) => setJob({ ...job, jobCredits: Number(e.target.value) })}>{options.customJob.jobCredits.map((v) => <option key={v}>{v}</option>)}</select></label><div><label className="block text-sm font-semibold text-gray-700">{t("pricingFeaturedCreditsLabel")}<select className={selectClass} value={job.featuredCredits} onChange={(e) => setJob({ ...job, featuredCredits: Number(e.target.value) })}>{options.customJob.featuredCredits.map((v) => <option key={v}>{v}</option>)}</select></label><div className="mt-2 text-sm"><FeaturedHelp label={t("pricingFeaturedMeaning")} t={t} /></div></div><label className="block text-sm font-semibold text-gray-700">{t("pricingListingDuration")}<select className={selectClass} value={job.durationDays} onChange={(e) => setJob({ ...job, durationDays: Number(e.target.value) })}>{options.customJob.durationDays.map((v) => <option key={v} value={v}>{t("daysCount", { count: v })}</option>)}</select></label><label className="block text-sm font-semibold text-gray-700">{t("pricingCustomQuestionsLabel")}<select className={selectClass} value={job.customQuestions} onChange={(e) => setJob({ ...job, customQuestions: Number(e.target.value) })}>{options.customJob.customQuestions.map((v) => <option key={v} value={v}>{v || t("defaultOnly")}</option>)}</select></label></div></ProductCard> : null}
      {TALENT_POOL_PURCHASES_ENABLED && catalog.availability?.resumeDatabaseMonthly ? <ProductCard title={t("pricingResumeAccess")} price={money(resumeOffer.amount, locale)} originalPrice={resumeOffer.applied ? money(resumeOffer.original, locale) : ""} offerLabel={resumeOffer.label} suffix={t("pricingPerMonth")} action={t("buyNow")} onAdd={() => buy({ type: "resume_addon", ...resume })}><label className="block text-sm font-semibold text-gray-700">{t("pricingContactUnlocks")}<select className={selectClass} value={resume.unlocks} onChange={(e) => setResume({ ...resume, unlocks: Number(e.target.value) })}>{options.resumeDatabase.unlocks.map((v) => <option key={v} value={v}>{number(v, locale)}</option>)}</select></label><p className="mt-3 text-xs text-gray-500">{t("pricingResumeExplanation")}</p></ProductCard> : <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-slate-50 p-5 opacity-80"><p className="text-xs font-black uppercase tracking-[0.14em] text-amber-700">{t("temporarilyUnavailable")}</p><h3 className="mt-2 text-lg font-bold text-slate-900">{t("pricingTalentPoolCredits")}</h3><p className="mt-3 flex-1 text-sm leading-6 text-slate-600">{t("pricingTalentPoolPausedText")}</p><button type="button" disabled className="mt-6 rounded-xl bg-slate-200 px-4 py-3 text-sm font-bold text-slate-500">{t("purchasesPaused")}</button></article>}
      {catalog.availability?.aiHiringMonthly ? <ProductCard title={t("pricingMatchingAddon")} price={money(aiOffer.amount, locale)} originalPrice={aiOffer.applied ? money(aiOffer.original, locale) : ""} offerLabel={aiOffer.label} suffix={t("pricingPerMonth")} action={t("buyNow")} onAdd={() => buy({ type: "ai_addon", ...ai })}><label className="block text-sm font-semibold text-gray-700">{t("pricingMatchCredits")}<select className={selectClass} value={ai.credits} onChange={(e) => setAi({ credits: Number(e.target.value) })}>{options.aiHiring.credits.map((v) => <option key={v} value={v}>{number(v, locale)}</option>)}</select></label><ul className="space-y-3 pt-4"><Feature t={t}>{t("pricingDeterministicScoring")}</Feature><Feature t={t}>{t("pricingCandidateRanking")}</Feature><Feature t={t}>{t("pricingExplainableInsights")}</Feature></ul></ProductCard> : null}
    </div></section> : <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500">{t("loadingCurrentPrices")}</div>}
  </div>;
}
