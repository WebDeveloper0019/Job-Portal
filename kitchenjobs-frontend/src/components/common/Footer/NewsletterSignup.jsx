"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";

export default function NewsletterSignup() {
  const { t, localeHref } = useLanguage();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const subscribe = async (event) => {
    event.preventDefault(); setError(""); setMessage("");
    if (!consent) { setError(t("newsletterConsentRequired")); return; }
    setBusy(true);
    try {
      const result = await apiFetch("/newsletter/subscribe", { method: "POST", body: JSON.stringify({ email: email.trim(), consent }) }).then((response) => readApiJson(response));
      setMessage(result.message || t("newsletterSubscribed")); setEmail(""); setConsent(false);
    } catch (reason) { setError(reason.message || t("newsletterSubscribeError")); }
    finally { setBusy(false); }
  };

  return <section className="border-t border-white/10 py-8" aria-labelledby="footer-newsletter-title">
    <div className="grid gap-5 rounded-2xl border border-white/10 bg-white/5 p-5 md:grid-cols-[1fr_1.4fr] md:items-center md:p-6">
      <div><div className="flex items-center gap-2 text-orange-400"><Mail size={19} /><h2 id="footer-newsletter-title" className="heading-font text-lg font-bold text-white">{t("newsletterTitle")}</h2></div><p className="mt-2 max-w-lg text-sm text-gray-400">{t("newsletterDescription")}</p></div>
      <form onSubmit={subscribe} className="space-y-3"><div className="flex flex-col gap-2 sm:flex-row"><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t("enterEmail")} aria-label={t("newsletterEmailAddress")} className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-white px-4 text-sm text-gray-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20" /><button disabled={busy} className="h-11 rounded-xl bg-orange-500 px-5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60">{busy ? t("subscribing") : t("subscribe")}</button></div><label className="flex cursor-pointer items-start gap-2 text-xs leading-5 text-gray-400"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-4 w-4 accent-orange-500" /><span>{t("newsletterConsent")} <Link href={localeHref("/privacy-policy")} className="font-semibold text-orange-400 hover:underline">{t("privacyPolicy")}</Link>.</span></label>{message ? <p className="text-xs font-semibold text-emerald-400">{message}</p> : null}{error ? <p className="text-xs font-semibold text-red-400">{error}</p> : null}</form>
    </div>
  </section>;
}
