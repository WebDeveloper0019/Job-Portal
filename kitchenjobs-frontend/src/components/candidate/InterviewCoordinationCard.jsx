"use client";

import { useMemo, useState } from "react";
import { CalendarCheck2, Headphones, MapPin, RefreshCw, ShieldCheck, Video } from "lucide-react";

export default function InterviewCoordinationCard({ interview, language, localeTag, t, busy, onAction, formatDateTime }) {
  const [renderedAt] = useState(() => Date.now());
  const started = interview?.scheduledAt && renderedAt >= new Date(interview.scheduledAt).getTime();
  const response = interview?.candidateResponse?.status || "pending";
  const prepItems = useMemo(() => [t("interviewPrepResume"), t("interviewPrepEarly"), t("interviewPrepSafety"), t("interviewPrepFollowup")], [t]);
  const guidance = useMemo(() => prepItems.join(" "), [prepItems]);

  const askAndSend = (action) => {
    const needsNote = ["request_reschedule", "cannot_attend", "need_location_help"].includes(action);
    const note = needsNote ? window.prompt(t("interviewNotePrompt"), "") : "";
    if (needsNote && !note?.trim()) return;
    onAction(action, note || "");
  };

  const listen = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(guidance);
    utterance.lang = localeTag;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-700"><CalendarCheck2 size={14} />{t("interviewPlanTitle")}</span>
          <h4 className="mt-3 text-lg font-bold text-slate-950">{formatDateTime(interview.scheduledAt, language)}</h4>
          <p className="mt-1 text-sm text-slate-600">{String(interview.mode || "").replace("_", " ")}</p>
          {interview.location ? <p className="mt-2 flex items-start gap-2 text-sm text-slate-700"><MapPin size={16} className="mt-0.5 shrink-0" />{interview.location}</p> : null}
          {interview.contactName ? <p className="mt-2 text-sm text-slate-700"><strong>{t("interviewContactPerson")}:</strong> {interview.contactName}</p> : null}
          {interview.contactInstructions ? <p className="mt-1 text-sm text-slate-600">{interview.contactInstructions}</p> : null}
        </div>
        {interview.meetingLink ? <a href={interview.meetingLink} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white"><Video size={17} />{t("interviewJoinAction")}</a> : null}
      </div>

      <div className="mt-4 rounded-2xl bg-white p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{t("interviewYourResponse")}</p>
        <p className="mt-1 font-bold text-slate-900">{response === "pending" ? t("interviewWaitingConfirmation") : t(`interviewResponse_${response}`)}</p>
        {!started ? <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={busy} onClick={() => askAndSend("confirm")} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{t("interviewCanAttend")}</button>
          <button disabled={busy} onClick={() => askAndSend("request_reschedule")} className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-800 disabled:opacity-50"><RefreshCw size={14} className="mr-1 inline" />{t("interviewRequestAnotherTime")}</button>
          <button disabled={busy} onClick={() => askAndSend("need_location_help")} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 disabled:opacity-50">{t("interviewNeedLocationHelp")}</button>
          <button disabled={busy} onClick={() => askAndSend("cannot_attend")} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-700 disabled:opacity-50">{t("interviewCannotAttend")}</button>
        </div> : <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={busy} onClick={() => askAndSend("attended")} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{t("interviewCompletedAction")}</button>
          <button disabled={busy} onClick={() => askAndSend("recruiter_did_not_attend")} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-700 disabled:opacity-50">{t("interviewRecruiterAbsent")}</button>
          <button disabled={busy} onClick={() => askAndSend("interview_postponed")} className="rounded-xl border border-amber-200 px-4 py-2.5 text-sm font-bold text-amber-800 disabled:opacity-50">{t("interviewPostponedAction")}</button>
        </div>}
      </div>

      <div className="mt-4 rounded-2xl border border-emerald-100 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-2 font-bold text-slate-950"><ShieldCheck size={18} className="text-emerald-600" />{t("interviewBeforeTitle")}</p><button type="button" onClick={listen} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"><Headphones size={15} />{t("interviewListenGuidance")}</button></div>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">{prepItems.map((item) => <li key={item}>• {item}</li>)}</ul>
      </div>
    </section>
  );
}
