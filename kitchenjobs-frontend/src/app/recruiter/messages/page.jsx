"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FileCheck2, MessageSquare, Search, Send } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "";

const buildThreadItems = (workspace) => [
  ...(workspace.messages || []).map((item) => ({ type: "message", at: item.createdAt, item })),
  ...(workspace.assignments || []).map((item) => ({ type: "assignment", at: item.createdAt, item })),
].sort((a, b) => new Date(a.at || 0) - new Date(b.at || 0));

export default function RecruiterMessagesPage() {
  const [conversations, setConversations] = useState([]);
  const [selectedApplicationId, setSelectedApplicationId] = useState("");
  const [workspace, setWorkspace] = useState({ messages: [], assignments: [], offer: null });
  const [query, setQuery] = useState("");
  const [jobFilter, setJobFilter] = useState("all");
  const [messageBody, setMessageBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [action, setAction] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadConversations = useCallback(async () => {
    const response = await apiFetch("/recruiter/messages");
    const result = await readApiJson(response, "Unable to load messages.");
    const loaded = result.data?.conversations || [];
    setConversations(loaded);
    setSelectedApplicationId((current) => current || loaded[0]?.application?._id || "");
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!selectedApplicationId) return;
    setWorkspaceLoading(true);
    try {
      const response = await apiFetch(`/recruiter/applications/${selectedApplicationId}/hiring-workspace`);
      const result = await readApiJson(response, "Unable to load this conversation.");
      setWorkspace(result.data || { messages: [], assignments: [], offer: null });
    } catch (requestError) {
      setError(requestError.message || "Unable to load this conversation.");
    } finally {
      setWorkspaceLoading(false);
    }
  }, [selectedApplicationId]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      loadConversations()
        .catch((requestError) => {
          if (active) setError(requestError.message || "Unable to load messages.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loadConversations]);

  useEffect(() => {
    const timer = window.setTimeout(loadWorkspace, 0);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  const jobOptions = useMemo(() => {
    const jobs = new Map();
    conversations.forEach((conversation) => {
      const title = conversation.application?.jobSnapshot?.title;
      if (title) jobs.set(title, title);
    });
    return [...jobs.values()];
  }, [conversations]);

  const filtered = conversations.filter((conversation) => {
    const application = conversation.application || {};
    const candidate = application.candidateSnapshot || {};
    const job = application.jobSnapshot || {};
    const haystack = `${candidate.name || ""} ${job.title || ""}`.toLowerCase();
    return (
      (!query.trim() || haystack.includes(query.trim().toLowerCase())) &&
      (jobFilter === "all" || job.title === jobFilter)
    );
  });

  const selectedConversation = conversations.find(
    (conversation) => String(conversation.application?._id) === String(selectedApplicationId)
  );
  const selectedApplication = selectedConversation?.application || {};
  const candidate = selectedApplication.candidateSnapshot || {};
  const job = selectedApplication.jobSnapshot || {};
  const threadItems = useMemo(() => buildThreadItems(workspace), [workspace]);

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!messageBody.trim() || !selectedApplicationId) return;
    setAction("message");
    setError("");
    try {
      const response = await apiFetch(`/recruiter/applications/${selectedApplicationId}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: messageBody }),
      });
      const result = await readApiJson(response, "Unable to send message.");
      setMessageBody("");
      setFeedback(result.message || "Message sent.");
      await Promise.all([loadConversations(), loadWorkspace()]);
    } catch (requestError) {
      setError(requestError.message || "Unable to send message.");
    } finally {
      setAction("");
    }
  };

  return (
    <div className="flex h-[calc(100vh-120px)] flex-col gap-4 overflow-hidden">
      {error ? <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</p> : null}
      {feedback ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{feedback}</p> : null}

      <section className="grid min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="flex min-h-0 flex-col border-b border-slate-100 lg:border-b-0 lg:border-r">
          <div className="space-y-3 border-b border-slate-100 p-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">Messages</p>
              <h1 className="mt-1 text-xl font-black text-slate-950">Recruiter chat</h1>
            </div>
            <label className="relative block">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search applicants" className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-orange-400" />
            </label>
            <select value={jobFilter} onChange={(event) => setJobFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400">
              <option value="all">All jobs and internships</option>
              {jobOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {loading ? (
              <p className="p-6 text-center text-sm font-semibold text-slate-500">Loading messages...</p>
            ) : filtered.length ? filtered.map((conversation) => {
              const application = conversation.application || {};
              const itemCandidate = application.candidateSnapshot || {};
              const itemJob = application.jobSnapshot || {};
              const selected = String(application._id) === String(selectedApplicationId);
              return (
                <button key={conversation._id} type="button" onClick={() => setSelectedApplicationId(application._id)} className={`w-full rounded-2xl p-3 text-left transition ${selected ? "bg-orange-50 text-orange-800" : "hover:bg-slate-50"}`}>
                  <span className="block font-black">{itemCandidate.name || "Candidate"}</span>
                  <span className="mt-1 block text-sm font-semibold text-slate-700">{itemJob.title || "Application"}</span>
                  <span className="mt-1 block truncate text-xs text-slate-500">{conversation.lastMessage?.body || "Open conversation"}</span>
                </button>
              );
            }) : (
              <p className="p-6 text-center text-sm text-slate-500">No recruiter messages yet.</p>
            )}
          </div>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-col bg-slate-50/70">
          {!selectedConversation ? (
            <div className="grid flex-1 place-items-center p-8 text-center text-slate-500">Select a conversation.</div>
          ) : (
            <>
              <header className="flex items-start justify-between gap-4 border-b border-slate-100 bg-white p-5">
                <div>
                  <h2 className="text-xl font-black text-slate-950">{candidate.name || "Candidate"}</h2>
                  <p className="mt-1 text-sm text-slate-500">{job.title || "Application"} · {selectedApplication.status}</p>
                </div>
                <Link href={`/recruiter/applications/${selectedApplication._id}`} className="rounded-xl border border-orange-200 px-3 py-2 text-sm font-black text-orange-600 hover:bg-orange-50">View application</Link>
              </header>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-6" aria-live="polite">
                {workspaceLoading ? (
                  <p className="py-8 text-center text-sm text-slate-500">Loading conversation...</p>
                ) : threadItems.length ? threadItems.map(({ type, item }) => {
                  if (type === "message") {
                    const mine = item.senderRole === "recruiter";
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
                        {item.attachment?.url ? (
                          <a href={item.attachment.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-xl border border-sky-200 px-3 py-2 text-sm font-black text-sky-700 hover:bg-sky-50">
                            Open attachment
                          </a>
                        ) : null}
                        {item.submission?.response ? <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm"><strong>Submission:</strong> {item.submission.response}</p> : null}
                      </div>
                    );
                  }
                }) : (
                  <div className="grid h-full place-items-center text-center text-sm text-slate-500">
                    <div><MessageSquare className="mx-auto mb-3 text-slate-300" /><p>Start the conversation with this candidate.</p></div>
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-slate-100 bg-white p-3">
                <form onSubmit={sendMessage} className="flex gap-2">
                  <textarea value={messageBody} onChange={(event) => setMessageBody(event.target.value)} maxLength={3000} placeholder="Write a message" className="min-h-12 flex-1 resize-none rounded-2xl border border-orange-100 p-3 text-sm outline-none focus:border-orange-400" />
                  <button disabled={action === "message" || !messageBody.trim()} className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-500 text-white disabled:opacity-50" aria-label="Send"><Send size={18} /></button>
                </form>
              </div>
            </>
          )}
        </section>
      </section>
    </div>
  );
}
