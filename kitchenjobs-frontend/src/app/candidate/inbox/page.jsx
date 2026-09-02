"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, FileCheck2, MessageSquare, Send } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";
import { getLocaleConfig } from "@/i18n/localeRegistry";
import { translateCandidateSystemText, translateOpportunityText } from "@/lib/opportunityTranslation";

const formatDate = (value, language) =>
  value
    ? new Intl.DateTimeFormat(getLocaleConfig(language).tag, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "";

const buildThreadItems = (workspace) => {
  const items = [
    ...(workspace.messages || []).map((item) => ({ type: "message", at: item.createdAt, item })),
    ...(workspace.assignments || []).map((item) => ({ type: "assignment", at: item.createdAt, item })),
  ];
  return items.sort((a, b) => new Date(a.at || 0) - new Date(b.at || 0));
};

export default function CandidateHiringInboxPage() {
  const { t, language } = useLanguage();
  const [inbox, setInbox] = useState({ applications: [] });
  const [applicationId, setApplicationId] = useState("");
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [workspace, setWorkspace] = useState({ messages: [], assignments: [] });
  const [messageBody, setMessageBody] = useState("");
  const [submissionDrafts, setSubmissionDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const loadInbox = useCallback(async () => {
    const response = await apiFetch("/candidate/hiring-inbox");
    const result = await readApiJson(response, t("hiringInboxLoadError"));
    const data = result.data || {};
    setInbox(data);
    const requested = new URLSearchParams(window.location.search).get("application");
    setApplicationId((current) => current || requested || data.applications?.[0]?._id || "");
    if (requested) setMobileThreadOpen(true);
  }, [t]);

  const loadWorkspace = useCallback(async () => {
    if (!applicationId) return;
    const response = await apiFetch(`/candidate/applications/${applicationId}/hiring-workspace`);
    const result = await readApiJson(response, t("conversationLoadError"));
    setWorkspace(result.data || { messages: [], assignments: [] });
  }, [applicationId, t]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        await loadInbox();
      } catch (requestError) {
        setError(requestError.message || t("hiringInboxLoadError"));
      } finally {
        setLoading(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadInbox, t]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadWorkspace().catch((requestError) => setError(requestError.message)), 0);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  const selectedApplication = useMemo(
    () => inbox.applications?.find((item) => String(item._id) === String(applicationId)),
    [applicationId, inbox.applications]
  );
  const threadItems = useMemo(() => buildThreadItems(workspace), [workspace]);

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!messageBody.trim() || !workspace.conversation) return;
    setAction("message");
    setError("");
    try {
      const response = await apiFetch(`/candidate/applications/${applicationId}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: messageBody }),
      });
      const result = await readApiJson(response, t("messageSendError"));
      setMessageBody("");
      setFeedback(translateCandidateSystemText(result.message, language) || t("messageSent"));
      await loadWorkspace();
    } catch (requestError) {
      setError(requestError.message || t("messageSendError"));
    } finally {
      setAction("");
    }
  };

  const submitAssignment = async (assignment) => {
    const draft = submissionDrafts[assignment._id] || {};
    setAction(`assignment-${assignment._id}`);
    setError("");
    try {
      const response = await apiFetch(`/candidate/assignments/${assignment._id}/submission`, {
        method: "PUT",
        body: JSON.stringify(draft),
      });
      const result = await readApiJson(response, t("assignmentSubmitError"));
      setFeedback(translateCandidateSystemText(result.message, language) || t("assignmentSubmitted"));
      await loadWorkspace();
    } catch (requestError) {
      setError(requestError.message || t("assignmentSubmitError"));
    } finally {
      setAction("");
    }
  };

  if (loading) return <div className="rounded-3xl bg-white p-8 text-center">{t("loadingHiringInbox")}</div>;

  return (
    <main className="mx-auto flex h-[calc(100dvh-9rem)] min-h-[480px] max-w-7xl flex-col gap-3 overflow-hidden sm:h-[calc(100dvh-10rem)] sm:gap-4">
      {error ? <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-4 text-red-700">{error}</div> : null}
      {feedback ? <div role="status" className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-emerald-700">{feedback}</div> : null}

      <div className="grid min-h-0 flex-1 overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm lg:grid-cols-[330px_minmax(0,1fr)]">
        <aside className={`${mobileThreadOpen ? "hidden" : "flex"} min-h-0 flex-col border-b border-slate-100 bg-white lg:flex lg:border-b-0 lg:border-r`}>
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-500">{t("hiringInbox")}</p>
            <h1 className="mt-1 text-xl font-black text-slate-950">{t("conversations")}</h1>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {(inbox.applications || []).map((application) => (
              <button
                key={application._id}
                type="button"
                onClick={() => { setApplicationId(application._id); setMobileThreadOpen(true); }}
                className={`w-full rounded-2xl p-3 text-left transition ${String(application._id) === String(applicationId) ? "bg-orange-50 text-orange-800" : "hover:bg-slate-50"}`}
              >
                <span className="block font-black">{application.jobSnapshot?.companyName || t("recruiter")}</span>
                <span className="mt-1 block text-sm font-semibold text-slate-800">{translateOpportunityText(application.jobSnapshot?.title, language) || t("application")}</span>
                <span className="mt-1 block text-xs text-slate-500">{translateCandidateSystemText(application.status, language)}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className={`${mobileThreadOpen ? "flex" : "hidden"} min-h-0 min-w-0 flex-col bg-slate-50/70 lg:flex`}>
          {!selectedApplication ? (
            <div className="grid flex-1 place-items-center p-8 text-center text-slate-500">{t("noConversations")}</div>
          ) : (
            <>
              <header className="flex items-start gap-3 border-b border-slate-100 bg-white p-4 sm:p-5">
                <button type="button" onClick={() => setMobileThreadOpen(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 lg:hidden" aria-label={t("back")}><ArrowLeft size={19} /></button>
                <div className="min-w-0"><h2 className="text-lg font-black text-slate-950 sm:text-xl">{selectedApplication.jobSnapshot?.companyName || t("recruiter")}</h2>
                <p className="mt-1 text-sm text-slate-500">{translateOpportunityText(selectedApplication.jobSnapshot?.title, language) || t("application")} · {translateCandidateSystemText(selectedApplication.status, language)}</p></div>
              </header>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-6" aria-live="polite">
                {threadItems.length ? threadItems.map(({ type, item }) => {
                  if (type === "message") {
                    const mine = item.senderRole === "candidate";
                    return (
                      <div key={`message-${item._id}`} className={`max-w-[88%] rounded-2xl p-3 text-sm shadow-sm sm:max-w-[78%] ${mine ? "ml-auto bg-orange-500 text-white" : "bg-white text-slate-800"}`}>
                        <p className="whitespace-pre-wrap">{item.body}</p>
                        <p className="mt-1 text-[11px] opacity-70">{formatDate(item.createdAt, language)}</p>
                      </div>
                    );
                  }
                  if (type === "assignment") {
                    return (
                      <div key={`assignment-${item._id}`} className="max-w-2xl rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-sky-700"><FileCheck2 size={18} /><span className="text-xs font-black uppercase">{t("assignment")}</span></div>
                        <h3 className="mt-2 font-black text-slate-950">{item.title}</h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{item.instructions}</p>
                        {item.dueAt ? <p className="mt-2 text-xs font-bold text-slate-500">{t("due")} {formatDate(item.dueAt, language)}</p> : null}
                        {item.attachment?.url ? (
                          <a href={item.attachment.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-xl border border-sky-200 px-3 py-2 text-sm font-black text-sky-700 hover:bg-sky-50">
                            {t("openAssignmentFile")}
                          </a>
                        ) : null}
                        {["assigned", "submitted"].includes(item.status) ? (
                          <div className="mt-3 grid gap-2">
                            <textarea value={submissionDrafts[item._id]?.response || ""} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [item._id]: { ...current[item._id], response: event.target.value } }))} placeholder={t("yourResponse")} className="min-h-20 rounded-xl border border-sky-100 p-3 text-sm outline-none focus:border-sky-400" />
                            <input value={submissionDrafts[item._id]?.link || ""} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [item._id]: { ...current[item._id], link: event.target.value } }))} placeholder={t("optionalWorkLink")} className="h-10 rounded-xl border border-sky-100 px-3 text-sm outline-none focus:border-sky-400" />
                            <button type="button" onClick={() => submitAssignment(item)} disabled={action === `assignment-${item._id}`} className="w-full rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50 sm:w-fit">{t("submitAssignment")}</button>
                          </div>
                        ) : null}
                      </div>
                    );
                  }
                  return null; /*
                    <div key={`offer-${item._id}`} className="max-w-2xl rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-emerald-700"><CheckCircle2 size={18} /><span className="text-xs font-black uppercase">{t("offerLetter")}</span></div>
                      <h3 className="mt-2 font-black text-slate-950">{item.title}</h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{item.terms}</p>
                      {item.salaryAmount ? <p className="mt-3 font-black">₹{Number(item.salaryAmount).toLocaleString(getLocaleConfig(language).tag)} / {translateCandidateSystemText(item.salaryPeriod, language)}</p> : null}
                      {item.status === "sent" ? (
                        <div className="mt-4 flex gap-2">
                          <button type="button" onClick={() => respondToOffer("accepted")} disabled={action.startsWith("offer-")} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-black text-white disabled:opacity-50">{t("accept")}</button>
                          <button type="button" onClick={() => respondToOffer("declined")} disabled={action.startsWith("offer-")} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-black text-red-700 disabled:opacity-50">{t("decline")}</button>
                        </div>
                      ) : null}
                    </div>
                  */
                }) : (
                  <div className="grid h-full place-items-center text-center text-sm text-slate-500">
                    <div><MessageSquare className="mx-auto mb-3 text-slate-300" /><p>{t("recruiterNotStarted")}</p></div>
                  </div>
                )}
              </div>

              <form onSubmit={sendMessage} className="shrink-0 border-t border-slate-100 bg-white p-3">
                <div className="flex gap-2">
                  <textarea value={messageBody} onChange={(event) => setMessageBody(event.target.value)} disabled={!workspace.conversation} maxLength={3000} placeholder={t(workspace.conversation ? "writeMessage" : "recruiterStartsConversation")} className="min-h-12 flex-1 resize-none rounded-2xl border border-orange-100 p-3 text-sm outline-none focus:border-orange-400 disabled:bg-slate-50" />
                  <button disabled={action === "message" || !messageBody.trim() || !workspace.conversation} className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-500 text-white disabled:opacity-50" aria-label={t("send")}><Send size={18} /></button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
