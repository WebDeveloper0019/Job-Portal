"use client";

import { CalendarDays, CheckCircle2, CircleAlert, Handshake } from "lucide-react";
import { getLocaleConfig } from "@/i18n/localeRegistry";

const statusKey = {
  offer_sent: "placementStatusOfferSent",
  offer_accepted: "placementStatusOfferAccepted",
  offer_declined: "placementStatusOfferDeclined",
  joining_scheduled: "placementStatusJoiningScheduled",
  candidate_confirmed: "placementStatusCandidateConfirmed",
  recruiter_confirmed: "placementStatusRecruiterConfirmed",
  verified: "placementStatusVerified",
  did_not_join: "placementStatusDidNotJoin",
  offer_withdrawn: "placementStatusOfferWithdrawn",
  disputed: "placementStatusDisputed",
};

export default function PlacementOutcomeCard({ application, t, language, busyAction, onAction }) {
  const outcome = application?.placementOutcome;
  if (!outcome) return null;
  const canRespond = outcome.status === "offer_sent";
  const canConfirmJoining = ["offer_accepted", "joining_scheduled", "recruiter_confirmed"].includes(outcome.status) &&
    !["joined", "not_joined", "employer_did_not_honour"].includes(outcome.candidateJoining?.status);
  const formatDate = (value) => value
    ? new Intl.DateTimeFormat(getLocaleConfig(language).tag, { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value))
    : t("placementDateNotShared");
  const submitAction = (action) => {
    if (["decline_offer", "report_incorrect", "did_not_join", "employer_did_not_honour"].includes(action) &&
        !window.confirm(t("placementConfirmAction"))) return;
    onAction(application.id, action);
  };
  const actionButton = (action, label, style = "border-slate-200 bg-white text-slate-700") => (
    <button type="button" disabled={Boolean(busyAction)} onClick={() => submitAction(action)} className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-bold disabled:opacity-50 ${style}`}>
      {busyAction === action ? t("placementSaving") : label}
    </button>
  );

  return (
    <section className="mt-5 rounded-2xl border border-orange-200 bg-orange-50/70 p-4 sm:p-5" aria-label={t("placementOutcomeTitle")}>
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-orange-600 shadow-sm">
          {outcome.status === "verified" ? <CheckCircle2 size={20} /> : outcome.status === "disputed" ? <CircleAlert size={20} /> : <Handshake size={20} />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-orange-700">{t("placementOutcomeTitle")}</p>
          <h4 className="mt-1 text-base font-black text-slate-950">{t(statusKey[outcome.status] || "placementStatusOfferSent")}</h4>
          <p className="mt-1 text-sm leading-6 text-slate-600">{t(`placementHelp_${outcome.status}`)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-white p-3 text-sm text-slate-700">
        <CalendarDays size={17} className="text-orange-600" />
        <span><strong>{t("placementExpectedJoining")}:</strong> {formatDate(outcome.offer?.joiningDate)}</span>
      </div>
      {outcome.offer?.candidateMessage ? <p className="mt-3 rounded-xl bg-white p-3 text-sm leading-6 text-slate-700">{outcome.offer.candidateMessage}</p> : null}
      {canRespond ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {actionButton("accept_offer", t("placementAcceptOffer"), "border-emerald-600 bg-emerald-600 text-white")}
          {actionButton("decline_offer", t("placementDeclineOffer"))}
          {actionButton("report_incorrect", t("placementDetailsIncorrect"), "border-red-200 bg-white text-red-700")}
        </div>
      ) : null}
      {canConfirmJoining ? (
        <div className="mt-4">
          <p className="mb-2 text-sm font-bold text-slate-800">{t("placementDidYouJoin")}</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {actionButton("confirm_joined", t("placementJoined"), "border-emerald-600 bg-emerald-600 text-white")}
            {actionButton("joining_postponed", t("placementPostponed"))}
            {actionButton("did_not_join", t("placementNotJoined"))}
            {actionButton("employer_did_not_honour", t("placementEmployerDidNotHonour"), "border-red-200 bg-white text-red-700")}
          </div>
        </div>
      ) : null}
      {outcome.status === "disputed" ? <a href={`/${language}/support/new`} className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 text-sm font-bold text-white">{t("placementContactSupport")}</a> : null}
    </section>
  );
}
