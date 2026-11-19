"use client";

import { CheckCircle2, CircleDot } from "lucide-react";
import { getLocaleConfig } from "@/i18n/localeRegistry";

const statusKeys = {
  applied: "applied",
  viewed: "viewed",
  under_review: "underReview",
  shortlisted: "shortlisted",
  interview_scheduled: "interviewScheduledStatus",
  hired: "hired",
  rejected: "rejected",
  withdrawn: "withdrawn",
};

const nextStepKeys = {
  applied: "applicationNextWaitingView",
  viewed: "applicationNextWaitingDecision",
  under_review: "applicationNextWaitingDecision",
  shortlisted: "applicationNextInterview",
  interview_scheduled: "applicationNextPrepareInterview",
  hired: "applicationNextHired",
  rejected: "applicationNextClosed",
  withdrawn: "applicationNextClosed",
};

const outcomeReasonKeys = {
  hired: "applicationOutcomeHired",
  position_filled: "applicationOutcomePositionFilled",
  skills_mismatch: "applicationOutcomeSkillsMismatch",
  experience_mismatch: "applicationOutcomeExperienceMismatch",
  availability_mismatch: "applicationOutcomeAvailabilityMismatch",
  location_mismatch: "applicationOutcomeLocationMismatch",
  compensation_mismatch: "applicationOutcomeCompensationMismatch",
  hiring_cancelled: "applicationOutcomeHiringCancelled",
  requirement_changed: "applicationOutcomeRequirementChanged",
  no_suitable_candidate: "applicationOutcomeNoSuitableCandidate",
  closed_without_hiring: "applicationOutcomeClosedWithoutHiring",
  other: "applicationOutcomeOther",
};

const timelineDate = (value, language) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(getLocaleConfig(language).tag, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export default function ApplicationTimeline({ application, t, language }) {
  const sourceTimeline = application.timeline?.length
    ? application.timeline
    : [{ status: "applied", at: application.appliedDate }];
  const timeline = [...sourceTimeline].sort((left, right) => new Date(left.at || 0) - new Date(right.at || 0));
  const waitingHours = Number(application.waitingHours || 0);
  const nextStepKey = application.rawStatus === "applied" && waitingHours >= 48
    ? "applicationNextWaitingLong"
    : nextStepKeys[application.rawStatus] || "applicationNextWaitingDecision";
  const decision = application.recruiterDecision;
  const outcomeMessage = decision?.messageCustomized && decision?.candidateMessage
    ? decision.candidateMessage
    : decision?.reasonCode
      ? t(outcomeReasonKeys[decision.reasonCode] || "applicationOutcomeOther")
      : "";

  return (
    <section className="mt-4 border-t border-orange-100 pt-4 sm:mt-6 sm:pt-5" aria-label={t("applicationTimelineTitle")}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-black text-slate-900">{t("applicationTimelineTitle")}</h4>
          <ol className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {timeline.map((entry, index) => (
              <li key={`${entry.status}-${entry.at || index}`} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3">
                {index === timeline.length - 1 ? <CircleDot size={18} className="mt-0.5 shrink-0 text-orange-600" aria-hidden="true" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />}
                <span className="min-w-0">
                  <span className="block text-xs font-black text-slate-800">{t(statusKeys[entry.status] || statusKeys[application.rawStatus] || "applied")}</span>
                  <span className="mt-1 block text-[11px] leading-4 text-slate-500">{timelineDate(entry.at, language)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className={`rounded-xl px-4 py-3 text-xs leading-5 lg:max-w-64 ${["rejected", "withdrawn"].includes(application.rawStatus) ? "bg-slate-100 text-slate-600" : "bg-orange-50 text-orange-800"}`}>
          <strong className="block font-black">{t("applicationWhatNext")}</strong>
          {t(nextStepKey, { hours: waitingHours })}
        </div>
      </div>
      {outcomeMessage ? (
        <div className={`mt-4 rounded-xl border px-4 py-3 text-sm leading-6 ${application.rawStatus === "hired" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
          <strong className="block font-black">{t("applicationOutcomeTitle")}</strong>
          <span>{outcomeMessage}</span>
        </div>
      ) : null}
    </section>
  );
}

