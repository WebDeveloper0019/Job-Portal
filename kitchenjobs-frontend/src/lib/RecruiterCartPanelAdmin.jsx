"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { readRecruiterCart, saveRecruiterCart } from "@/lib/recruiterCart";

const money = (paise) => {
  const amount = Number(paise || 0);
  const digits = Math.abs(amount) % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount / 100);
};
const labels = { job_plan: "Job listing plan", custom_job: "Custom job listing credits", resume_addon: "Resume Database Access", ai_addon: "Automated Matching Add-on" };

const itemAmount = (item, catalog) => {
  const pricing = catalog?.pricing;
  const factor = item.billingCycle === "annual" ? 10 : 1;
  if (item.type === "job_plan") {
    const plan = catalog?.products?.jobPlans?.find((entry) => entry.key === item.planKey);
    return item.billingCycle === "annual" ? (plan?.annualAmount || plan?.monthlyAmount * 10) : plan?.monthlyAmount || 0;
  }
  if (!pricing) return 0;
  if (item.type === "custom_job") return factor * (item.jobCredits * (pricing.jobCredit + pricing.duration[item.durationDays] + pricing.customQuestions[item.customQuestions]) + item.featuredCredits * pricing.featuredCredit);
  if (item.type === "resume_addon") return factor * (pricing.resumeSearches[item.searches] + pricing.candidateUnlocks[item.unlocks]);
  if (item.type === "ai_addon") return factor * pricing.aiCredits[item.credits];
  return 0;
};

const itemDescription = (item) => {
  if (item.type === "job_plan") return `${item.planKey} · ${item.billingCycle}`;
  if (item.type === "custom_job") return `${item.jobCredits} job credits · ${item.featuredCredits} featured · ${item.durationDays} days · ${item.customQuestions} custom questions`;
  if (item.type === "resume_addon") return `Database access · ${item.unlocks} contact unlocks · ${item.billingCycle}`;
  if (item.type === "ai_addon") return `${item.credits} rules-based match credits · ${item.billingCycle}`;
  return "";
};

export default function RecruiterCartPanel({ removable = false, onChange }) {
  const [items, setItems] = useState(() => readRecruiterCart().filter((item) => item.type !== "resume_addon"));
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    apiFetch("/billing/recruiter-catalog").then((response) => response.json()).then((result) => setCatalog(result.data || null)).catch(() => setCatalog(null));
  }, []);

  useEffect(() => {
    saveRecruiterCart(items.filter((item) => item.type !== "resume_addon"));
  }, [items]);

  const pricedItems = useMemo(() => items.map((item) => ({ ...item, amount: itemAmount(item, catalog) })), [items, catalog]);
  const baseTotal = pricedItems.reduce((sum, item) => sum + item.amount, 0);
  const gstRate = Number(catalog?.tax?.gstRate || 18);
  const taxAmount = Math.round(baseTotal * gstRate / 100);
  const total = baseTotal + taxAmount;

  useEffect(() => { onChange?.({ items, total, ready: Boolean(catalog) }); }, [items, total, catalog, onChange]);

  const remove = (type) => {
    const next = saveRecruiterCart(items.filter((item) => item.type !== type));
    setItems(next);
  };

  if (!items.length) return <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">Your recruiter cart is empty.</div>;

  return <div className="space-y-3">
    {pricedItems.map((item) => <div key={item.type} className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
      <div><p className="font-bold text-gray-900">{labels[item.type]}</p><p className="mt-1 text-sm capitalize text-gray-500">{itemDescription(item)}</p></div>
      <div className="flex items-center gap-4"><p className="font-black text-gray-900">{catalog ? money(item.amount) : "…"}</p>{removable ? <button type="button" onClick={() => remove(item.type)} className="text-sm font-bold text-red-600">Remove</button> : null}</div>
    </div>)}
    <div className="rounded-2xl bg-gray-900 p-5 text-white"><div className="flex items-center justify-between text-sm text-white/75"><span>Base price</span><span>{catalog ? money(baseTotal) : "…"}</span></div><div className="mt-2 flex items-center justify-between text-sm text-white/75"><span>GST ({gstRate}%)</span><span>{catalog ? money(taxAmount) : "…"}</span></div><div className="mt-4 flex items-center justify-between border-t border-white/15 pt-4"><span className="font-semibold">Total payable</span><span className="text-2xl font-black">{catalog ? money(total) : "…"}</span></div></div>
    <p className="text-xs text-gray-500">Final pricing and entitlements are recalculated securely by KitchenJobs before payment.</p>
  </div>;
}
