"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, Loader2, Mail, Search } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "-";

export default function AdminEmailLogsPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin/notifications?limit=50");
        const result = await readApiJson(response, "Unable to load notification logs.");
        setLogs(result.data?.notifications || []);
        setStats(result.data?.stats || null);
      } catch (requestError) {
        setError(requestError.message || "Unable to load notification logs.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Notifications</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Notification Logs</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">Live platform notification records. Email provider delivery events need a dedicated webhook log table.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><Bell className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Total notifications</p><p className="text-2xl font-black">{formatNumber(stats?.total)}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><Mail className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Unread</p><p className="text-2xl font-black">{formatNumber(stats?.unread)}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><CheckCircle2 className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Types</p><p className="text-2xl font-black">{formatNumber(Object.keys(stats?.byType || {}).length)}</p></div>
      </div>

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-lg font-black text-gray-900"><Search size={18} /> Recent logs</div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead><tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{["Recipient", "Type", "Title", "Read", "Created"].map((h) => <th key={h} className="px-4 py-4 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={5} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
              {!loading && logs.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">No logs found.</td></tr> : null}
              {!loading && logs.map((log) => (
                <tr key={log.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4 text-sm text-gray-700">{log.recipient?.email || "-"}</td>
                  <td className="px-4 py-4 text-sm font-bold text-gray-900">{log.type}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.title}</td>
                  <td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-black ${log.isRead ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{log.isRead ? "Read" : "Unread"}</span></td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatDate(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
