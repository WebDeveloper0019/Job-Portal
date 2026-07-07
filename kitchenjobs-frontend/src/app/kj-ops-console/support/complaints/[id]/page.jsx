"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "-";

export default function AdminComplaintDetailPage() {
  const params = useParams();
  const complaintId = params?.id;
  const [complaint, setComplaint] = useState(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadComplaint = useCallback(async () => {
    if (!complaintId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/complaints/${complaintId}`);
      const result = await readApiJson(response, "Unable to load complaint.");
      setComplaint(result.data?.complaint || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load complaint.");
      setComplaint(null);
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    const timer = window.setTimeout(loadComplaint, 0);
    return () => window.clearTimeout(timer);
  }, [loadComplaint]);

  const updateStatus = async (status) => {
    setSaving(status);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/complaints/${complaintId}`, {
        method: "PATCH",
        body: JSON.stringify({ status, note: note || `Marked ${status} by admin.` }),
      });
      const result = await readApiJson(response, "Unable to update complaint.");
      setMessage(result.message || "Complaint updated.");
      setNote("");
      await loadComplaint();
    } catch (requestError) {
      setError(requestError.message || "Unable to update complaint.");
    } finally {
      setSaving("");
    }
  };

  if (loading) return <div className="grid min-h-[420px] place-items-center rounded-2xl bg-white"><Loader2 className="h-8 w-8 animate-spin text-orange-600" /></div>;

  if (!complaint) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <Link href="/kj-ops-console/support/complaints" className="inline-flex items-center gap-2 text-sm font-bold text-red-700"><ArrowLeft size={16} /> Back to complaints</Link>
        <h1 className="mt-4 text-2xl font-black text-red-900">Complaint not found</h1>
        <p className="mt-2 text-sm text-red-700">{error || "This complaint is unavailable."}</p>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <Link href="/kj-ops-console/support/complaints" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600"><ArrowLeft size={16} /> Back to complaints</Link>
        <p className="mt-5 text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Complaint Detail</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">{complaint.subject}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{complaint.status}</span>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-700">{complaint.severity}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">{complaint.category}</span>
        </div>
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-gray-900">Complaint</h2>
          <div className="mt-5 space-y-3 text-sm text-gray-700">
            <p>From: <span className="font-black">{complaint.complainantEmail || complaint.complainant?.email || "-"}</span></p>
            <p>Against: <span className="font-black">{complaint.againstLabel || complaint.againstUser?.email || "-"}</span></p>
            <p>Created: <span className="font-black">{formatDate(complaint.createdAt)}</span></p>
            <p className="leading-6">{complaint.message}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-gray-900">Admin action</h2>
          <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={5} placeholder="Add note or resolution..." className="mt-5 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button onClick={() => updateStatus("in_review")} disabled={Boolean(saving)} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-amber-100 px-5 text-sm font-black text-amber-700 hover:bg-amber-50 disabled:opacity-60">In review</button>
            <button onClick={() => updateStatus("resolved")} disabled={Boolean(saving)} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-60"><CheckCircle2 size={16} /> Resolve</button>
            <button onClick={() => updateStatus("dismissed")} disabled={Boolean(saving)} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-100 px-5 text-sm font-black text-red-600 hover:bg-red-50 disabled:opacity-60"><XCircle size={16} /> Dismiss</button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black text-gray-900">Timeline</h2>
        <div className="mt-5 space-y-3">
          {(complaint.timeline || []).length === 0 ? <p className="text-sm text-gray-500">No timeline yet.</p> : null}
          {(complaint.timeline || []).map((item, index) => (
            <div key={`${item.label}-${index}`} className="rounded-xl border border-gray-100 p-4">
              <p className="text-sm font-black text-gray-900">{item.label}</p>
              <p className="mt-1 text-xs text-gray-500">{formatDate(item.at)}</p>
              {item.note ? <p className="mt-2 text-sm text-gray-700">{item.note}</p> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
