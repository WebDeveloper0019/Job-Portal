"use client";

import Link from "next/link";
import { BadgeCheck, ChevronDown, MailWarning, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

const trustItems = [
  [BadgeCheck, "homeTrustVerificationTitle", "homeTrustVerificationText"],
  [MailWarning, "homeTrustFraudTitle", "homeTrustFraudText"],
  [ShieldCheck, "homeTrustPrivacyTitle", "homeTrustPrivacyText"],
];

const faqKeys = ["Apply", "Fees", "Verified", "Post", "Suspicious"];

export default function HomeTrustAndFaq({ compact = false }) {
  const { localeHref, t } = useLanguage();
  return (
    <section className={compact ? "kj-mobile-section bg-orange-50/60" : "kj-section-soft"} aria-labelledby={compact ? "home-trust-title-mobile" : "home-trust-title"}>
      <div className={`${compact ? "kj-mobile-container" : "kj-container"} grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14`}>
        <div>
          <p className={compact ? "text-[11px] font-black uppercase tracking-[0.14em] text-orange-600" : "body-font text-sm font-bold uppercase tracking-[0.2em] text-orange-500"}>{t("homeTrustEyebrow")}</p>
          <h2 id={compact ? "home-trust-title-mobile" : "home-trust-title"} className={compact ? "mt-2 text-[22px] font-black leading-7 tracking-tight text-slate-950" : "kj-heading mt-4 text-4xl leading-tight md:text-5xl"}>{t("homeTrustTitle")}</h2>
          <p className={compact ? "mt-2 text-sm leading-6 text-slate-600" : "kj-body mt-5 text-sm text-gray-500"}>{t("homeTrustDescription")}</p>
          <div className={compact ? "mt-5 space-y-3" : "mt-7 space-y-4"}>
            {trustItems.map(([Icon, titleKey, textKey]) => (
              <div key={titleKey} className="flex gap-3 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" size={19} /></span>
                <div><h3 className="text-sm font-black text-slate-900">{t(titleKey)}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{t(textKey)}</p></div>
              </div>
            ))}
          </div>
          <Link href={localeHref("/fraud-alert")} className="kj-button-secondary mt-6 w-full sm:w-fit">{t("homeReadFraudAlert")}</Link>
        </div>

        <div>
          <p className={compact ? "text-[11px] font-black uppercase tracking-[0.14em] text-orange-600" : "body-font text-sm font-bold uppercase tracking-[0.2em] text-orange-500"}>{t("homeFaqEyebrow")}</p>
          <h2 className={compact ? "mt-2 text-[22px] font-black leading-7 tracking-tight text-slate-950" : "kj-heading mt-4 text-4xl leading-tight md:text-5xl"}>{t("homeFaqTitle")}</h2>
          <p className={compact ? "mt-2 text-sm leading-6 text-slate-600" : "kj-body mt-5 text-sm text-gray-500"}>{t("homeFaqDescription")}</p>
          <div className={compact ? "mt-5 space-y-2.5" : "mt-7 space-y-3"}>
            {faqKeys.map((key) => (
              <details key={key} className="group rounded-2xl border border-orange-100 bg-white px-5 py-4 shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-black text-slate-900">
                  {t(`homeFaq${key}Question`)}
                  <ChevronDown aria-hidden="true" size={18} className="shrink-0 text-orange-600 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 border-t border-orange-100 pt-3 text-sm leading-6 text-slate-600">{t(`homeFaq${key}Answer`)}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
