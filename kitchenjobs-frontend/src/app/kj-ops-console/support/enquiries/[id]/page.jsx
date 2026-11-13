"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Mail,
  MessageCircleReply,
  MessageSquareText,
  Phone,
  Send,
  User,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const statusClass = {
  new: "bg-yellow-50 text-yellow-700",
  in_progress: "bg-blue-50 text-blue-700",
  resolved: "bg-green-50 text-green-700",
  spam: "bg-red-50 text-red-700",
};

const priorityClass = {
  high: "bg-red-50 text-red-700",
  normal: "bg-gray-50 text-gray-700",
};

const statusLabel = {
  new: "New",
  in_progress: "In Progress",
  resolved: "Resolved",
  spam: "Spam",
};

const deliveryStatusLabel = {
  queued: "Queued",
  sent: "Accepted by email provider",
  delivered: "Delivered",
  opened: "Opened",
  clicked: "Link clicked",
  failed: "Failed",
  bounced: "Bounced",
  complained: "Marked as spam",
};

const deliveryStatusClass = {
  queued: "bg-amber-50 text-amber-700",
  sent: "bg-blue-50 text-blue-700",
  delivered: "bg-emerald-50 text-emerald-700",
  opened: "bg-emerald-50 text-emerald-700",
  clicked: "bg-emerald-50 text-emerald-700",
  failed: "bg-red-50 text-red-700",
  bounced: "bg-red-50 text-red-700",
  complained: "bg-red-50 text-red-700",
};

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "-";

function SectionCard({ title, description, children, action }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-black text-gray-900">{title}</h2>
          {description ? <p className="mt-1 text-xs text-gray-500">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <Icon size={17} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-gray-500">{title}</p>
          <h3 className="mt-0.5 truncate text-sm font-bold text-gray-900">{value}</h3>
        </div>
      </div>
    </div>
  );
}

export default function ViewEnquiryPage() {
  const params = useParams();
  const id = params?.id;
  const [enquiry, setEnquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [reply, setReply] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/inquiries/${id}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load enquiry.");
      }
      setEnquiry(result.data?.inquiry || null);
      const item = result.data?.inquiry;
      setReply(
        item
          ? `Hi ${item.name},\n\nThank you for contacting KitchenJobs. We reviewed your request regarding "${item.subject}".\n\nRegards,\nKitchenJobs Support Team`
          : ""
      );
    } catch (requestError) {
      setError(requestError.message || "Unable to load enquiry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect --
     * The enquiry detail page intentionally loads server state when the route id changes.
     */
    if (id) load();
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const updateStatus = async (status) => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/inquiries/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to update status.");
      setEnquiry(result.data?.inquiry || enquiry);
      setMessage("Status updated.");
    } catch (requestError) {
      setError(requestError.message || "Unable to update status.");
    } finally {
      setSaving(false);
    }
  };

  const addNote = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/inquiries/${id}/notes`, {
        method: "POST",
        body: JSON.stringify({ note }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to add note.");
      setEnquiry(result.data?.inquiry || enquiry);
      setNote("");
      setMessage("Internal note added.");
    } catch (requestError) {
      setError(requestError.message || "Unable to add note.");
    } finally {
      setSaving(false);
    }
  };

  const sendReply = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/inquiries/${id}/reply`, {
        method: "POST",
        body: JSON.stringify({
          subject: `Re: ${enquiry?.subject || "KitchenJobs enquiry"}`,
          message: reply,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to send reply.");
      setEnquiry(result.data?.inquiry || enquiry);
      setMessage("Reply sent to user.");
    } catch (requestError) {
      setError(requestError.message || "Unable to send reply.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="rounded-2xl border border-orange-100 bg-white p-8 text-center text-sm font-bold text-gray-500">Loading enquiry...</div>;
  }

  if (!enquiry) {
    return <div className="rounded-2xl border border-red-100 bg-red-50 p-8 text-center text-sm font-bold text-red-700">{error || "Enquiry not found."}</div>;
  }

  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <Link href="/kj-ops-console/support/enquiries" className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700">
          <ArrowLeft size={14} />
          Back to Enquiries
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Enquiry Details</p>
            <h1 className="mt-1 truncate text-2xl font-black text-gray-950">{enquiry.subject}</h1>
            <p className="mt-1 text-xs text-gray-500">ID: {enquiry.id} · Created {formatDate(enquiry.createdAt)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass[enquiry.status] || statusClass.new}`}>{statusLabel[enquiry.status] || enquiry.status}</span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${priorityClass[enquiry.priority] || priorityClass.normal}`}>{enquiry.priority} Priority</span>
              <span className="rounded-full bg-gray-50 px-2.5 py-1 text-[11px] font-bold capitalize text-gray-700">{enquiry.type}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button disabled={saving} onClick={() => updateStatus("in_progress")} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"><Clock3 size={14} /> In Progress</button>
            <button disabled={saving} onClick={() => updateStatus("resolved")} className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700 disabled:opacity-60"><CheckCircle2 size={14} /> Resolve</button>
            <button disabled={saving} onClick={() => updateStatus("spam")} className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-60"><XCircle size={14} /> Spam</button>
          </div>
        </div>
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={MessageSquareText} title="Source" value={enquiry.source || "Unknown"} />
        <StatCard icon={Clock3} title="Status" value={statusLabel[enquiry.status] || enquiry.status} />
        <StatCard icon={User} title="Name" value={enquiry.name} />
        <StatCard icon={CalendarDays} title="Updated" value={formatDate(enquiry.updatedAt)} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard title="User Information" description="Person who submitted this enquiry.">
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700"><User size={13} className="text-gray-400" /> {enquiry.name}</p>
            <p className="flex items-center gap-2 text-gray-700"><Mail size={13} className="text-gray-400" /> {enquiry.email}</p>
            {enquiry.phone ? <p className="flex items-center gap-2 text-gray-700"><Phone size={13} className="text-gray-400" /> {enquiry.phone}</p> : null}
          </div>
        </SectionCard>

        <SectionCard title="Ticket Details" description="Support classification and routing.">
          <div className="space-y-3">
            <InfoRow label="Type" value={enquiry.type} />
            <InfoRow label="Priority" value={enquiry.priority} />
            <InfoRow label="Company" value={enquiry.companyName || "-"} />
            <InfoRow label="Requirement" value={enquiry.hiringRequirement || "-"} />
          </div>
        </SectionCard>

        <SectionCard title="Email Delivery" description="Message delivery tracking.">
          <div className="space-y-3">
            <InfoRow label="Internal email" value={enquiry.emailDelivery?.internalSentAt ? "Sent" : "Not sent"} />
            <InfoRow label="Confirmation" value={enquiry.emailDelivery?.confirmationSentAt ? "Sent" : "Not sent"} />
            {enquiry.emailDelivery?.lastError ? <p className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-700">{enquiry.emailDelivery.lastError}</p> : null}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Original Message" description="Message submitted by user.">
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
            <h3 className="text-xs font-bold text-gray-900">{enquiry.subject}</h3>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-gray-700">{enquiry.message}</p>
          </div>
          <div className="mt-4">
            <label className="text-xs font-bold text-gray-700">Internal Note</label>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={5} placeholder="Add an internal support note..." className="mt-1.5 w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" />
            <button disabled={saving || note.trim().length < 2} onClick={addNote} className="mt-3 rounded-lg border border-orange-200 px-3 py-2 text-xs font-bold text-orange-600 hover:bg-orange-50 disabled:opacity-50">Add Note</button>
          </div>
        </SectionCard>

        <SectionCard title="Reply To User" description="Send a tracked email reply.">
          <textarea value={reply} onChange={(event) => setReply(event.target.value)} rows={10} className="w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" />
          <div className="mt-3 flex justify-end">
            <button disabled={saving || reply.trim().length < 10} onClick={sendReply} className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"><Send size={14} /> Send Reply</button>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Communication History" description="Exact outbound emails sent to this user. Sent records are read-only and cannot be edited.">
        {(enquiry.replies || []).length ? (
          <div className="space-y-4">
            {[...(enquiry.replies || [])].reverse().map((item, index) => {
              const deliveryStatus = item.deliveryStatus || "sent";
              const senderName = item.sentBy?.name || "KitchenJobs administrator";
              const senderEmail = item.sentBy?.email || "";

              return (
                <article key={`${item.sentAt || "reply"}-${index}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <p className="text-[11px] font-black uppercase tracking-[0.14em] text-orange-600">Email sent to {item.recipient || enquiry.email}</p>
                      <h3 className="mt-1 break-words text-sm font-black text-slate-900">{item.subject || `Re: ${enquiry.subject}`}</h3>
                      <p className="mt-1 text-xs text-slate-500">Sent by {senderName}{senderEmail ? ` (${senderEmail})` : ""} · {formatDate(item.sentAt)}</p>
                    </div>
                    <span className={`w-fit shrink-0 rounded-full px-3 py-1 text-[11px] font-black ${deliveryStatusClass[deliveryStatus] || deliveryStatusClass.sent}`}>
                      {deliveryStatusLabel[deliveryStatus] || "Accepted by email provider"}
                    </span>
                  </div>
                  <div className="whitespace-pre-wrap break-words px-4 py-4 text-sm leading-6 text-slate-700">{item.message}</div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm font-semibold text-slate-500">No replies have been sent yet.</div>
        )}
      </SectionCard>

      <SectionCard title="Timeline" description="Support activity history.">
        <div className="space-y-3">
          {(enquiry.timeline || []).map((entry, index) => (
            <div key={`${entry.at}-${index}`} className="flex gap-3 rounded-lg border border-gray-100 p-3">
              <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-orange-600"><MessageCircleReply size={14} /></div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">{entry.label}</h4>
                {entry.note ? <p className="mt-1 text-xs text-gray-500">{entry.note}</p> : null}
                <p className="mt-1 text-[11px] font-medium text-gray-400">{formatDate(entry.at)}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3">
      <span className="text-xs font-medium text-gray-600">{label}</span>
      <span className="truncate text-xs font-bold capitalize text-gray-900">{value}</span>
    </div>
  );
}

