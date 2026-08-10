"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileCheck2, MessageSquare, Send } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "";

const buildThreadItems = (workspace) => {
  const items = [
    ...(workspace.messages || []).map((item) => ({ type: "message", at: item.createdAt, item })),
    ...(workspace.assignments || []).map((item) => ({ type: "assignment", at: item.createdAt, item })),
    ...(workspace.offer ? [{ type: "offer", at: workspace.offer.sentAt || workspace.offer.createdAt, item: workspace.offer }] : []),
  ];
  return items.sort((a, b) => new Date(a.at || 0) - new Date(b.at || 0));
};

export default function CandidateHiringInboxPage() {
  const [inbox, setInbox] = useState({ applications: [] });
  const [applicationId, setApplicationId] = useState("");
  const [workspace, setWorkspace] = useState({ messages: [], assignments: [], offer: null });
  const [messageBody, setMessageBody] = useState("");
  const [submissionDrafts, setSubmissionDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const loadInbox = useCallback(async () => {
    const response = await apiFetch("/candidate/hiring-inbox");
    const result = await readApiJson(response, "Unable to load your hiring inbox.");
    const data = result.data || {};
    setInbox(data);
    const requested = new URLSearchParams(window.location.search).get("application");
    setApplicationId((current) => current || requested || data.applications?.[0]?._id || "");
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!applicationId) return;
    const response = await apiFetch(`/candidate/applications/${applicationId}/hiring-workspace`);
    const result = await readApiJson(response, "Unable to load this conversation.");
    setWorkspace(result.data || { messages: [], assignments: [], offer: null });
  }, [applicationId]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        await loadInbox();
      } catch (requestError) {
        setError(requestError.message || "Unable to load your hiring inbox.");
      } finally {
        setLoading(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadInbox]);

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
      const result = await readApiJson(response, "Unable to send your message.");
      setMessageBody("");
      setFeedback(result.message || "Message sent.");
      await loadWorkspace();
    } catch (requestError) {
      setError(requestError.message || "Unable to send your message.");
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
      const result = await readApiJson(response, "Unable to submit this assignment.");
      setFeedback(result.message || "Assignment submitted.");
      await loadWorkspace();
    } catch (requestError) {
      setError(requestError.message || "Unable to submit this assignment.");
    } finally {
      setAction("");
    }
  };

  const respondToOffer = async (decision) => {
    if (!workspace.offer) return;
    setAction(`offer-${decision}`);
    setError("");
    try {
      const response = await apiFetch(`/candidate/offers/${workspace.offer._id}/respond`, {
        method: "PUT",
        body: JSON.stringify({ decision }),
      });
      const result = await readApiJson(response, "Unable to respond to this offer.");
      setFeedback(result.message || `Offer ${decision}.`);
      await Promise.all([loadInbox(), loadWorkspace()]);
    } catch (requestError) {
      setError(requestError.message || "Unable to respond to this offer.");
    } finally {
      setAction("");
    }
  };

  if (loading) return <div className="rounded-3xl bg-white p-8 text-center">Loading hiring inbox...</div>;

  return (
    <main className="mx-auto flex h-[calc(100vh-96px)] max-w-7xl flex-col gap-4 overflow-hidden px-4 py-4 sm:px-6">
      {error ? <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-4 text-red-700">{error}</div> : null}
      {feedback ? <div role="status" className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-emerald-700">{feedback}</div> : null}

      <div className="grid min-h-0 flex-1 overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm lg:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="flex min-h-0 flex-col border-b border-slate-100 bg-white lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-100 p-5">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-500">Hiring inbox</p>
            <h1 className="mt-1 text-xl font-black text-slate-950">Conversations</h1>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {(inbox.applications || []).map((application) => (
              <button
                key={application._id}
                type="button"
                onClick={() => setApplicationId(application._id)}
                className={`w-full rounded-2xl p-3 text-left transition ${String(application._id) === String(applicationId) ? "bg-orange-50 text-orange-800" : "hover:bg-slate-50"}`}
              >
                <span className="block font-black">{application.jobSnapshot?.companyName || "Recruiter"}</span>
                <span className="mt-1 block text-sm font-semibold text-slate-800">{application.jobSnapshot?.title || "Application"}</span>
                <span className="mt-1 block text-xs text-slate-500">{application.status}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-col bg-slate-50/70">
          {!selectedApplication ? (
            <div className="grid flex-1 place-items-center p-8 text-center text-slate-500">No hiring conversations yet.</div>
          ) : (
            <>
              <header className="border-b border-slate-100 bg-white p-5">
                <h2 className="text-xl font-black text-slate-950">{selectedApplication.jobSnapshot?.companyName || "Recruiter"}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedApplication.jobSnapshot?.title || "Application"} · {selectedApplication.status}</p>
              </header>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-6" aria-live="polite">
                {threadItems.length ? threadItems.map(({ type, item }) => {
                  if (type === "message") {
                    const mine = item.senderRole === "candidate";
                    return (
                      <div key={`message-${item._id}`} className={`max-w-[78%] rounded-2xl p-3 text-sm shadow-sm ${mine ? "ml-auto bg-orange-500 text-white" : "bg-white text-slate-800"}`}>
                        <p className="whitespace-pre-wrap">{item.body}</p>
                        <p className="mt-1 text-[11px] opacity-70">{formatDate(item.createdAt)}</p>
                      </div>
                    );
                  }
                  if (type === "assignment") {
                    return (
                      <div key={`assignment-${item._id}`} className="max-w-2xl rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-sky-700"><FileCheck2 size={18} /><span className="text-xs font-black uppercase">Assignment</span></div>
                        <h3 className="mt-2 font-black text-slate-950">{item.title}</h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{item.instructions}</p>
                        {item.dueAt ? <p className="mt-2 text-xs font-bold text-slate-500">Due {formatDate(item.dueAt)}</p> : null}
                        {item.attachment?.url ? (
                          <a href={item.attachment.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-xl border border-sky-200 px-3 py-2 text-sm font-black text-sky-700 hover:bg-sky-50">
                            Open assignment file
                          </a>
                        ) : null}
                        {["assigned", "submitted"].includes(item.status) ? (
                          <div className="mt-3 grid gap-2">
                            <textarea value={submissionDrafts[item._id]?.response || ""} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [item._id]: { ...current[item._id], response: event.target.value } }))} placeholder="Your response" className="min-h-20 rounded-xl border border-sky-100 p-3 text-sm outline-none focus:border-sky-400" />
                            <input value={submissionDrafts[item._id]?.link || ""} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [item._id]: { ...current[item._id], link: event.target.value } }))} placeholder="Optional HTTPS work link" className="h-10 rounded-xl border border-sky-100 px-3 text-sm outline-none focus:border-sky-400" />
                            <button type="button" onClick={() => submitAssignment(item)} disabled={action === `assignment-${item._id}`} className="w-fit rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Submit assignment</button>
                          </div>
                        ) : null}
                      </div>
                    );
                  }
                  return (
                    <div key={`offer-${item._id}`} className="max-w-2xl rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-emerald-700"><CheckCircle2 size={18} /><span className="text-xs font-black uppercase">Offer letter</span></div>
                      <h3 className="mt-2 font-black text-slate-950">{item.title}</h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{item.terms}</p>
                      {item.salaryAmount ? <p className="mt-3 font-black">Rs {Number(item.salaryAmount).toLocaleString("en-IN")} / {item.salaryPeriod}</p> : null}
                      {item.status === "sent" ? (
                        <div className="mt-4 flex gap-2">
                          <button type="button" onClick={() => respondToOffer("accepted")} disabled={action.startsWith("offer-")} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-black text-white disabled:opacity-50">Accept</button>
                          <button type="button" onClick={() => respondToOffer("declined")} disabled={action.startsWith("offer-")} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-black text-red-700 disabled:opacity-50">Decline</button>
                        </div>
                      ) : null}
                    </div>
                  );
                }) : (
                  <div className="grid h-full place-items-center text-center text-sm text-slate-500">
                    <div><MessageSquare className="mx-auto mb-3 text-slate-300" /><p>The recruiter has not started a conversation.</p></div>
                  </div>
                )}
              </div>

              <form onSubmit={sendMessage} className="shrink-0 border-t border-slate-100 bg-white p-3">
                <div className="flex gap-2">
                  <textarea value={messageBody} onChange={(event) => setMessageBody(event.target.value)} disabled={!workspace.conversation} maxLength={3000} placeholder={workspace.conversation ? "Write a message" : "Recruiter must start the conversation"} className="min-h-12 flex-1 resize-none rounded-2xl border border-orange-100 p-3 text-sm outline-none focus:border-orange-400 disabled:bg-slate-50" />
                  <button disabled={action === "message" || !messageBody.trim() || !workspace.conversation} className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-500 text-white disabled:opacity-50" aria-label="Send"><Send size={18} /></button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
