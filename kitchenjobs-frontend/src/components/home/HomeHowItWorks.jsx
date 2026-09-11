"use client";

import Link from "next/link";
import { Building2, CheckCircle2, Search, Send, UserRound } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { SectionHeader } from "@/components/ui/kitchen";

const candidateSteps = [
  [UserRound, "homeCandidateStepOneTitle", "homeCandidateStepOneText"],
  [Search, "homeCandidateStepTwoTitle", "homeCandidateStepTwoText"],
  [Send, "homeCandidateStepThreeTitle", "homeCandidateStepThreeText"],
];

const employerSteps = [
  [Building2, "homeEmployerStepOneTitle", "homeEmployerStepOneText"],
  [Send, "homeEmployerStepTwoTitle", "homeEmployerStepTwoText"],
  [CheckCircle2, "homeEmployerStepThreeTitle", "homeEmployerStepThreeText"],
];

export default function HomeHowItWorks({ compact = false }) {
  const { localeHref, t } = useLanguage();
  return (
    <section className={compact ? "kj-mobile-section bg-white" : "kj-section"} aria-labelledby={compact ? "home-how-it-works-mobile" : "home-how-it-works"}>
      <div className={compact ? "kj-mobile-container" : "kj-container"}>
        {compact ? (
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-orange-600">{t("homeHowEyebrow")}</p>
            <h2 id="home-how-it-works-mobile" className="mt-2 text-[22px] font-black leading-7 tracking-tight text-slate-950">{t("homeHowTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{t("homeHowDescription")}</p>
          </div>
        ) : (
          <SectionHeader align="center" eyebrow={t("homeHowEyebrow")} title={t("homeHowTitle")} description={t("homeHowDescription")} />
        )}

        <div className={compact ? "mt-5 grid gap-3" : "mt-12 grid gap-6 lg:grid-cols-2"}>
          <JourneyCard compact={compact} title={t("homeForCandidates")} steps={candidateSteps} t={t}>
            <Link href={localeHref("/register")} className="kj-button-primary mt-6 w-full sm:w-fit">{t("registerCandidate")}</Link>
          </JourneyCard>
          <JourneyCard compact={compact} title={t("homeForEmployers")} steps={employerSteps} t={t}>
            <Link href="/recruiter/register" className="kj-button-secondary mt-6 w-full sm:w-fit">{t("postAJob")}</Link>
          </JourneyCard>
        </div>
      </div>
    </section>
  );
}

function JourneyCard({ compact, title, steps, t, children }) {
  return (
    <article className={compact ? "rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm" : "kj-card p-7"}>
      <h3 className="kj-heading text-xl">{title}</h3>
      <ol className="mt-5 space-y-4">
        {steps.map(([Icon, titleKey, textKey], index) => (
          <li key={titleKey} className="flex gap-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600">
              <Icon aria-hidden="true" size={19} />
            </span>
            <div>
              <h4 className="text-sm font-black text-slate-900"><span className="text-orange-600">{index + 1}. </span>{t(titleKey)}</h4>
              <p className="mt-1 text-sm leading-6 text-slate-600">{t(textKey)}</p>
            </div>
          </li>
        ))}
      </ol>
      {children}
    </article>
  );
}
