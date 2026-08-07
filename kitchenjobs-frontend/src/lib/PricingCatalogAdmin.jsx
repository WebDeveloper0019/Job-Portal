"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleHelp, CreditCard } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { addRecruiterCartItem } from "@/lib/recruiterCart";

const money = (paise) => `₹${Math.round(Number(paise || 0) / 100).toLocaleString("en-IN")}`;
const annualPrice = (monthly, explicit) => explicit || monthly * 10;
const allowance = (value) => Number(value) >= 999999 ? "Unlimited" : Number(value || 0).toLocaleString("en-IN");
const TALENT_POOL_PURCHASES_ENABLED = false;
const featuresForPlan = (plan) => {
  const entitlements = plan.entitlements || {};
  return [
    `${allowance(entitlements.activeJobLimit)} active jobs`,
    `${allowance(entitlements.featuredCredits)} featured credits`,
    `${allowance(entitlements.interviewCredits)} interview credits`,
    `${allowance(entitlements.customQuestions)} custom questions per job`,
    `${String(entitlements.analyticsLevel || "basic").replace(/^./, (letter) => letter.toUpperCase())} analytics`,
  ];
};

const selectClass = "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 outline-none focus:border-orange-400";

function CycleToggle({ value, onChange }) {
  return (
    <div className="mx-auto flex w-fit rounded-xl border border-gray-200 bg-white p-1">
      {["monthly", "annual"].map((cycle) => (
        <button key={cycle} type="button" onClick={() => onChange(cycle)} className={`rounded-lg px-4 py-2 text-sm font-bold capitalize ${value === cycle ? "bg-gray-900 text-white" : "text-gray-600"}`}>
          {cycle}{cycle === "annual" ? " · 2 months free" : ""}
        </button>
      ))}
    </div>
  );
}

function FeaturedCreditsHelp({ label }) {
  return (
    <details className="min-w-0 flex-1">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium text-gray-700">
        <span>{label}</span>
        <CircleHelp className="h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" />
        <span className="sr-only">Learn what featured means</span>
      </summary>
      <p className="mt-2 rounded-lg bg-orange-50 p-2.5 text-xs font-normal leading-5 text-gray-600">
        A featured job or internship receives highlighted priority placement in relevant
        KitchenJobs listings. Activating it uses one featured credit and requires an active
        listing. Extra visibility does not guarantee applications.
      </p>
    </details>
  );
}

function Feature({ children, featured = false }) {
  return (
    <li className="flex gap-2 text-sm text-gray-600">
      <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
      {featured ? <FeaturedCreditsHelp label={children} /> : children}
    </li>
  );
}

function ProductCard({ title, price, originalPrice, offerLabel, suffix, children, onAdd, action = "Buy now", highlighted = false }) {
  return (
    <article className={`flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm ${highlighted ? "border-orange-300" : "border-gray-200"}`}>
      <h3 className="text-lg font-bold text-gray-900">{title}</h3>
      {originalPrice ? <div className="mt-3 text-sm font-bold text-emerald-700">{offerLabel}<span className="ml-2 text-gray-400 line-through">{originalPrice}</span></div> : null}
      <div className={originalPrice ? "mt-1" : "mt-3"}><span className="text-3xl font-black text-gray-900">{price}</span><span className="ml-1 text-sm text-gray-500">{suffix}</span></div>
      <div className="mt-5 flex-1">{children}</div>
      <button type="button" onClick={onAdd} className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 py-3 text-sm font-bold text-white hover:bg-orange-600">
        <CreditCard className="h-4 w-4" />{action}
      </button>
    </article>
  );
}

export default function PricingCatalog({ authenticated = false, currentPlan = "", currentPlanCycle = "" }) {
  const router = useRouter();
  const [catalog, setCatalog] = useState(null);
  const [cycle, setCycle] = useState("monthly");
  const [job, setJob] = useState({ jobCredits: 5, featuredCredits: 1, durationDays: 30, customQuestions: 3 });
  const [resume, setResume] = useState({ searches: 100, unlocks: 25 });
  const [ai, setAi] = useState({ credits: 100 });

  useEffect(() => {
    apiFetch("/billing/recruiter-catalog")
      .then((response) => response.json())
      .then((result) => {
        const next = result.data || null;
        setCatalog(next);
        if (!next?.products) return;
        setJob({
          jobCredits: next.products.customJob.jobCredits[0],
          featuredCredits: next.products.customJob.featuredCredits[0],
          durationDays: next.products.customJob.durationDays[0],
          customQuestions: next.products.customJob.customQuestions[0],
        });
        setResume({ searches: next.products.resumeDatabase.searches[0], unlocks: next.products.resumeDatabase.unlocks[0] });
        setAi({ credits: next.products.aiHiring.credits[0] });
      })
      .catch(() => setCatalog(null));
  }, []);

  const pricing = catalog?.pricing;
  const factor = cycle === "annual" ? 10 : 1;
  const jobPrice = pricing ? factor * (job.jobCredits * (pricing.jobCredit + pricing.duration[job.durationDays] + pricing.customQuestions[job.customQuestions]) + job.featuredCredits * pricing.featuredCredit) : 0;
  const resumePrice = pricing ? factor * (pricing.resumeSearches[resume.searches] + pricing.candidateUnlocks[resume.unlocks]) : 0;
  const aiPrice = pricing ? factor * pricing.aiCredits[ai.credits] : 0;
  const addonPrice = (key, originalAmount) => {
    const offer = catalog?.addonOfferPricing?.[key]?.[cycle];
    if (!offer?.offerApplied) return { amount: originalAmount, originalAmount, offerApplied: false, offerLabel: "" };
    return { amount: Math.round(originalAmount * (100 - Number(offer.discountPercent || 0)) / 100), originalAmount, offerApplied: true, offerLabel: offer.offerLabel };
  };
  const jobOffer = addonPrice("customJob", jobPrice);
  const resumeOffer = addonPrice("resumeDatabase", resumePrice);
  const aiOffer = addonPrice("aiHiring", aiPrice);

  const buyNow = (item) => {
    addRecruiterCartItem({ ...item, billingCycle: cycle });
    router.push(authenticated ? "/recruiter/checkout" : "/recruiter/register?next=%2Frecruiter%2Fcheckout");
  };

  const jobPlans = (catalog?.products?.jobPlans || []).filter(
    (plan) => plan.enabled && (cycle === "annual" ? plan.annualEnabled : plan.monthlyEnabled)
  );
  const options = catalog?.products;
  const cycleLabel = cycle === "annual" ? "/year" : "/month";
  const creditMultiplier = cycle === "annual" ? 12 : 1;

  return (
    <div className="space-y-12">
      <CycleToggle value={cycle} onChange={setCycle} />

      <section>
        <div className="mb-5"><p className="text-sm font-bold uppercase tracking-wide text-orange-600">Job listing plans</p><h2 className="mt-1 text-2xl font-bold text-gray-900">Choose a ready-made plan</h2></div>
        <div className="grid gap-5 md:grid-cols-3">
          {jobPlans.map((plan) => {
            const pricing = cycle === "annual" ? plan.annualPricing : plan.monthlyPricing;
            const original = pricing?.originalAmount ?? (cycle === "annual" ? annualPrice(plan.monthlyAmount, plan.annualAmount) : plan.monthlyAmount);
            const offerActive = Boolean(pricing?.offerApplied);
            const price = pricing?.amount ?? original;
            const isCurrent = String(currentPlan).toLowerCase() === plan.name.toLowerCase() && (!currentPlanCycle || currentPlanCycle === cycle);
            return <ProductCard key={plan.key} title={plan.name} price={money(price)} originalPrice={offerActive ? money(original) : ""} offerLabel={pricing?.offerLabel} suffix={cycleLabel} highlighted={plan.key === "growth"} action={isCurrent ? "Extend current plan" : "Buy now"} onAdd={() => buyNow({ type: "job_plan", planKey: plan.key })}>
              <ul className="space-y-3">{featuresForPlan(plan).map((feature) => <Feature key={feature} featured={feature.includes("featured credits")}>{feature}</Feature>)}</ul>
            </ProductCard>;
          })}
        </div>
      </section>

      {options && pricing ? <section>
        <div className="mb-5"><p className="text-sm font-bold uppercase tracking-wide text-orange-600">Custom job listing plan</p><h2 className="mt-1 text-2xl font-bold text-gray-900">Build only what you need</h2></div>
        <div className="grid gap-5 lg:grid-cols-3">
          {catalog.availability?.customJob && catalog.availability?.[`customJob${cycle === "annual" ? "Annual" : "Monthly"}`] ? <ProductCard title="Custom listings" price={money(jobOffer.amount)} originalPrice={jobOffer.offerApplied ? money(jobOffer.originalAmount) : ""} offerLabel={jobOffer.offerLabel} suffix={cycleLabel} onAdd={() => buyNow({ type: "custom_job", ...job })}>
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-700">Job credits<select className={`${selectClass} mt-1`} value={job.jobCredits} onChange={(e) => setJob({ ...job, jobCredits: Number(e.target.value) })}>{options.customJob.jobCredits.map((value) => <option key={value}>{value}</option>)}</select></label>
              <div>
                <label className="block text-sm font-semibold text-gray-700">Featured credits<select className={`${selectClass} mt-1`} value={job.featuredCredits} onChange={(e) => setJob({ ...job, featuredCredits: Number(e.target.value) })}>{options.customJob.featuredCredits.map((value) => <option key={value}>{value}</option>)}</select></label>
                <div className="mt-2 text-sm"><FeaturedCreditsHelp label="What does featured mean?" /></div>
              </div>
              <label className="block text-sm font-semibold text-gray-700">Listing duration<select className={`${selectClass} mt-1`} value={job.durationDays} onChange={(e) => setJob({ ...job, durationDays: Number(e.target.value) })}>{options.customJob.durationDays.map((value) => <option key={value} value={value}>{value} days</option>)}</select></label>
              <label className="block text-sm font-semibold text-gray-700">Custom questions per job<select className={`${selectClass} mt-1`} value={job.customQuestions} onChange={(e) => setJob({ ...job, customQuestions: Number(e.target.value) })}>{options.customJob.customQuestions.map((value) => <option key={value} value={value}>{value || "Default only"}</option>)}</select></label>
              {cycle === "annual" ? <p className="text-xs text-gray-500">Includes {job.jobCredits * creditMultiplier} job credits for the year.</p> : null}
            </div>
          </ProductCard> : null}

          {TALENT_POOL_PURCHASES_ENABLED && catalog.availability?.resumeDatabase && catalog.availability?.[`resumeDatabase${cycle === "annual" ? "Annual" : "Monthly"}`] ? <ProductCard title="Resume Database Access" price={money(resumeOffer.amount)} originalPrice={resumeOffer.offerApplied ? money(resumeOffer.originalAmount) : ""} offerLabel={resumeOffer.offerLabel} suffix={cycleLabel} onAdd={() => buyNow({ type: "resume_addon", ...resume })}>
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-700">Candidate contact unlocks<select className={`${selectClass} mt-1`} value={resume.unlocks} onChange={(e) => setResume({ ...resume, unlocks: Number(e.target.value) })}>{options.resumeDatabase.unlocks.map((value) => <option key={value} value={value}>{value.toLocaleString("en-IN")}</option>)}</select></label>
              <p className="text-xs text-gray-500">Unlimited searches and pagination are included while access is active. Unlock credits reveal candidate contact details.</p>
            </div>
          </ProductCard> : (
            <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-slate-50 p-5 opacity-80">
              <p className="text-xs font-black uppercase tracking-[0.14em] text-amber-700">Temporarily unavailable</p>
              <h3 className="mt-2 text-lg font-bold text-slate-900">Talent Pool credits</h3>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">Talent Pool is temporarily closed due to a technical issue. Credit purchases are paused so you cannot be charged for an unavailable service. Sorry for the inconvenience.</p>
              <button type="button" disabled className="mt-6 rounded-xl bg-slate-200 px-4 py-3 text-sm font-bold text-slate-500">Purchases paused</button>
            </article>
          )}

          {catalog.availability?.aiHiring && catalog.availability?.[`aiHiring${cycle === "annual" ? "Annual" : "Monthly"}`] ? <ProductCard title="Automated Matching Add-on" price={money(aiOffer.amount)} originalPrice={aiOffer.offerApplied ? money(aiOffer.originalAmount) : ""} offerLabel={aiOffer.offerLabel} suffix={cycleLabel} onAdd={() => buyNow({ type: "ai_addon", ...ai })}>
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-700">Rules-based match credits<select className={`${selectClass} mt-1`} value={ai.credits} onChange={(e) => setAi({ credits: Number(e.target.value) })}>{options.aiHiring.credits.map((value) => <option key={value} value={value}>{value.toLocaleString("en-IN")}</option>)}</select></label>
              <ul className="space-y-3 pt-2"><Feature>Deterministic candidate scoring</Feature><Feature>Candidate ranking</Feature><Feature>Explainable match insights</Feature></ul>
            </div>
          </ProductCard> : null}
        </div>
      </section> : <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500">Loading current prices…</div>}
    </div>
  );
}
