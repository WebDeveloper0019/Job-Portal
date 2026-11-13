"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, CreditCard, ExternalLink, Loader2, LockKeyhole, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/apiClient";
import { StateMessage } from "@/components/ui/kitchen";
import { useLanguage } from "@/i18n/useLanguage";
import PromotionReminder from "@/components/billing/PromotionReminder";
import { focusFirstInvalidField } from "@/lib/formValidation";

const money = (paise) => {
  const amount = Number(paise || 0);
  const digits = Math.abs(amount) % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount / 100);
};
const fieldClass = "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-50";

function BillingField({ label, error, wide = false, children }) {
  return <label data-validation-field data-validation-error={error ? "true" : undefined} className={`text-sm font-bold text-slate-700 ${wide ? "sm:col-span-2" : ""}`}>
    {label}
    {children}
    {error ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{error}</span> : null}
  </label>;
}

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
  const { t, localeHref, language } = useLanguage();
  const searchParams = useSearchParams();
  const planKey = searchParams.get("plan") || "";
  const cycle = searchParams.get("cycle") === "yearly" ? "yearly" : "monthly";
  const [data, setData] = useState(null);
  const [billing, setBilling] = useState({ name: "", email: "", phone: "", address: "", city: "", state: "", postalCode: "", country: "India" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [paymentFrame, setPaymentFrame] = useState(null);
  const [couponCode, setCouponCode] = useState(searchParams.get("coupon") || "");
  const [redeemingCoupon, setRedeemingCoupon] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");
  const paymentFrameRef = useRef(null);
  const checkoutFormRef = useRef(null);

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
        if (!plansResponse.ok || !profileResponse.ok) throw new Error(plansResult.message || profileResult.message || t("prepareCheckoutError"));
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
      .catch((requestError) => setError(requestError.message || t("prepareCheckoutError")))
      .finally(() => setLoading(false));
  }, [t]);

  const plan = useMemo(() => data?.plans?.find((item) => item.key === planKey), [data, planKey]);
  const pricing = plan ? (cycle === "yearly" ? plan.yearlyPricing : plan.monthlyPricing) : null;
  const amount = pricing?.amount ?? (plan ? (cycle === "yearly" ? plan.yearlyAmount : plan.monthlyAmount) : 0);
  const originalAmount = pricing?.originalAmount ?? amount;
  const taxAmount = pricing?.taxAmount || 0;
  const totalAmount = pricing?.totalAmount ?? amount;

  const updateField = (event) => {
    const { name, value } = event.target;
    setBilling((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const redeemCoupon = async () => {
    setError("");
    setCouponMessage("");
    setRedeemingCoupon(true);
    try {
      const response = await apiFetch("/candidate/billing/promotions/redeem", {
        method: "POST",
        body: JSON.stringify({ couponCode, planKey: plan?.key, billingCycle: cycle }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("couponRedeemError"));
      setCouponMessage(result.message || t("couponRedeemed"));
      window.setTimeout(() => window.location.assign(localeHref("/candidate/plans?payment=success&promotion=launch")), 700);
    } catch (requestError) {
      setError(requestError.message || t("couponRedeemError"));
      setRedeemingCoupon(false);
    }
  };

  const pay = async (event) => {
    event.preventDefault();
    setError("");
    const billingFieldLabels = {
      name: t("fullName"),
      email: t("email"),
      phone: t("phone"),
      address: t("billingAddress"),
      city: t("city"),
      state: t("state"),
      postalCode: t("postalCode"),
      country: t("country"),
    };
    const invalidFields = Array.from(event.currentTarget.elements)
      .filter((element) => element instanceof HTMLInputElement && element.required && !element.checkValidity());
    if (invalidFields.length) {
      const labels = [...new Set(invalidFields.map((field) => billingFieldLabels[field.name]).filter(Boolean))];
      setFieldErrors(Object.fromEntries(invalidFields.map((field) => [field.name, field.validationMessage || `${billingFieldLabels[field.name]} is required.`])));
      setError(t("completeBillingFields", { fields: labels.join(", ") }));
      window.requestAnimationFrame(() => {
        invalidFields[0].scrollIntoView({ behavior: "smooth", block: "center" });
        invalidFields[0].focus({ preventScroll: true });
      });
      return;
    }
    setSubmitting(true);
    try {
      const response = await apiFetch("/candidate/billing/checkout", { method: "POST", body: JSON.stringify({ planKey: plan.key, billingCycle: cycle, billing }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result.fieldErrors && typeof result.fieldErrors === "object") {
          setFieldErrors(result.fieldErrors);
          focusFirstInvalidField(checkoutFormRef.current);
        }
        throw new Error(result.message || t("startCheckoutError"));
      }
      if (result.data?.checkoutMode === "iframe" && result.data?.iframeUrl) {
        const frameUrl = new URL(result.data.iframeUrl);
        if (!["https://test.ccavenue.com", "https://secure.ccavenue.com"].includes(frameUrl.origin)) throw new Error(t("invalidPaymentGateway"));
        setPaymentFrame({ url: frameUrl.toString(), origin: frameUrl.origin, height: 720 });
        setSubmitting(false);
        return;
      }
      if (result.data?.method !== "POST" || !result.data?.url || !result.data?.fields?.encRequest || !result.data?.fields?.access_code) throw new Error(t("incompletePaymentDetails"));
      submitToGateway(result.data);
    } catch (requestError) {
      setError(requestError.message || t("startCheckoutError"));
      setSubmitting(false);
    }
  };

  if (loading) return <StateMessage type="loading" title={t("preparingCheckout")} />;
  if (!plan || plan.key === "free") return <StateMessage type="error" title={t("planNotAvailable")} description={t("choosePaidPlan")} />;

  return <div className="mx-auto max-w-6xl min-w-0 space-y-5 sm:space-y-6">
    <PromotionReminder accountType="candidate" language={language} hrefPrefix={localeHref("").replace(/\/$/, "")} />
    <Link href={localeHref("/candidate/plans")} className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-orange-600"><ArrowLeft size={17} />{t("backToPlans")}</Link>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <form noValidate onSubmit={pay} ref={checkoutFormRef} className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-[30px] sm:p-8">
        <div className="flex items-start gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><LockKeyhole size={22} /></div><div><p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">{t("secureCheckout")}</p><h1 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">{t("billingDetails")}</h1><p className="mt-2 text-sm leading-6 text-slate-500">{t("checkoutDescription")}</p></div></div>
        {error ? <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p> : null}
        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <BillingField wide label={t("fullName")} error={fieldErrors.name}><input required aria-invalid={Boolean(fieldErrors.name)} name="name" autoComplete="name" maxLength={60} value={billing.name} onChange={updateField} className={`${fieldClass} ${fieldErrors.name ? "border-red-400 bg-red-50/40" : ""}`} /></BillingField>
          <BillingField label={t("email")} error={fieldErrors.email}><input required aria-invalid={Boolean(fieldErrors.email)} type="email" name="email" autoComplete="email" maxLength={70} value={billing.email} onChange={updateField} className={`${fieldClass} ${fieldErrors.email ? "border-red-400 bg-red-50/40" : ""}`} /></BillingField>
          <BillingField label={t("phone")} error={fieldErrors.phone}><input required aria-invalid={Boolean(fieldErrors.phone)} type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={20} value={billing.phone} onChange={updateField} className={`${fieldClass} ${fieldErrors.phone ? "border-red-400 bg-red-50/40" : ""}`} /></BillingField>
          <BillingField wide label={t("billingAddress")} error={fieldErrors.address}><input required aria-invalid={Boolean(fieldErrors.address)} name="address" autoComplete="street-address" maxLength={150} value={billing.address} onChange={updateField} className={`${fieldClass} ${fieldErrors.address ? "border-red-400 bg-red-50/40" : ""}`} placeholder={t("billingAddressPlaceholder")} /></BillingField>
          <BillingField label={t("city")} error={fieldErrors.city}><input required aria-invalid={Boolean(fieldErrors.city)} name="city" autoComplete="address-level2" maxLength={60} value={billing.city} onChange={updateField} className={`${fieldClass} ${fieldErrors.city ? "border-red-400 bg-red-50/40" : ""}`} /></BillingField>
          <BillingField label={t("state")} error={fieldErrors.state}><input required aria-invalid={Boolean(fieldErrors.state)} name="state" autoComplete="address-level1" maxLength={60} value={billing.state} onChange={updateField} className={`${fieldClass} ${fieldErrors.state ? "border-red-400 bg-red-50/40" : ""}`} /></BillingField>
          <BillingField label={t("postalCode")} error={fieldErrors.postalCode}><input required aria-invalid={Boolean(fieldErrors.postalCode)} name="postalCode" autoComplete="postal-code" maxLength={20} value={billing.postalCode} onChange={updateField} className={`${fieldClass} ${fieldErrors.postalCode ? "border-red-400 bg-red-50/40" : ""}`} /></BillingField>
          <BillingField label={t("country")} error={fieldErrors.country}><input required aria-invalid={Boolean(fieldErrors.country)} name="country" autoComplete="country-name" maxLength={60} value={billing.country} onChange={updateField} className={`${fieldClass} ${fieldErrors.country ? "border-red-400 bg-red-50/40" : ""}`} /></BillingField>
        </div>
        <div className="mt-6 rounded-2xl border border-orange-200 bg-orange-50 p-4">
          <label htmlFor="launch-coupon" className="text-sm font-black text-slate-800">{t("couponCode")}</label>
          <p className="mt-1 text-xs leading-5 text-slate-600">{t("launchCouponHelp")}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input id="launch-coupon" value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} maxLength={40} autoComplete="off" className="h-11 min-w-0 flex-1 rounded-xl border border-orange-200 bg-white px-4 font-mono text-sm font-bold uppercase outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100" placeholder="KJPREMIUM100" />
            <button type="button" disabled={!couponCode.trim() || redeemingCoupon} onClick={redeemCoupon} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50">{redeemingCoupon ? <Loader2 size={17} className="animate-spin" /> : null}{redeemingCoupon ? t("redeemingCoupon") : t("redeemCoupon")}</button>
          </div>
          {couponMessage ? <p role="status" className="mt-3 text-sm font-bold text-emerald-700">{couponMessage}</p> : null}
        </div>
        <button disabled={submitting} className="mt-7 inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white shadow-lg shadow-orange-100 transition hover:bg-orange-600 disabled:cursor-wait disabled:opacity-70">{submitting ? <Loader2 size={18} className="animate-spin" /> : <ExternalLink size={18} />}{submitting ? t("openingPayment") : t("paySecurely", { amount: money(totalAmount) })}</button>
        <p className="mt-3 text-center text-xs leading-5 text-slate-500">{t("paymentSecurityText")}</p>
      </form>
      <aside className="rounded-[24px] border border-orange-100 bg-white p-4 shadow-sm sm:rounded-[30px] sm:p-6 lg:sticky lg:top-28">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">{t("orderSummary")}</p><h2 className="mt-3 text-2xl font-black text-slate-950">{plan.name}</h2><p className="mt-1 text-sm font-semibold capitalize text-slate-500">{t("membership", { cycle })}</p>
        <div className="my-6 space-y-3 border-y border-slate-100 py-5">{pricing?.offerApplied ? <div className="flex items-center justify-between text-sm"><span className="font-bold text-emerald-700">{pricing.offerLabel}</span><span className="text-slate-400 line-through">{money(originalAmount)}</span></div> : null}<div className="flex items-center justify-between text-sm"><span className="text-slate-600">{t("basePrice")}</span><strong className="text-slate-950">{money(amount)}</strong></div><div className="flex items-center justify-between text-sm"><span className="text-slate-600">{t("gstExtra", { rate: pricing?.gstRate || 18 })}</span><strong className="text-slate-950">{money(taxAmount)}</strong></div><div className="flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-sm font-bold text-slate-700">{t("totalPayable")}</span><strong className="text-2xl text-slate-950">{money(totalAmount)}</strong></div><p className="text-xs text-slate-500">{t("billedOnce", { period: t(cycle === "yearly" ? "year" : "month") })}</p></div>
        <ul className="space-y-3 text-sm text-slate-600"><li className="flex gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />{t("priceServerCalculated")}</li><li className="flex gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />{t("paymentDetailsProtected")}</li></ul>
      </aside>
    </div>
    {paymentFrame ? <div className="fixed inset-0 z-[100] flex h-[100dvh] items-end justify-center overflow-hidden bg-slate-950/60 pt-3 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="secure-payment-title"><div className="flex max-h-[calc(100dvh-env(safe-area-inset-top))] w-full max-w-3xl flex-col overflow-hidden rounded-t-[24px] bg-white shadow-2xl sm:max-h-[94dvh] sm:rounded-[26px]"><div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-4"><div className="flex min-w-0 items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><CreditCard size={20} /></span><div className="min-w-0"><h2 id="secure-payment-title" className="font-black text-slate-950">{t("completeSecurePayment")}</h2><p className="text-xs text-slate-500">{t("hostedByCcavenue")}</p></div></div><button type="button" onClick={() => setPaymentFrame(null)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label={t("closePayment")}><X size={20} /></button></div><iframe ref={paymentFrameRef} title={t("securePaymentFrame")} src={paymentFrame.url} className="block min-h-0 w-full flex-1 border-0 bg-white" style={{ height: `${paymentFrame.height}px` }} /></div></div> : null}
  </div>;
}

export default function CandidateCheckoutPage() {
  return <Suspense fallback={null}><CandidateCheckout /></Suspense>;
}
