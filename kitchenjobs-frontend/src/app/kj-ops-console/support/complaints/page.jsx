"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Eye, Loader2, Search } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "-";

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (status !== "all") query.set("status", status);
      const response = await apiFetch(`/admin/complaints?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load complaints.");
      setComplaints(result.data?.complaints || []);
      setStats(result.data?.stats || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load complaints.");
    } finally {
      setLoading(false);
    }
  }, [keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(loadComplaints, 250);
    return () => window.clearTimeout(timer);
  }, [loadComplaints]);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Support</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Complaints</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">Review user reports, fake job complaints and trust/safety cases.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><AlertTriangle className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Total</p><p className="text-2xl font-black">{stats?.total || 0}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><Clock3 className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Open</p><p className="text-2xl font-black">{stats?.open || 0}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><CheckCircle2 className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Resolved</p><p className="text-2xl font-black">{stats?.resolved || 0}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><Clock3 className="text-violet-600" /><p className="mt-4 text-sm text-gray-500">Appeals</p><p className="text-2xl font-black">{stats?.appeal_pending || 0}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><AlertTriangle className="text-red-600" /><p className="mt-4 text-sm text-gray-500">Restricted</p><p className="text-2xl font-black">{stats?.accountsRestricted || 0}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><Clock3 className="text-sky-600" /><p className="mt-4 text-sm text-gray-500">Avg. review</p><p className="text-2xl font-black">{stats?.averageResolutionHours || 0}h</p></div>
      </div>

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Search complaints..." className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-80" />
          </label>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100">
            <option value="all">All status</option>
            <option value="open">Open</option>
            <option value="in_review">In review</option>
            <option value="appeal_pending">Appeal pending</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[960px] text-left">
            <thead><tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{["Subject", "Complainant", "Against", "Category", "Severity", "Status", "Created", "Action"].map((h) => <th key={h} className="px-4 py-4 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={8} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
              {!loading && complaints.length === 0 ? <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-gray-500">No complaints found.</td></tr> : null}
              {!loading && complaints.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4 font-bold text-gray-900">{item.subject}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{item.complainantEmail || item.complainant?.email || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{item.againstLabel || item.againstUser?.email || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{item.category}</td>
                  <td className="px-4 py-4"><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-700">{item.severity}</span></td>
                  <td className="px-4 py-4"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{item.status}</span></td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatDate(item.createdAt)}</td>
                  <td className="px-4 py-4"><Link href={`/kj-ops-console/support/complaints/${item.id}`} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:text-orange-600 inline-flex"><Eye size={16} /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
