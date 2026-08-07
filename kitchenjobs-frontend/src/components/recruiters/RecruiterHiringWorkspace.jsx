"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const emptyAssignment = { title: "", instructions: "", dueAt: "" };
const emptyOffer = { title: "Employment offer", terms: "", salaryAmount: "", salaryPeriod: "monthly", startDate: "", expiresAt: "" };

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "";

export default function RecruiterHiringWorkspace({ applicationId }) {
  const [workspace, setWorkspace] = useState({ messages: [], assignments: [], offer: null });
  const [messageBody, setMessageBody] = useState("");
  const [assignment, setAssignment] = useState(emptyAssignment);
  const [offer, setOffer] = useState(emptyOffer);
  const [panel, setPanel] = useState("messages");
  const [action, setAction] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const loadWorkspace = useCallback(async () => {
    if (!applicationId) return;
    const response = await apiFetch(`/recruiter/applications/${applicationId}/hiring-workspace`);
    const result = await readApiJson(response, "Unable to load the hiring workspace.");
    setWorkspace(result.data || { messages: [], assignments: [], offer: null });
    if (result.data?.offer) {
      setOffer({
        title: result.data.offer.title || "Employment offer",
        terms: result.data.offer.terms || "",
        salaryAmount: String(result.data.offer.salaryAmount || ""),
        salaryPeriod: result.data.offer.salaryPeriod || "monthly",
        startDate: result.data.offer.startDate?.slice?.(0, 10) || "",
        expiresAt: result.data.offer.expiresAt?.slice?.(0, 16) || "",
      });
    }
  }, [applicationId]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadWorkspace().catch((requestError) => setError(requestError.message)), 0);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  const runAction = async (key, request, successMessage) => {
    setAction(key);
    setError("");
    setFeedback("");
    try {
      const response = await request();
      const result = await readApiJson(response, successMessage);
      setFeedback(result.message || successMessage);
      await loadWorkspace();
      return true;
    } catch (requestError) {
      setError(requestError.message || "Unable to complete this action.");
      return false;
    } finally {
      setAction("");
    }
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!messageBody.trim()) return;
    const sent = await runAction(
      "message",
      () => apiFetch(`/recruiter/applications/${applicationId}/messages`, { method: "POST", body: JSON.stringify({ body: messageBody }) }),
      "Message sent."
    );
    if (sent) setMessageBody("");
  };

  const sendAssignment = async (event) => {
    event.preventDefault();
    const sent = await runAction(
      "assignment",
      () => apiFetch(`/recruiter/applications/${applicationId}/assignments`, { method: "POST", body: JSON.stringify(assignment) }),
      "Assignment sent."
    );
    if (sent) setAssignment(emptyAssignment);
  };

  const sendOffer = async (event) => {
    event.preventDefault();
    await runAction(
      "offer",
      () => apiFetch(`/recruiter/applications/${applicationId}/offer`, { method: "PUT", body: JSON.stringify(offer) }),
      "Offer sent."
    );
  };

  return (
    <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-[0.18em] text-orange-500">Hiring workspace</p><h2 className="mt-1 text-2xl font-black text-slate-950">Communicate and close the hire</h2></div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Hiring tools">
          {[['messages', 'Messages'], ['assignments', 'Assignments'], ['offer', 'Offer letter']].map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={panel === value} onClick={() => setPanel(value)} className={`rounded-xl px-4 py-2 text-sm font-black focus-visible:outline-2 focus-visible:outline-orange-500 ${panel === value ? "bg-orange-500 text-white" : "border border-orange-100 text-slate-700"}`}>{label}</button>
          ))}
        </div>
      </div>

      {error ? <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</div> : null}
      {feedback ? <div role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{feedback}</div> : null}

      {panel === "messages" ? (
        <div className="mt-5">
          <div className="max-h-96 space-y-3 overflow-y-auto rounded-2xl bg-slate-50 p-4" aria-live="polite">
            {(workspace.messages || []).length ? workspace.messages.map((message) => (
              <div key={message._id} className={`max-w-[85%] rounded-2xl p-3 text-sm ${message.senderRole === "recruiter" ? "ml-auto bg-orange-500 text-white" : "bg-white text-slate-800 shadow-sm"}`}>
                <p className="whitespace-pre-wrap">{message.body}</p><p className="mt-1 text-[11px] opacity-70">{formatDate(message.createdAt)}</p>
              </div>
            )) : <p className="py-8 text-center text-sm text-slate-500">Start a secure conversation with this candidate.</p>}
          </div>
          <form onSubmit={sendMessage} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="recruiter-message">Message candidate</label>
            <textarea id="recruiter-message" value={messageBody} onChange={(event) => setMessageBody(event.target.value)} maxLength={3000} placeholder="Write a message" className="min-h-12 flex-1 rounded-2xl border border-orange-100 p-3 focus-visible:outline-2 focus-visible:outline-orange-500" />
            <button disabled={action === "message" || !messageBody.trim()} className="rounded-2xl bg-orange-500 px-6 font-black text-white disabled:opacity-50">Send</button>
          </form>
        </div>
      ) : null}

      {panel === "assignments" ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <form onSubmit={sendAssignment} className="space-y-3 rounded-2xl border border-sky-100 p-4">
            <h3 className="font-black text-slate-950">Send an assignment</h3>
            <input required value={assignment.title} onChange={(event) => setAssignment((current) => ({ ...current, title: event.target.value }))} maxLength={160} placeholder="Assignment title" className="h-11 w-full rounded-xl border border-sky-100 px-3 focus-visible:outline-2 focus-visible:outline-sky-500" />
            <textarea required value={assignment.instructions} onChange={(event) => setAssignment((current) => ({ ...current, instructions: event.target.value }))} maxLength={5000} placeholder="Instructions and evaluation criteria" className="min-h-32 w-full rounded-xl border border-sky-100 p-3 focus-visible:outline-2 focus-visible:outline-sky-500" />
            <label className="block text-xs font-bold text-slate-600">Due date<input type="datetime-local" value={assignment.dueAt} onChange={(event) => setAssignment((current) => ({ ...current, dueAt: event.target.value }))} className="mt-1 h-11 w-full rounded-xl border border-sky-100 px-3" /></label>
            <button disabled={action === "assignment"} className="rounded-xl bg-sky-600 px-5 py-2 font-black text-white disabled:opacity-50">Send assignment</button>
          </form>
          <div className="space-y-3">
            {(workspace.assignments || []).map((item) => (
              <article key={item._id} className="rounded-2xl border border-sky-100 p-4"><div className="flex justify-between gap-2"><h3 className="font-black">{item.title}</h3><span className="text-xs font-bold text-sky-700">{item.status}</span></div><p className="mt-2 line-clamp-3 text-sm text-slate-600">{item.instructions}</p>{item.submission?.response ? <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm"><strong>Submission:</strong> {item.submission.response}</p> : null}</article>
            ))}
          </div>
        </div>
      ) : null}

      {panel === "offer" ? (
        <form onSubmit={sendOffer} className="mt-5 grid gap-3 rounded-2xl border border-emerald-100 p-4 sm:grid-cols-2">
          <div className="sm:col-span-2 flex items-center justify-between"><h3 className="font-black text-slate-950">Create an auditable offer</h3>{workspace.offer ? <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{workspace.offer.status}</span> : null}</div>
          <input required value={offer.title} onChange={(event) => setOffer((current) => ({ ...current, title: event.target.value }))} maxLength={180} placeholder="Offer title" className="h-11 rounded-xl border border-emerald-100 px-3 focus-visible:outline-2 focus-visible:outline-emerald-500 sm:col-span-2" />
          <textarea required value={offer.terms} onChange={(event) => setOffer((current) => ({ ...current, terms: event.target.value }))} maxLength={8000} placeholder="Role, location, probation, benefits and other terms" className="min-h-40 rounded-xl border border-emerald-100 p-3 focus-visible:outline-2 focus-visible:outline-emerald-500 sm:col-span-2" />
          <input type="number" min="0" value={offer.salaryAmount} onChange={(event) => setOffer((current) => ({ ...current, salaryAmount: event.target.value }))} placeholder="Salary amount" className="h-11 rounded-xl border border-emerald-100 px-3" />
          <select value={offer.salaryPeriod} onChange={(event) => setOffer((current) => ({ ...current, salaryPeriod: event.target.value }))} className="h-11 rounded-xl border border-emerald-100 px-3"><option value="monthly">Monthly</option><option value="yearly">Yearly</option><option value="daily">Daily</option><option value="hourly">Hourly</option></select>
          <label className="text-xs font-bold text-slate-600">Joining date<input type="date" value={offer.startDate} onChange={(event) => setOffer((current) => ({ ...current, startDate: event.target.value }))} className="mt-1 h-11 w-full rounded-xl border border-emerald-100 px-3" /></label>
          <label className="text-xs font-bold text-slate-600">Offer expires<input type="datetime-local" value={offer.expiresAt} onChange={(event) => setOffer((current) => ({ ...current, expiresAt: event.target.value }))} className="mt-1 h-11 w-full rounded-xl border border-emerald-100 px-3" /></label>
          <button disabled={action === "offer"} className="w-fit rounded-xl bg-emerald-600 px-5 py-2 font-black text-white disabled:opacity-50 sm:col-span-2">{workspace.offer ? "Update and resend offer" : "Send offer"}</button>
        </form>
      ) : null}
    </section>
  );
}
