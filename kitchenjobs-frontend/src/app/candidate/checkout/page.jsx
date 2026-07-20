"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, CreditCard, ExternalLink, Loader2, LockKeyhole, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/apiClient";
import { StateMessage } from "@/components/ui/kitchen";

const money = (paise) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(paise || 0) / 100);
const fieldClass = "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-50";

const submitToGateway = (checkout) => {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = checkout.url;
  Object.entries(checkout.fields).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = String(value || "");
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
};

function CandidateCheckout() {
  const searchParams = useSearchParams();
  const planKey = searchParams.get("plan") || "";
  const cycle = searchParams.get("cycle") === "yearly" ? "yearly" : "monthly";
  const [data, setData] = useState(null);
  const [billing, setBilling] = useState({ name: "", email: "", phone: "", address: "", city: "", state: "", postalCode: "", country: "India" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [paymentFrame, setPaymentFrame] = useState(null);
  const paymentFrameRef = useRef(null);

  useEffect(() => {
    if (!paymentFrame?.origin) return undefined;
    const resizePaymentFrame = (event) => {
      if (event.origin !== paymentFrame.origin || event.source !== paymentFrameRef.current?.contentWindow) return;
      const requestedHeight = Number(event.data?.newHeight);
      if (!Number.isFinite(requestedHeight)) return;
      setPaymentFrame((current) => current ? { ...current, height: Math.min(1200, Math.max(560, requestedHeight)) } : current);
    };
    window.addEventListener("message", resizePaymentFrame);
    return () => window.removeEventListener("message", resizePaymentFrame);
  }, [paymentFrame?.origin]);

  useEffect(() => {
    Promise.all([apiFetch("/candidate/plans"), apiFetch("/candidate/me")])
      .then(async ([plansResponse, profileResponse]) => {
        const [plansResult, profileResult] = await Promise.all([plansResponse.json().catch(() => ({})), profileResponse.json().catch(() => ({}))]);
        if (!plansResponse.ok || !profileResponse.ok) throw new Error(plansResult.message || profileResult.message || "Unable to prepare checkout.");
        const candidate = profileResult.data?.candidate || {};
        setData(plansResult.data);
        setBilling((current) => ({
          ...current,
          name: candidate.user?.name || "",
          email: candidate.user?.email || "",
          phone: candidate.user?.phone || "",
          city: candidate.currentCity || "",
          country: candidate.country || "India",
        }));
      })
      .catch((requestError) => setError(requestError.message || "Unable to prepare checkout."))
      .finally(() => setLoading(false));
  }, []);

  const plan = useMemo(() => data?.plans?.find((item) => item.key === planKey), [data, planKey]);
  const pricing = plan ? (cycle === "yearly" ? plan.yearlyPricing : plan.monthlyPricing) : null;
  const amount = pricing?.amount ?? (plan ? (cycle === "yearly" ? plan.yearlyAmount : plan.monthlyAmount) : 0);
  const originalAmount = pricing?.originalAmount ?? amount;

  const updateField = (event) => setBilling((current) => ({ ...current, [event.target.name]: event.target.value }));

  const pay = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await apiFetch("/candidate/billing/checkout", { method: "POST", body: JSON.stringify({ planKey: plan.key, billingCycle: cycle, billing }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to start checkout.");
      if (result.data?.checkoutMode === "iframe" && result.data?.iframeUrl) {
        const frameUrl = new URL(result.data.iframeUrl);
        if (!["https://test.ccavenue.com", "https://secure.ccavenue.com"].includes(frameUrl.origin)) throw new Error("Payment gateway address is invalid.");
        setPaymentFrame({ url: frameUrl.toString(), origin: frameUrl.origin, height: 720 });
        setSubmitting(false);
        return;
      }
      if (result.data?.method !== "POST" || !result.data?.url || !result.data?.fields?.encRequest || !result.data?.fields?.access_code) throw new Error("Payment gateway details are incomplete.");
      submitToGateway(result.data);
    } catch (requestError) {
      setError(requestError.message || "Unable to start checkout.");
      setSubmitting(false);
    }
  };

  if (loading) return <StateMessage type="loading" title="Preparing secure checkout" />;
  if (!plan || plan.key === "free") return <StateMessage type="error" title="Plan not available" description="Choose a paid plan before continuing to checkout." />;

  return <div className="mx-auto max-w-6xl space-y-6">
    <Link href="/candidate/plans" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-orange-600"><ArrowLeft size={17} />Back to plans</Link>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <form onSubmit={pay} className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><LockKeyhole size={22} /></div><div><p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">Secure checkout</p><h1 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">Billing details</h1><p className="mt-2 text-sm leading-6 text-slate-500">Review your details here. Payment credentials are entered securely on CCAvenue.</p></div></div>
        {error ? <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p> : null}
        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-bold text-slate-700 sm:col-span-2">Full name<input required name="name" autoComplete="name" maxLength={60} value={billing.name} onChange={updateField} className={fieldClass} /></label>
          <label className="text-sm font-bold text-slate-700">Email<input required type="email" name="email" autoComplete="email" maxLength={70} value={billing.email} onChange={updateField} className={fieldClass} /></label>
          <label className="text-sm font-bold text-slate-700">Phone<input required type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={20} value={billing.phone} onChange={updateField} className={fieldClass} /></label>
          <label className="text-sm font-bold text-slate-700 sm:col-span-2">Billing address<input required name="address" autoComplete="street-address" maxLength={150} value={billing.address} onChange={updateField} className={fieldClass} placeholder="House number, street and area" /></label>
          <label className="text-sm font-bold text-slate-700">City<input required name="city" autoComplete="address-level2" maxLength={60} value={billing.city} onChange={updateField} className={fieldClass} /></label>
          <label className="text-sm font-bold text-slate-700">State<input required name="state" autoComplete="address-level1" maxLength={60} value={billing.state} onChange={updateField} className={fieldClass} /></label>
          <label className="text-sm font-bold text-slate-700">PIN / postal code<input required name="postalCode" autoComplete="postal-code" maxLength={20} value={billing.postalCode} onChange={updateField} className={fieldClass} /></label>
          <label className="text-sm font-bold text-slate-700">Country<input required name="country" autoComplete="country-name" maxLength={60} value={billing.country} onChange={updateField} className={fieldClass} /></label>
        </div>
        <button disabled={submitting} className="mt-7 inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white shadow-lg shadow-orange-100 transition hover:bg-orange-600 disabled:cursor-wait disabled:opacity-70">{submitting ? <Loader2 size={18} className="animate-spin" /> : <ExternalLink size={18} />}{submitting ? "Opening secure payment…" : `Pay ${money(amount)} securely`}</button>
        <p className="mt-3 text-center text-xs leading-5 text-slate-500">Secure payment opens inside KitchenJobs. Bank or UPI authorization is completed through CCAvenue.</p>
      </form>
      <aside className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm lg:sticky lg:top-28">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">Order summary</p><h2 className="mt-3 text-2xl font-black text-slate-950">{plan.name}</h2><p className="mt-1 text-sm font-semibold capitalize text-slate-500">{cycle} membership</p>
        <div className="my-6 border-y border-slate-100 py-5">{pricing?.offerApplied ? <div className="mb-2 flex items-center justify-between text-sm"><span className="font-bold text-emerald-700">{pricing.offerLabel}</span><span className="text-slate-400 line-through">{money(originalAmount)}</span></div> : null}<div className="flex items-center justify-between"><span className="text-sm text-slate-600">Plan total</span><strong className="text-2xl text-slate-950">{money(amount)}</strong></div><p className="mt-2 text-xs text-slate-500">Billed once for the selected {cycle === "yearly" ? "year" : "month"}.</p></div>
        <ul className="space-y-3 text-sm text-slate-600"><li className="flex gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />Price is calculated securely by the server.</li><li className="flex gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />Card, UPI and bank details stay with CCAvenue.</li></ul>
      </aside>
    </div>
    {paymentFrame ? <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-labelledby="secure-payment-title"><div className="my-auto w-full max-w-3xl overflow-hidden rounded-[26px] bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><CreditCard size={20} /></span><div><h2 id="secure-payment-title" className="font-black text-slate-950">Complete secure payment</h2><p className="text-xs text-slate-500">Hosted securely by CCAvenue</p></div></div><button type="button" onClick={() => setPaymentFrame(null)} className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label="Close payment"><X size={20} /></button></div><iframe ref={paymentFrameRef} title="CCAvenue secure payment" src={paymentFrame.url} className="block w-full border-0 bg-white" style={{ height: `${paymentFrame.height}px` }} /></div></div> : null}
  </div>;
}

export default function CandidateCheckoutPage() {
  return <Suspense fallback={<StateMessage type="loading" title="Preparing secure checkout" />}><CandidateCheckout /></Suspense>;
}
