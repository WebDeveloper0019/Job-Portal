"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Headphones,
  LoaderCircle,
  LockKeyhole,
  MessageSquareText,
  FileText,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Send,
  Star,
  Tag,
  UserRound,
  XCircle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/apiClient";
import MarkdownArticle from "@/components/blog/MarkdownArticle";
import SupportReplyEditor from "@/components/support/SupportReplyEditor";
import { SUPPORT_NOTIFICATIONS_READ_EVENT } from "@/components/support/SupportUnreadBadge";

const formatDate = (value) => new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
}).format(new Date(value));

const readable = (value = "") => value.replaceAll("_", " ");

const statusTone = {
  new: "border-sky-200 bg-sky-50 text-sky-700",
  in_progress: "border-indigo-200 bg-indigo-50 text-indigo-700",
  waiting_on_user: "border-amber-200 bg-amber-50 text-amber-700",
  waiting_on_support: "border-orange-200 bg-orange-50 text-orange-700",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  closed: "border-slate-200 bg-slate-100 text-slate-600",
  spam: "border-red-200 bg-red-50 text-red-700",
};

const timelineSteps = ["Submitted", "Assigned", "In progress", "Waiting for you", "Resolved"];

function TicketStatusTimeline({ ticket }) {
  let activeIndex = 0;
  if (ticket.assignedTo) activeIndex = 1;
  if (["in_progress", "waiting_on_support"].includes(ticket.status) || ticket.firstRespondedAt) activeIndex = 2;
  if (ticket.status === "waiting_on_user") activeIndex = 3;
  if (["resolved", "closed"].includes(ticket.status)) activeIndex = 4;

  const currentMessage = ticket.status === "waiting_on_support"
    ? "Your reply was sent. KitchenJobs Support will respond next."
    : ticket.status === "waiting_on_user"
      ? "KitchenJobs Support has replied and is waiting for you."
      : ticket.status === "resolved"
        ? "The support team marked this request as resolved."
        : ticket.status === "closed"
          ? "This support request is closed."
          : ticket.status === "in_progress"
            ? "The support team is working on this request."
            : "Your request is in the support queue.";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-7">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-950">Request progress</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">{currentMessage}</p>
        </div>
        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusTone[ticket.status] || statusTone.closed}`}>
          {readable(ticket.status)}
        </span>
      </div>
      <ol className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-5" aria-label="Support request progress">
        {timelineSteps.map((step, index) => {
          const complete = index < activeIndex || activeIndex === timelineSteps.length - 1;
          const current = index === activeIndex && activeIndex < timelineSteps.length - 1;
          return (
            <li key={step} className="relative flex items-center gap-3 sm:block">
              <div className="flex items-center sm:w-full">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-black ${complete ? "border-emerald-500 bg-emerald-500 text-white" : current ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 bg-white text-slate-400"}`}>
                  {complete ? <CheckCircle2 size={16} /> : index + 1}
                </span>
                {index < timelineSteps.length - 1 ? <span className={`hidden h-0.5 flex-1 sm:block ${index < activeIndex ? "bg-emerald-400" : "bg-slate-200"}`} /> : null}
              </div>
              <span className={`text-xs font-bold sm:mt-2 sm:block ${complete || current ? "text-slate-800" : "text-slate-400"}`}>{step}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function TicketFact({ label, children }) {
  return (
    <div className="border-b border-slate-100 py-3 last:border-0">
      <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold capitalize text-slate-800">{children}</dd>
    </div>
  );
}

function ConversationEntry({ item, customerName }) {
  const isCustomer = item.authorRole === "customer";
  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
      <header className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5 ${isCustomer ? "border-orange-100 bg-orange-50/80" : "border-sky-100 bg-sky-50/80"}`}>
        <div className="flex min-w-0 items-center gap-3">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${isCustomer ? "bg-orange-500 text-white" : "bg-[#172033] text-white"}`}>
            {isCustomer ? <UserRound size={17} /> : <Headphones size={17} />}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-slate-900">{isCustomer ? customerName || "You" : "KitchenJobs Support"}</p>
            <p className="text-[11px] font-medium text-slate-500">{isCustomer ? "Customer reply" : "Support team reply"}</p>
          </div>
        </div>
        <time className="text-xs font-medium text-slate-500" dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
      </header>
      <div className="px-5 py-5 sm:px-6">
        <MarkdownArticle content={item.body} />
        {item.attachments?.length ? <div className="mt-5 border-t border-slate-100 pt-4"><p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">Attachments</p><div className="flex flex-wrap gap-2">{item.attachments.map((attachment) => <a key={attachment._id || attachment.key || attachment.originalName} href={attachment.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-300 hover:text-orange-700"><FileText size={15} className="shrink-0" /><span className="truncate">{attachment.originalName}</span><span className="shrink-0 font-medium text-slate-400">{Math.max(1, Math.round(attachment.size / 1024))} KB</span></a>)}</div></div> : null}
      </div>
    </article>
  );
}

export default function SupportTicketConversation({ ticketId, user }) {
  const [ticket, setTicket] = useState(null);
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [rating, setRating] = useState(0);
  const [error, setError] = useState("");
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const replyRef = useRef(null);
  const fileInputRef = useRef(null);

  const load = useCallback(async ({ quiet = false } = {}) => {
    try {
      const response = await apiFetch(`/support/tickets/${ticketId}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to load this request.");
      setTicket(result.data.ticket);
      setError("");
      setLastCheckedAt(new Date());
      window.dispatchEvent(new Event(SUPPORT_NOTIFICATIONS_READ_EVENT));
    } catch (loadError) {
      if (!quiet) setError(loadError.message);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    const timer = window.setTimeout(() => load(), 0);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") load({ quiet: true });
    }, 10000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [load]);

  const reply = async (event) => {
    event.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      const payload = new FormData();
      payload.append("message", message);
      attachments.forEach((file) => payload.append("attachments", file));
      const response = await apiFetch(`/support/tickets/${ticketId}/replies`, { method: "POST", body: payload });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to send your reply.");
      setTicket(result.data.ticket);
      setMessage("");
      setAttachments([]);
      toast.success("Reply added to your support request.");
    } catch (replyError) {
      toast.error(replyError.message);
    } finally {
      setSending(false);
    }
  };

  const chooseAttachments = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    const allowed = new Set(["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "image/jpeg", "image/png", "image/webp"]);
    const combined = [...attachments, ...selected].slice(0, 3);
    if (selected.some((file) => !allowed.has(file.type) || file.size > 5 * 1024 * 1024)) {
      toast.error("Use PDF, DOCX, JPG, PNG or WEBP files up to 5 MB each.");
      return;
    }
    if (attachments.length + selected.length > 3) toast.error("You can attach up to 3 files per reply.");
    setAttachments(combined);
  };

  const changeStatus = async (action) => {
    setChangingStatus(true);
    try {
      const response = await apiFetch(`/support/tickets/${ticketId}/${action}`, { method: "PATCH" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || `Unable to ${action} this request.`);
      setTicket(result.data.ticket);
      toast.success(action === "close" ? "Support request closed." : "Support request reopened.");
    } catch (statusError) {
      toast.error(statusError.message);
    } finally {
      setChangingStatus(false);
    }
  };

  const submitRating = async (value) => {
    setRating(value);
    try {
      const response = await apiFetch(`/support/tickets/${ticketId}/rating`, { method: "POST", body: JSON.stringify({ rating: value }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to save your rating.");
      setTicket(result.data.ticket);
      toast.success(result.message);
    } catch (ratingError) {
      setRating(0);
      toast.error(ratingError.message);
    }
  };

  if (loading) return <div className="flex justify-center rounded-[2rem] bg-white p-16"><LoaderCircle className="animate-spin text-orange-500" /></div>;
  if (error) return <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">{error}</div>;

  const closed = ["closed", "spam"].includes(ticket.status);
  const canReopen = ["resolved", "closed"].includes(ticket.status);
  const messages = ticket.messages || [];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/support/requests" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-orange-600">
          <ArrowLeft size={17} /> Back to my requests
        </Link>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <RefreshCw size={14} className="text-emerald-600" />
          Updates automatically{lastCheckedAt ? ` · checked ${lastCheckedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-24">
          <div className="border-b border-slate-200 bg-[#172033] px-5 py-4 text-white">
            <div className="flex items-center gap-2 text-sm font-extrabold"><MessageSquareText size={17} /> Ticket information</div>
          </div>
          <dl className="px-5 py-1">
            <TicketFact label="Ticket number">{ticket.ticketNumber}</TicketFact>
            <TicketFact label="Status"><span className={`inline-flex rounded-full border px-2.5 py-1 text-xs ${statusTone[ticket.status] || statusTone.closed}`}>{readable(ticket.status)}</span></TicketFact>
            <TicketFact label="Category">{readable(ticket.category)}</TicketFact>
            <TicketFact label="Priority">{ticket.priority}</TicketFact>
            <TicketFact label="Account">{readable(ticket.accountType)}</TicketFact>
            <TicketFact label="Submitted">{formatDate(ticket.createdAt)}</TicketFact>
            <TicketFact label="Last updated">{formatDate(ticket.updatedAt)}</TicketFact>
            {ticket.relatedRecord?.label ? <TicketFact label="Related to">{ticket.relatedRecord.label}</TicketFact> : null}
          </dl>
          <div className="border-t border-slate-100 p-4">
            {canReopen ? (
              <button type="button" disabled={changingStatus} onClick={() => changeStatus("reopen")} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-bold text-orange-700 disabled:opacity-60">
                {changingStatus ? <LoaderCircle size={16} className="animate-spin" /> : <RotateCcw size={16} />} Reopen request
              </button>
            ) : !closed ? (
              <button type="button" disabled={changingStatus} onClick={() => changeStatus("close")} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60">
                {changingStatus ? <LoaderCircle size={16} className="animate-spin" /> : <XCircle size={16} />} Close request
              </button>
            ) : null}
          </div>
        </aside>

        <section className="min-w-0 space-y-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-orange-600">View ticket #{ticket.ticketNumber}</p>
                <h2 className="mt-2 text-xl font-extrabold leading-snug text-slate-950 sm:text-2xl">{ticket.subject}</h2>
              </div>
              {!closed ? <button type="button" onClick={() => replyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"><Send size={15} /> Reply</button> : null}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 bg-slate-50 px-5 py-3 text-xs font-medium text-slate-500 sm:px-7">
              <span className="inline-flex items-center gap-1.5"><Tag size={14} /> {readable(ticket.category)}</span>
              <span className="inline-flex items-center gap-1.5"><Clock3 size={14} /> Opened {formatDate(ticket.createdAt)}</span>
              <span className="inline-flex items-center gap-1.5"><LockKeyhole size={14} /> Private to you and KitchenJobs</span>
            </div>
          </div>

          <TicketStatusTimeline ticket={ticket} />

          {canReopen ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5"><h3 className="font-extrabold text-slate-900">How was your support experience?</h3><p className="mt-1 text-xs text-slate-600">Your rating helps KitchenJobs improve response quality.</p><div className="mt-3 flex gap-2">{[1, 2, 3, 4, 5].map((value) => { const selected = value <= (ticket.satisfaction?.rating || rating); return <button key={value} type="button" onClick={() => submitRating(value)} aria-label={`Rate ${value} out of 5`} className={`rounded-lg border p-2 ${selected ? "border-amber-300 bg-amber-100 text-amber-600" : "border-slate-200 bg-white text-slate-400"}`}><Star size={19} fill={selected ? "currentColor" : "none"} /></button>; })}</div>{ticket.satisfaction?.rating ? <p className="mt-2 text-xs font-bold text-emerald-700">Thank you — you rated this support request {ticket.satisfaction.rating}/5.</p> : null}</div> : null}

          <div className="space-y-4">
            {messages.map((item) => <ConversationEntry key={item._id || `${item.createdAt}-${item.body}`} item={item} customerName={user?.name} />)}
          </div>

          {!closed ? (
            <form ref={replyRef} onSubmit={reply} className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                <h3 className="text-lg font-extrabold text-slate-950">Reply to this ticket</h3>
                <p className="mt-1 text-xs text-slate-500">Replying as {user?.name || "your account"}. Your response is saved securely with this request.</p>
              </div>
              <div className="p-5 sm:p-6">
                <p className="mb-2 text-sm font-bold text-slate-700">Message</p>
                <SupportReplyEditor value={message} onChange={setMessage} placeholder="Describe what happened, what you expected, and any steps you already tried…" />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">Never include passwords, OTPs, card details or government ID numbers.</p>
                  <span className={`text-xs tabular-nums ${message.length > 5000 ? "font-bold text-red-600" : "text-slate-400"}`}>{message.length} / 5000</span>
                </div>
                <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold text-slate-800">Attachments</p><p className="mt-1 text-xs text-slate-500">Up to 3 private files · PDF, DOCX, JPG, PNG or WEBP · 5 MB each</p></div><button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-orange-300"><Paperclip size={16} /> Add files</button></div>
                  <input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,image/jpeg,image/png,image/webp" className="hidden" onChange={chooseAttachments} />
                  {attachments.length ? <div className="mt-3 space-y-2">{attachments.map((file, index) => <div key={`${file.name}-${file.size}`} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><span className="min-w-0 truncate font-semibold text-slate-700">{file.name} · {Math.max(1, Math.round(file.size / 1024))} KB</span><button type="button" onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${file.name}`} className="shrink-0 text-slate-400 hover:text-red-600"><X size={16} /></button></div>)}</div> : null}
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button disabled={sending || !message.trim() || message.length > 5000} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
                    {sending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />} Submit reply
                  </button>
                  <Link href="/support/requests" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50">Cancel</Link>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm">
              <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={19} />
              <div><strong className="block text-slate-900">This support request is closed.</strong>If you still need help with the same issue, reopen it from the ticket information panel.</div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
