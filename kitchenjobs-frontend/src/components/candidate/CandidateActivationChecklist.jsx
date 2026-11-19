"use client";

import Link from "next/link";
import { CheckCircle2, Circle, ArrowRight } from "lucide-react";

const copyKeys = {
  contact: ["activationContact", "activationContactHelp"],
  workPreference: ["activationWorkPreference", "activationWorkPreferenceHelp"],
  location: ["activationLocation", "activationLocationHelp"],
  availability: ["activationAvailability", "activationAvailabilityHelp"],
  resume: ["activationResume", "activationResumeHelp"],
};

export default function CandidateActivationChecklist({ activation, t, localeHref }) {
  if (!activation?.items?.length) return null;

  return (
    <section className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6" aria-labelledby="candidate-readiness-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-orange-600">{t("activationEyebrow")}</p>
          <h2 id="candidate-readiness-title" className="mt-1 text-lg font-black text-slate-950 sm:text-xl">{activation.ready ? t("activationReadyTitle") : t("activationChecklistTitle")}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">{activation.ready ? t("activationReadyHelp") : t("activationChecklistHelp")}</p>
        </div>
        <span className="w-fit rounded-full bg-orange-50 px-3 py-1.5 text-xs font-black text-orange-700">
          {t("activationCompleteCount", { completed: activation.completedCount, total: activation.totalCount })}
        </span>
      </div>

      <div className="mt-4 grid gap-2 lg:grid-cols-5">
        {activation.items.map((item) => {
          const [labelKey, helpKey] = copyKeys[item.key] || copyKeys.workPreference;
          return (
            <Link key={item.key} href={localeHref(item.href)} className={`group flex min-h-20 items-start gap-3 rounded-2xl border p-3 transition ${item.completed ? "border-emerald-100 bg-emerald-50/60" : "border-slate-200 bg-white hover:border-orange-200 hover:bg-orange-50/40"}`}>
              {item.completed ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" /> : <Circle size={20} className="mt-0.5 shrink-0 text-orange-500" aria-hidden="true" />}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-black text-slate-900">{t(labelKey)}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">{item.completed ? t("activationCompleted") : t(helpKey)}</span>
              </span>
              {!item.completed ? <ArrowRight size={16} className="mt-1 shrink-0 text-orange-600 transition group-hover:translate-x-0.5" aria-hidden="true" /> : null}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

