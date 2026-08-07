"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "";

export default function CandidateHiringInboxPage() {
  const [inbox, setInbox] = useState({ applications: [], conversations: [], assignments: [], offers: [] });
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

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!messageBody.trim()) return;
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
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <header className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-500">Hiring inbox</p>
        <h1 className="mt-2 text-3xl font-black text-slate-950">Messages, assignments and offers</h1>
        <p className="mt-2 text-sm text-slate-600">Keep every recruiter conversation and decision connected to the correct application.</p>
      </header>

      {error ? <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-4 text-red-700">{error}</div> : null}
      {feedback ? <div role="status" className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-emerald-700">{feedback}</div> : null}

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="rounded-3xl border border-orange-100 bg-white p-3 shadow-sm">
          <h2 className="px-3 py-2 font-black text-slate-950">Applications</h2>
          <div className="space-y-2">
            {(inbox.applications || []).map((application) => (
              <button
                key={application._id}
                type="button"
                onClick={() => setApplicationId(application._id)}
                className={`w-full rounded-2xl p-3 text-left focus-visible:outline-2 focus-visible:outline-orange-500 ${String(application._id) === String(applicationId) ? "bg-orange-50 text-orange-800" : "hover:bg-slate-50"}`}
              >
                <span className="block font-black">{application.jobSnapshot?.title || "Application"}</span>
                <span className="mt-1 block text-xs">{application.jobSnapshot?.companyName || "Employer"} · {application.status}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="min-w-0 space-y-5">
          {!selectedApplication ? (
            <div className="rounded-3xl border border-orange-100 bg-white p-8 text-center text-slate-500">No hiring conversations yet.</div>
          ) : (
            <>
              <div className="rounded-3xl border border-orange-100 bg-white p-5 shadow-sm">
                <h2 className="text-xl font-black text-slate-950">{selectedApplication.jobSnapshot?.title}</h2>
                <div className="mt-4 max-h-96 space-y-3 overflow-y-auto" aria-live="polite">
                  {(workspace.messages || []).length ? workspace.messages.map((item) => (
                    <div key={item._id} className={`max-w-[85%] rounded-2xl p-3 text-sm ${item.senderRole === "candidate" ? "ml-auto bg-orange-500 text-white" : "bg-slate-100 text-slate-800"}`}>
                      <p className="whitespace-pre-wrap">{item.body}</p>
                      <p className="mt-1 text-[11px] opacity-70">{formatDate(item.createdAt)}</p>
                    </div>
                  )) : <p className="py-8 text-center text-sm text-slate-500">The recruiter has not started a conversation.</p>}
                </div>
                {workspace.conversation ? (
                  <form onSubmit={sendMessage} className="mt-4 flex gap-2">
                    <label className="sr-only" htmlFor="candidate-message">Reply</label>
                    <textarea id="candidate-message" value={messageBody} onChange={(event) => setMessageBody(event.target.value)} maxLength={3000} placeholder="Write a reply" className="min-h-12 flex-1 rounded-2xl border border-orange-100 p-3 focus-visible:outline-2 focus-visible:outline-orange-500" />
                    <button disabled={action === "message" || !messageBody.trim()} className="rounded-2xl bg-orange-500 px-5 font-black text-white disabled:opacity-50">Send</button>
                  </form>
                ) : null}
              </div>

              {(workspace.assignments || []).map((assignment) => (
                <article key={assignment._id} className="rounded-3xl border border-sky-100 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap justify-between gap-2"><h2 className="text-lg font-black">{assignment.title}</h2><span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">{assignment.status}</span></div>
                  <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{assignment.instructions}</p>
                  {assignment.dueAt ? <p className="mt-2 text-xs font-bold text-slate-500">Due {formatDate(assignment.dueAt)}</p> : null}
                  {["assigned", "submitted"].includes(assignment.status) ? (
                    <div className="mt-4 grid gap-2">
                      <textarea value={submissionDrafts[assignment._id]?.response || ""} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [assignment._id]: { ...current[assignment._id], response: event.target.value } }))} placeholder="Your response" className="min-h-24 rounded-xl border border-sky-100 p-3 focus-visible:outline-2 focus-visible:outline-sky-500" />
                      <input value={submissionDrafts[assignment._id]?.link || ""} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [assignment._id]: { ...current[assignment._id], link: event.target.value } }))} placeholder="Optional HTTPS work link" className="h-11 rounded-xl border border-sky-100 px-3 focus-visible:outline-2 focus-visible:outline-sky-500" />
                      <button type="button" onClick={() => submitAssignment(assignment)} disabled={action === `assignment-${assignment._id}`} className="w-fit rounded-xl bg-sky-600 px-4 py-2 font-bold text-white disabled:opacity-50">Submit assignment</button>
                    </div>
                  ) : null}
                </article>
              ))}

              {workspace.offer ? (
                <article className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl font-black">{workspace.offer.title}</h2><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{workspace.offer.status}</span></div>
                  <p className="mt-4 whitespace-pre-wrap text-sm text-slate-700">{workspace.offer.terms}</p>
                  {workspace.offer.salaryAmount ? <p className="mt-3 font-black">₹{Number(workspace.offer.salaryAmount).toLocaleString("en-IN")} / {workspace.offer.salaryPeriod}</p> : null}
                  {workspace.offer.status === "sent" ? (
                    <div className="mt-5 flex gap-3">
                      <button type="button" onClick={() => respondToOffer("accepted")} disabled={action.startsWith("offer-")} className="rounded-xl bg-emerald-600 px-5 py-2 font-black text-white disabled:opacity-50">Accept offer</button>
                      <button type="button" onClick={() => respondToOffer("declined")} disabled={action.startsWith("offer-")} className="rounded-xl border border-red-200 px-5 py-2 font-black text-red-700 disabled:opacity-50">Decline</button>
                    </div>
                  ) : null}
                </article>
              ) : null}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
