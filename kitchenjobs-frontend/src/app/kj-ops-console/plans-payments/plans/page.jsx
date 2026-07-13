"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const inputClass = "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400";
const rupees = (paise) => Number(paise || 0) / 100;
const paise = (value) => Math.max(0, Math.round(Number(value || 0) * 100));
const listText = (values) => (values || []).join(", ");
const parseList = (value, allowZero = false) => [...new Set(String(value).split(",").map((item) => Number(item.trim())).filter((item) => Number.isInteger(item) && (allowZero ? item >= 0 : item > 0)))].sort((a, b) => a - b);
const entitlementFields = [
  ["jobCredits", "Job credits"], ["activeJobLimit", "Active-job limit"], ["featuredCredits", "Featured credits"],
  ["resumeSearches", "Resume searches"], ["candidateUnlocks", "Candidate unlocks"], ["interviewCredits", "Interview credits"],
  ["aiCredits", "AI credits"], ["endorsementCredits", "Endorsements"], ["durationDays", "Job duration days"], ["customQuestions", "Custom questions/job"],
];

function Toggle({ checked, onChange, label }) {
  return <label className="flex items-center gap-2 text-sm font-semibold text-gray-700"><input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-orange-600" />{label}</label>;
}

function PriceMap({ title, values, prices, onChange }) {
  return <div className="rounded-xl border border-gray-200 p-4"><p className="font-bold text-gray-900">{title}</p><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{values.map((value) => <label key={value} className="text-xs font-semibold text-gray-600">{value}<div className="mt-1 flex items-center rounded-xl border border-gray-200 bg-white px-3"><span>₹</span><input type="number" min="0" value={rupees(prices?.[value])} onChange={(event) => onChange(value, paise(event.target.value))} className="w-full px-2 py-2 text-sm outline-none" /></div></label>)}</div></div>;
}

export default function AdminPlansPage() {
  const [plans, setPlans] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    setLoading(true); setError("");
    try {
      const response = await apiFetch("/admin/plans");
      const result = await readApiJson(response, "Unable to load plans.");
      setPlans(result.data?.plans || []); setCatalog(result.data?.billingCatalog || null);
    } catch (requestError) { setError(requestError.message || "Unable to load plans."); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const updateCatalog = (updater) => setCatalog((current) => updater(structuredClone(current)));
  const updatePlan = (index, field, value) => updateCatalog((next) => { next.products.jobPlans[index][field] = value; return next; });
  const updatePlanEntitlement = (index, field, value) => updateCatalog((next) => { next.products.jobPlans[index].entitlements[field] = Math.max(0, Number(value || 0)); return next; });
  const updateAvailability = (field, value) => updateCatalog((next) => { next.availability[field] = value; return next; });
  const updateOptions = (section, field, value, allowZero = false) => updateCatalog((next) => { next.products[section][field] = parseList(value, allowZero); return next; });
  const updatePriceMap = (field, key, value) => updateCatalog((next) => { next.pricing[field][key] = value; return next; });

  const save = async () => {
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await apiFetch("/admin/plans", { method: "PATCH", body: JSON.stringify({ billingCatalog: catalog }) });
      const result = await readApiJson(response, "Unable to save plans.");
      setCatalog(result.data?.billingCatalog || catalog); setMessage(result.message || "Plans updated successfully.");
    } catch (requestError) { setError(requestError.message || "Unable to save plans."); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="rounded-2xl bg-white p-10 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div>;

  return <div className="min-w-0 space-y-6 overflow-x-hidden">
    <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Plans & Payments</p><h1 className="mt-1 text-2xl font-black text-gray-900">Recruiter plan configuration</h1><p className="mt-2 text-sm text-gray-500">Changes apply to public pricing, recruiter cards, server quotes and CCAvenue checkout.</p></div><button type="button" onClick={save} disabled={saving || !catalog} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{saving ? "Saving…" : "Save all changes"}</button></div>
    {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</div> : null}
    {message ? <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">{message}</div> : null}

    {catalog ? <>
      <section className="rounded-2xl border border-gray-200 bg-white p-5"><h2 className="text-lg font-black text-gray-900">Ready-made job plans</h2><p className="mt-1 text-sm text-gray-500">Use 999999 for an effectively unlimited credit allowance.</p><div className="mt-5 grid gap-4 xl:grid-cols-3">{catalog.products.jobPlans.map((plan, index) => <div key={plan.key} className="rounded-2xl border border-gray-200 p-4"><h3 className="text-lg font-black text-gray-900">{plan.name}</h3><div className="mt-4 space-y-3"><Toggle checked={plan.enabled} onChange={(value) => updatePlan(index, "enabled", value)} label="Visible and purchasable" /><Toggle checked={plan.monthlyEnabled} onChange={(value) => updatePlan(index, "monthlyEnabled", value)} label="Monthly available" /><Toggle checked={plan.annualEnabled} onChange={(value) => updatePlan(index, "annualEnabled", value)} label="Annual available" /><label className="block text-sm font-semibold text-gray-700">Monthly price (₹)<input className={`${inputClass} mt-1`} type="number" min="0" value={rupees(plan.monthlyAmount)} onChange={(event) => updatePlan(index, "monthlyAmount", paise(event.target.value))} /></label><label className="block text-sm font-semibold text-gray-700">Annual price (₹)<input className={`${inputClass} mt-1`} type="number" min="0" value={rupees(plan.annualAmount)} onChange={(event) => updatePlan(index, "annualAmount", paise(event.target.value))} /></label><div className="grid gap-2 sm:grid-cols-2">{entitlementFields.map(([field, label]) => <label key={field} className="text-xs font-semibold text-gray-600">{label}<input className={`${inputClass} mt-1`} type="number" min="0" max="999999" value={plan.entitlements[field]} onChange={(event) => updatePlanEntitlement(index, field, event.target.value)} /></label>)}</div><label className="block text-sm font-semibold text-gray-700">Analytics level<select className={`${inputClass} mt-1`} value={plan.entitlements.analyticsLevel} onChange={(event) => updateCatalog((next) => { next.products.jobPlans[index].entitlements.analyticsLevel = event.target.value; return next; })}><option value="basic">Basic</option><option value="advanced">Advanced</option><option value="enterprise">Enterprise</option></select></label></div></div>)}</div></section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5"><h2 className="text-lg font-black text-gray-900">Custom job listing builder</h2><div className="mt-4"><Toggle checked={catalog.availability.customJob} onChange={(value) => updateAvailability("customJob", value)} label="Show custom job plans" /></div><div className="mt-4 grid gap-4 md:grid-cols-2"><label className="text-sm font-semibold text-gray-700">Job credit choices<input className={`${inputClass} mt-1`} value={listText(catalog.products.customJob.jobCredits)} onChange={(event) => updateOptions("customJob", "jobCredits", event.target.value)} /></label><label className="text-sm font-semibold text-gray-700">Featured credit choices<input className={`${inputClass} mt-1`} value={listText(catalog.products.customJob.featuredCredits)} onChange={(event) => updateOptions("customJob", "featuredCredits", event.target.value, true)} /></label><label className="text-sm font-semibold text-gray-700">Duration choices in days<input className={`${inputClass} mt-1`} value={listText(catalog.products.customJob.durationDays)} onChange={(event) => updateOptions("customJob", "durationDays", event.target.value)} /></label><label className="text-sm font-semibold text-gray-700">Custom questions per job<input className={`${inputClass} mt-1`} value={listText(catalog.products.customJob.customQuestions)} onChange={(event) => updateOptions("customJob", "customQuestions", event.target.value, true)} /></label><label className="text-sm font-semibold text-gray-700">Price per job credit (₹)<input className={`${inputClass} mt-1`} type="number" min="0" value={rupees(catalog.pricing.jobCredit)} onChange={(event) => updateCatalog((next) => { next.pricing.jobCredit = paise(event.target.value); return next; })} /></label><label className="text-sm font-semibold text-gray-700">Price per featured credit (₹)<input className={`${inputClass} mt-1`} type="number" min="0" value={rupees(catalog.pricing.featuredCredit)} onChange={(event) => updateCatalog((next) => { next.pricing.featuredCredit = paise(event.target.value); return next; })} /></label></div><div className="mt-4 grid gap-4 lg:grid-cols-2"><PriceMap title="Duration add-on price per job" values={catalog.products.customJob.durationDays} prices={catalog.pricing.duration} onChange={(key, value) => updatePriceMap("duration", key, value)} /><PriceMap title="Screening-question add-on price per job" values={catalog.products.customJob.customQuestions} prices={catalog.pricing.customQuestions} onChange={(key, value) => updatePriceMap("customQuestions", key, value)} /></div></section>

      <section className="grid gap-5 xl:grid-cols-2"><div className="rounded-2xl border border-gray-200 bg-white p-5"><h2 className="text-lg font-black text-gray-900">Resume Database Access</h2><div className="mt-4"><Toggle checked={catalog.availability.resumeDatabase} onChange={(value) => updateAvailability("resumeDatabase", value)} label="Show and sell database access" /></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-gray-700">Search-credit choices<input className={`${inputClass} mt-1`} value={listText(catalog.products.resumeDatabase.searches)} onChange={(event) => updateOptions("resumeDatabase", "searches", event.target.value)} /></label><label className="text-sm font-semibold text-gray-700">Unlock-credit choices<input className={`${inputClass} mt-1`} value={listText(catalog.products.resumeDatabase.unlocks)} onChange={(event) => updateOptions("resumeDatabase", "unlocks", event.target.value)} /></label></div><div className="mt-4 space-y-4"><PriceMap title="Resume-search bundle prices" values={catalog.products.resumeDatabase.searches} prices={catalog.pricing.resumeSearches} onChange={(key, value) => updatePriceMap("resumeSearches", key, value)} /><PriceMap title="Contact-unlock bundle prices" values={catalog.products.resumeDatabase.unlocks} prices={catalog.pricing.candidateUnlocks} onChange={(key, value) => updatePriceMap("candidateUnlocks", key, value)} /></div></div><div className="rounded-2xl border border-gray-200 bg-white p-5"><h2 className="text-lg font-black text-gray-900">AI Hiring Add-ons</h2><div className="mt-4"><Toggle checked={catalog.availability.aiHiring} onChange={(value) => updateAvailability("aiHiring", value)} label="Show and sell AI add-ons" /></div><label className="mt-4 block text-sm font-semibold text-gray-700">AI-credit choices<input className={`${inputClass} mt-1`} value={listText(catalog.products.aiHiring.credits)} onChange={(event) => updateOptions("aiHiring", "credits", event.target.value)} /></label><div className="mt-4"><PriceMap title="AI-credit bundle prices" values={catalog.products.aiHiring.credits} prices={catalog.pricing.aiCredits} onChange={(key, value) => updatePriceMap("aiCredits", key, value)} /></div></div></section>
      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-black text-gray-900">Add-on billing-cycle availability</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="space-y-2"><p className="font-bold text-gray-800">Custom listings</p><Toggle checked={catalog.availability.customJobMonthly} onChange={(value) => updateAvailability("customJobMonthly", value)} label="Monthly" /><Toggle checked={catalog.availability.customJobAnnual} onChange={(value) => updateAvailability("customJobAnnual", value)} label="Annual" /></div>
          <div className="space-y-2"><p className="font-bold text-gray-800">Resume Database</p><Toggle checked={catalog.availability.resumeDatabaseMonthly} onChange={(value) => updateAvailability("resumeDatabaseMonthly", value)} label="Monthly" /><Toggle checked={catalog.availability.resumeDatabaseAnnual} onChange={(value) => updateAvailability("resumeDatabaseAnnual", value)} label="Annual" /></div>
          <div className="space-y-2"><p className="font-bold text-gray-800">AI Hiring</p><Toggle checked={catalog.availability.aiHiringMonthly} onChange={(value) => updateAvailability("aiHiringMonthly", value)} label="Monthly" /><Toggle checked={catalog.availability.aiHiringAnnual} onChange={(value) => updateAvailability("aiHiringAnnual", value)} label="Annual" /></div>
        </div>
      </section>
    </> : null}

    <section className="rounded-2xl border border-gray-200 bg-white p-5"><h2 className="text-lg font-black text-gray-900">Current entitlement usage</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{plans.map((plan) => <div key={plan.key} className="rounded-xl bg-gray-50 p-4"><p className="font-black text-gray-900">{plan.name}</p><p className="mt-2 text-sm text-gray-600">{plan.stats?.transactions || 0} purchases</p><p className="text-sm text-gray-600">{plan.activeJobLimit} active jobs</p></div>)}</div></section>
  </div>;
}
