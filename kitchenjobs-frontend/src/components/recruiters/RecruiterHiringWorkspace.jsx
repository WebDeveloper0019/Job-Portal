"use client";

import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const emptyAssignment = { title: "", instructions: "", dueAt: "" };
const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "";

export default function RecruiterHiringWorkspace({
  applicationId,
  initialPanel = "messages",
  onClose,
  compact = false,
  candidateName = "Candidate",
}) {
  const [workspace, setWorkspace] = useState({ messages: [], assignments: [], offer: null });
  const [messageBody, setMessageBody] = useState("");
  const [assignment, setAssignment] = useState(emptyAssignment);
  const [assignmentFile, setAssignmentFile] = useState(null);
  const [panel, setPanel] = useState(initialPanel);
  const [action, setAction] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const loadWorkspace = useCallback(async () => {
    if (!applicationId) return;
    const response = await apiFetch(`/recruiter/applications/${applicationId}/hiring-workspace`);
    const result = await readApiJson(response, "Unable to load the hiring workspace.");
    setWorkspace(result.data || { messages: [], assignments: [], offer: null });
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
    const formData = new FormData();
    formData.set("title", assignment.title);
    formData.set("instructions", assignment.instructions);
    if (assignment.dueAt) formData.set("dueAt", assignment.dueAt);
    if (assignmentFile) formData.set("document", assignmentFile);
    const sent = await runAction(
      "assignment",
      () => apiFetch(`/recruiter/applications/${applicationId}/assignments`, { method: "POST", body: formData }),
      "Assignment sent."
    );
    if (sent) {
      setAssignment(emptyAssignment);
      setAssignmentFile(null);
    }
  };

  const panelTitle =
    panel === "assignments"
      ? `Assignment for ${candidateName}`
      : `Messages with ${candidateName}`;

  return (
    <section className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${compact ? "p-4" : "p-5 sm:p-6"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-500">
            {panel === "assignments" ? "Assignment" : "Chat"}
          </p>
          <h2 className={`mt-1 font-black text-slate-950 ${compact ? "text-lg" : "text-2xl"}`}>
            {compact ? panelTitle : "Communicate and close the hire"}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2" role={compact ? undefined : "tablist"} aria-label={compact ? undefined : "Hiring tools"}>
          {!compact
            ? [['messages', 'Messages'], ['assignments', 'Assignments']].map(([value, label]) => (
                <button key={value} type="button" role="tab" aria-selected={panel === value} onClick={() => setPanel(value)} className={`rounded-xl px-4 py-2 text-sm font-black focus-visible:outline-2 focus-visible:outline-orange-500 ${panel === value ? "bg-orange-500 text-white" : "border border-orange-100 text-slate-700"}`}>{label}</button>
              ))
            : null}
          {onClose ? (
            <button type="button" onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          ) : null}
        </div>
      </div>

      {error ? <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</div> : null}
      {feedback ? <div role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{feedback}</div> : null}

      {panel === "messages" ? (
        <div className="mt-5">
          <div className={`${compact ? "max-h-64" : "max-h-96"} space-y-3 overflow-y-auto rounded-2xl bg-slate-50 p-4`} aria-live="polite">
            {(workspace.messages || []).length ? workspace.messages.map((message) => (
              <div key={message._id} className={`max-w-[85%] rounded-2xl p-3 text-sm ${message.senderRole === "recruiter" ? "ml-auto bg-orange-500 text-white" : "bg-white text-slate-800 shadow-sm"}`}>
                <p className="whitespace-pre-wrap">{message.body}</p><p className="mt-1 text-[11px] opacity-70">{formatDate(message.createdAt)}</p>
              </div>
            )) : <p className="py-8 text-center text-sm text-slate-500">Start a secure conversation with {candidateName}.</p>}
          </div>
          <form onSubmit={sendMessage} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="recruiter-message">Message candidate</label>
            <textarea id="recruiter-message" value={messageBody} onChange={(event) => setMessageBody(event.target.value)} maxLength={3000} placeholder="Write a message" className="min-h-12 flex-1 rounded-2xl border border-orange-100 p-3 focus-visible:outline-2 focus-visible:outline-orange-500" />
            <button disabled={action === "message" || !messageBody.trim()} className="rounded-2xl bg-orange-500 px-6 font-black text-white disabled:opacity-50">Send</button>
          </form>
        </div>
      ) : null}

      {panel === "assignments" ? (
        <div className={`mt-5 grid gap-5 ${compact ? "" : "lg:grid-cols-2"}`}>
          <form onSubmit={sendAssignment} className="space-y-3 rounded-2xl border border-sky-100 p-4">
            <h3 className="font-black text-slate-950">Send an assignment</h3>
            <input required value={assignment.title} onChange={(event) => setAssignment((current) => ({ ...current, title: event.target.value }))} maxLength={160} placeholder="Assignment title" className="h-11 w-full rounded-xl border border-sky-100 px-3 focus-visible:outline-2 focus-visible:outline-sky-500" />
            <textarea required value={assignment.instructions} onChange={(event) => setAssignment((current) => ({ ...current, instructions: event.target.value }))} maxLength={5000} placeholder="Instructions and evaluation criteria" className={`${compact ? "min-h-24" : "min-h-32"} w-full rounded-xl border border-sky-100 p-3 focus-visible:outline-2 focus-visible:outline-sky-500`} />
            <label className="block text-xs font-bold text-slate-600">Due date<input type="datetime-local" value={assignment.dueAt} onChange={(event) => setAssignment((current) => ({ ...current, dueAt: event.target.value }))} className="mt-1 h-11 w-full rounded-xl border border-sky-100 px-3" /></label>
            <label className="block rounded-xl border border-dashed border-sky-200 p-3 text-sm font-bold text-slate-700">
              <span className="block text-xs uppercase tracking-wide text-sky-700">Assignment file</span>
              <span className="mt-1 block text-slate-500">{assignmentFile?.name || "PDF, JPG, PNG or WEBP up to 10MB"}</span>
              <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => setAssignmentFile(event.target.files?.[0] || null)} />
            </label>
            <button disabled={action === "assignment"} className="rounded-xl bg-sky-600 px-5 py-2 font-black text-white disabled:opacity-50">Send assignment</button>
          </form>
          <div className="space-y-3">
            {(workspace.assignments || []).map((item) => (
              <article key={item._id} className="rounded-2xl border border-sky-100 p-4"><div className="flex justify-between gap-2"><h3 className="font-black">{item.title}</h3><span className="text-xs font-bold text-sky-700">{item.status}</span></div><p className="mt-2 line-clamp-3 text-sm text-slate-600">{item.instructions}</p>{item.attachment?.url ? <a href={item.attachment.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-xl border border-sky-200 px-3 py-2 text-sm font-black text-sky-700 hover:bg-sky-50">Open attachment</a> : null}{item.submission?.response ? <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm"><strong>Submission:</strong> {item.submission.response}</p> : null}</article>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
