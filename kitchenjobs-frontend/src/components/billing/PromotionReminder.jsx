"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Gift } from "lucide-react";

const defaults = { candidate: { code: "KJPREMIUM100", planKey: "premium", billingCycle: "monthly", durationDays: 30, maxRedemptions: 100 }, recruiter: { code: "KJHIRE100", planKey: "growth", billingCycle: "monthly", durationDays: 30, maxRedemptions: 100 } };
const reminderText = {
  en: { days: "days", free: "free", first: "First", candidates: "candidates", recruiters: "recruiters", rule: "one use per verified account · no auto-renewal", use: "Use offer" },
  hi: { days: "दिन", free: "मुफ़्त", first: "पहले", candidates: "उम्मीदवार", recruiters: "भर्तीकर्ता", rule: "एक सत्यापित खाते पर एक बार · ऑटो-रिन्यू नहीं", use: "ऑफ़र पाएं" },
  hinglish: { days: "days", free: "free", first: "Pehle", candidates: "candidates", recruiters: "recruiters", rule: "ek verified account par ek baar · auto-renewal nahi", use: "Offer lein" },
};
export default function PromotionReminder({ accountType, hrefPrefix = "", language = "en" }) {
  const [promotion, setPromotion] = useState(defaults[accountType]);
  const [copied, setCopied] = useState(false);
  useEffect(() => { fetch("/api/proxy/promotions/featured").then((r) => r.json()).then((r) => setPromotion(r?.data?.promotions?.[accountType] || null)).catch(() => {}); }, [accountType]);
  if (!promotion) return null;
  const href = accountType === "candidate" ? `${hrefPrefix}/candidate/checkout?plan=${promotion.planKey}&cycle=${promotion.billingCycle}&coupon=${encodeURIComponent(promotion.code)}` : `${hrefPrefix}/recruiter/checkout?plan=${promotion.planKey}&cycle=${promotion.billingCycle}&coupon=${encodeURIComponent(promotion.code)}`;
  const text = reminderText[language] || reminderText.en;
  const title = `${promotion.durationDays} ${text.days} ${accountType === "candidate" ? "Candidate" : "Recruiter"} ${promotion.planKey} ${text.free}`;
  const copy = async () => { try { await navigator.clipboard.writeText(promotion.code); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
  return <div className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-500 text-white"><Gift size={19} /></span><div><p className="font-black capitalize text-slate-950">{title}</p><p className="mt-1 text-xs text-slate-600">{text.first} {promotion.maxRedemptions || 100} {accountType === "candidate" ? text.candidates : text.recruiters} · {text.rule}</p></div></div><div className="flex gap-2"><button type="button" onClick={copy} className="flex h-10 items-center gap-2 rounded-xl bg-white px-3 font-mono text-xs font-black text-slate-900 ring-1 ring-orange-200">{promotion.code}{copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}</button><Link href={href} className="grid h-10 place-items-center rounded-xl bg-slate-950 px-4 text-xs font-black text-white">{text.use}</Link></div></div>;
}
