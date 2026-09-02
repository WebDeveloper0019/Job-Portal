"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BriefcaseBusiness, Check, Copy, Sparkles, UserRound, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/i18n/useLanguage";

const STORAGE_KEY = "kitchenjobs_launch_offer_v2_seen";
const defaults = {
  candidate: { code: "KJPREMIUM100", planKey: "premium", billingCycle: "monthly", durationDays: 30, maxRedemptions: 100 },
  recruiter: { code: "KJHIRE100", planKey: "growth", billingCycle: "monthly", durationDays: 30, maxRedemptions: 100 },
};
export default function LaunchOfferPopup() {
  const t = useTranslations("promotions");
  const { localeHref } = useLanguage();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const [promotions, setPromotions] = useState(defaults);
  const candidate = promotions.candidate;
  const recruiter = promotions.recruiter;
  const candidateHref = candidate ? localeHref(`/candidate/checkout?plan=${candidate.planKey}&cycle=${candidate.billingCycle}&coupon=${encodeURIComponent(candidate.code)}`) : "";
  const recruiterHref = recruiter ? `/recruiter/checkout?plan=${recruiter.planKey}&cycle=${recruiter.billingCycle}&coupon=${encodeURIComponent(recruiter.code)}` : "";

  useEffect(() => {
    let shouldOpen = true;
    try {
      shouldOpen = !localStorage.getItem(STORAGE_KEY);
    } catch {}
    if (!shouldOpen) return undefined;
    const timer = window.setTimeout(() => setOpen(true), 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => { fetch("/api/proxy/promotions/featured").then((r) => r.json()).then((r) => { if (r?.data?.promotions) { setPromotions(r.data.promotions); if (!Object.keys(r.data.promotions).length) setOpen(false); } }).catch(() => {}); }, []);
  const dismiss = () => { try { localStorage.setItem(STORAGE_KEY, "1"); } catch {} setOpen(false); };
  useEffect(() => { if (!open) return; const key = (event) => event.key === "Escape" && dismiss(); document.addEventListener("keydown", key); return () => document.removeEventListener("keydown", key); }, [open]);
  const copyCode = async (type, code) => { try { await navigator.clipboard.writeText(code); setCopied(type); setTimeout(() => setCopied(""), 1600); } catch {} };
  if (!open) return null;

  return <div className="fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && dismiss()}>
    <section role="dialog" aria-modal="true" aria-labelledby="launch-title" className="relative my-auto grid max-h-[calc(100dvh-24px)] w-full max-w-[760px] overflow-y-auto rounded-[22px] bg-white shadow-2xl md:grid-cols-[260px_1fr]">
      <button onClick={dismiss} aria-label={t("close")} className="absolute end-3 top-3 z-20 grid h-10 w-10 place-items-center rounded-full bg-white/95 text-slate-600 shadow"><X size={19} /></button>
      <div className="relative hidden min-h-[410px] bg-[#fff8ee] md:block"><Image src="/images/promotions/kitchenjobs-launch-offer.png" alt={t("imageAlt")} fill priority sizes="260px" className="object-contain p-2" /></div>
      <div className="p-4 sm:p-5">
        <p className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-orange-700"><Sparkles size={14} />{t("eyebrow")}</p>
        <h2 id="launch-title" className="mt-2 pe-8 text-xl font-black leading-tight text-slate-950 sm:text-2xl">{t("title")}</h2>
        <p className="mt-1.5 text-xs leading-5 text-slate-600">{t("subtitle")}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-1">
          {[["candidate", candidate, UserRound, t("candidateOffer")], ["recruiter", recruiter, BriefcaseBusiness, t("recruiterOffer")]].filter(([, promo]) => promo).map(([type, promo, Icon, label]) => <div key={type} className="rounded-xl border border-slate-200 p-2.5"><div className="flex items-center gap-2 text-sm font-black text-slate-900"><Icon size={16} className="text-orange-600" />{label}<span className="ms-auto text-[11px] font-semibold text-slate-500">{t("limits", {days:promo.durationDays, count:promo.maxRedemptions})}</span></div><button type="button" onClick={() => copyCode(type, promo.code)} className="mt-2 flex h-9 w-full items-center justify-between rounded-lg bg-slate-950 px-3 font-mono text-xs font-black text-white"><span>{promo.code}</span><span className="flex items-center gap-1 font-sans text-[11px] text-amber-300">{copied === type ? <Check size={13} /> : <Copy size={13} />}{copied === type ? t("copied") : t("copy")}</span></button></div>)}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">{candidate ? <Link href={candidateHref} onClick={dismiss} className="grid h-11 place-items-center rounded-xl bg-orange-500 px-3 text-center text-sm font-black text-white hover:bg-orange-600">{t("claimCandidate")}</Link> : null}{recruiter ? <Link href={recruiterHref} onClick={dismiss} className="grid h-11 place-items-center rounded-xl border border-slate-300 px-3 text-center text-sm font-black text-slate-800 hover:bg-slate-50">{t("claimRecruiter")}</Link> : null}</div>
      </div>
    </section>
  </div>;
}
