"use client";
/* eslint-disable react-hooks/set-state-in-effect -- async route loaders intentionally synchronize request state */

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, LoaderCircle, Paperclip, Send, X } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/apiClient";
import { getAdminAccess } from "@/lib/adminAccess";
import MarkdownArticle from "@/components/blog/MarkdownArticle";
import SupportReplyEditor from "@/components/support/SupportReplyEditor";

const statuses = ["new", "in_progress", "waiting_on_user", "waiting_on_support", "resolved", "closed", "spam"];
const allowedTypes = new Set(["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "image/jpeg", "image/png", "image/webp"]);
const quickReplies = [
  { label: "Request more details", text: "Thank you for contacting KitchenJobs Support. Please share the exact steps you followed, the error shown, and when the issue occurred. Do not include passwords, OTPs or banking credentials." },
  { label: "Payment under review", text: "We are reviewing the payment status. Please share the transaction ID and payment date only. Do not send card, bank, OTP or PIN details, and please avoid making a duplicate payment while we check." },
  { label: "Issue resolved", text: "We have completed the required correction. Please refresh KitchenJobs and try again. If the same issue continues, reply here with the latest error message." },
];

function AttachmentLinks({ attachments = [] }) {
  if (!attachments.length) return null;
  return <div className="mt-4 flex flex-wrap gap-2">{attachments.map((attachment) => <a key={attachment._id || attachment.originalName} href={attachment.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-orange-300"><FileText size={14} /><span className="truncate">{attachment.originalName}</span><span className="text-slate-400">{Math.max(1, Math.round(attachment.size / 1024))} KB</span></a>)}</div>;
}

export default function AdminSupportTicketPage({ params }) {
  const { ticketId } = use(params);
  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [internal, setInternal] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);
  const deliveryUnavailable = Boolean(
    ticket && (
      ticket.requesterState?.deliveryAvailable === false ||
      !ticket.user ||
      ticket.user.status === "deleted" ||
      String(ticket.user.email || "").endsWith("@privacy.invalid")
    )
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ticketResponse, adminResponse, agentsResponse] = await Promise.all([
        apiFetch(`/admin/support/tickets/${ticketId}`),
        apiFetch("/admin-auth/me"),
        apiFetch("/admin/support/agents"),
      ]);
      const [ticketResult, adminResult, agentsResult] = await Promise.all([
        ticketResponse.json().catch(() => ({})),
        adminResponse.json().catch(() => ({})),
        agentsResponse.json().catch(() => ({})),
      ]);
      if (!ticketResponse.ok) throw new Error(ticketResult.message || "Unable to load ticket.");
      setTicket(ticketResult.data.ticket);
      setAgents(agentsResponse.ok ? agentsResult.data?.agents || [] : []);
      const access = getAdminAccess(adminResult.data?.admin);
      setCanEdit(adminResponse.ok && access.permissionLevel === "editor");
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => { load(); }, [load]);

  const update = async (payload) => {
    setSaving(true);
    try {
      const response = await apiFetch(`/admin/support/tickets/${ticketId}`, { method: "PATCH", body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to update ticket.");
      setTicket(result.data.ticket);
      toast.success(result.message);
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const send = async (event) => {
    event.preventDefault();
    if (!message.trim() || !canEdit) return;
    setSaving(true);
    try {
      const payload = new FormData();
      payload.append("message", message);
      payload.append("internal", String(deliveryUnavailable || internal));
      attachments.forEach((file) => payload.append("attachments", file));
      const response = await apiFetch(`/admin/support/tickets/${ticketId}/messages`, { method: "POST", body: payload });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to send message.");
      setTicket(result.data.ticket);
      setMessage("");
      setAttachments([]);
      toast.success(result.message);
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const chooseAttachments = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    if (selected.some((file) => !allowedTypes.has(file.type) || file.size > 5 * 1024 * 1024)) return void toast.error("Use PDF, DOCX, JPG, PNG or WEBP files up to 5 MB each.");
    if (attachments.length + selected.length > 3) toast.error("You can attach up to 3 files per message.");
    setAttachments((current) => [...current, ...selected].slice(0, 3));
  };

  if (loading) return <div className="flex justify-center p-16"><LoaderCircle className="animate-spin text-orange-500" /></div>;
  if (error) return <div className="rounded-xl bg-red-50 p-4 font-bold text-red-700">{error}</div>;

  return (
    <div className="space-y-5 text-[13px]">
      <Link href="/kj-ops-console/support/tickets" className="inline-flex items-center gap-2 font-bold text-orange-600"><ArrowLeft size={15} /> Ticket inbox</Link>
      {!canEdit ? <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 font-bold text-sky-800">View-only access: you can read this ticket, but only a support editor can reply or change it.</div> : null}
      {deliveryUnavailable ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 font-bold text-amber-900">This account has been permanently deleted and its contact information has been erased. Customer delivery is unavailable; administrators may add internal notes only.</div> : null}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <span className="text-xs font-black text-orange-600">{ticket.ticketNumber}</span>
          <h1 className="mt-1 text-2xl font-black">{ticket.subject}</h1>
          <div className="mt-6 space-y-3">
            {ticket.messages.map((item) => <article key={item._id} className={`overflow-hidden rounded-xl border ${item.internal ? "border-amber-200 bg-amber-50" : item.authorRole === "support" ? "border-blue-100 bg-blue-50" : "border-gray-200 bg-gray-50"}`}><div className="flex flex-wrap justify-between gap-2 border-b border-inherit px-4 py-2 text-[10px] font-bold uppercase text-gray-500"><span>{item.internal ? "Internal note" : item.authorRole === "support" ? "KitchenJobs Support" : ticket.user?.name || "Customer"}</span><span>{new Date(item.createdAt).toLocaleString("en-IN")}</span></div><div className="p-4"><MarkdownArticle content={item.body} /><AttachmentLinks attachments={item.attachments} /></div></article>)}
          </div>
          {canEdit ? <form onSubmit={send} className="mt-6 border-t pt-5"><div className="mb-2 flex flex-wrap justify-between gap-3"><p className="font-black">{deliveryUnavailable || internal ? "Internal note" : "Reply to customer"}</p><div className="flex items-center gap-3">{!deliveryUnavailable ? <select defaultValue="" onChange={(event) => { const reply = quickReplies.find((item) => item.label === event.target.value); if (reply) setMessage(reply.text); event.target.value = ""; }} className="rounded-lg border px-3 py-2 text-xs font-bold"><option value="">Insert quick reply…</option>{quickReplies.map((reply) => <option key={reply.label} value={reply.label}>{reply.label}</option>)}</select> : null}<span className={message.length > 5000 ? "font-bold text-red-600" : "text-slate-400"}>{message.length} / 5000</span></div></div><SupportReplyEditor value={message} onChange={setMessage} placeholder={deliveryUnavailable || internal ? "Write a private note for support staff…" : "Write a reply to the customer…"} /><div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><span><strong className="block">Attachments</strong><small className="text-slate-500">Up to 3 private files, 5 MB each</small></span><button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 font-bold"><Paperclip size={15} /> Add files</button></div><input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,image/jpeg,image/png,image/webp" className="hidden" onChange={chooseAttachments} />{attachments.length ? <div className="mt-3 space-y-2">{attachments.map((file, index) => <div key={`${file.name}-${file.size}`} className="flex justify-between gap-3 rounded-lg border bg-white px-3 py-2"><span className="truncate font-bold">{file.name}</span><button type="button" onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}><X size={15} /></button></div>)}</div> : null}</div><div className="mt-3 flex flex-wrap items-center justify-between gap-3">{deliveryUnavailable ? <span className="font-bold text-amber-800">Internal note only</span> : <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={internal} onChange={(event) => setInternal(event.target.checked)} /> Internal note (customer cannot see)</label>}<button disabled={saving || !message.trim() || message.length > 5000} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 font-bold text-white disabled:opacity-50">{saving ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />} {deliveryUnavailable || internal ? "Add note" : "Send reply"}</button></div></form> : null}
        </section>
        <aside className="h-fit rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="font-black">Customer</h2><p className="mt-3 font-bold">{deliveryUnavailable ? "Account deleted" : ticket.user?.name}</p>{!deliveryUnavailable ? <p className="text-xs text-gray-500">{ticket.user?.email}</p> : null}<p className="mt-1 capitalize text-gray-500">{ticket.accountType}</p>
          <label className="mt-6 block text-xs font-bold">Status<select value={ticket.status} disabled={saving || !canEdit} onChange={(event) => update({ status: event.target.value })} className="mt-2 w-full rounded-xl border px-3 py-2.5 capitalize disabled:bg-slate-100">{statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
          <label className="mt-4 block text-xs font-bold">Priority<select value={ticket.priority} disabled={saving || !canEdit} onChange={(event) => update({ priority: event.target.value })} className="mt-2 w-full rounded-xl border px-3 py-2.5 capitalize disabled:bg-slate-100"><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
          <label className="mt-4 block text-xs font-bold">Assigned support editor<select value={ticket.assignedTo?._id || ""} disabled={saving || !canEdit} onChange={(event) => update({ supportAgentId: event.target.value || null })} className="mt-2 w-full rounded-xl border px-3 py-2.5 disabled:bg-slate-100"><option value="">Unassigned</option>{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}{agent.title ? ` · ${agent.title}` : ""}</option>)}</select></label>
          <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600"><strong className="block text-slate-900">Service deadlines</strong><span className="block">First response: {ticket.firstRespondedAt ? "Completed" : ticket.responseDueAt ? new Date(ticket.responseDueAt).toLocaleString("en-IN") : "Not set for older ticket"}</span><span className="block">Resolution: {ticket.resolvedAt || ticket.closedAt ? "Completed" : ticket.resolutionDueAt ? new Date(ticket.resolutionDueAt).toLocaleString("en-IN") : "Not set for older ticket"}</span></div>
        </aside>
      </div>
    </div>
  );
}
