"use client";

import { useEffect, useState } from "react";
import { Activity, Clock3, Loader2, Search, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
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

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const params =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search)
            : new URLSearchParams();
        const actor = params.get("actor");
        const query = new URLSearchParams({ limit: "50" });
        if (actor) query.set("actor", actor);
        const response = await apiFetch(`/admin/activity-logs?${query.toString()}`);
        const result = await readApiJson(response, "Unable to load activity logs.");
        setLogs(result.data?.logs || []);
        setStats(result.data?.stats || null);
      } catch (requestError) {
        setError(requestError.message || "Unable to load activity logs.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">
          Admin Security
        </p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Activity Logs</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">
          Live audit trail for admin actions. Use assignment “View logs” to trace one assigned admin.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <Activity className="text-orange-600" />
          <p className="mt-4 text-sm text-gray-500">Total logs</p>
          <p className="text-2xl font-black">{formatNumber(stats?.total)}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <ShieldCheck className="text-orange-600" />
          <p className="mt-4 text-sm text-gray-500">Entity types</p>
          <p className="text-2xl font-black">{formatNumber(Object.keys(stats?.byEntity || {}).length)}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <Clock3 className="text-orange-600" />
          <p className="mt-4 text-sm text-gray-500">Latest activity</p>
          <p className="text-2xl font-black">{logs[0]?.createdAt ? formatDate(logs[0].createdAt) : "-"}</p>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
          {error}
        </div>
      ) : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-lg font-black text-gray-900">
          <Search size={18} />
          Recent admin actions
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[960px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {["Admin", "Action", "Entity", "Message", "IP", "Created"].map((heading) => (
                  <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr>
              ) : null}
              {!loading && logs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">No activity logs yet.</td></tr>
              ) : null}
              {!loading && logs.map((log) => (
                <tr key={log.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4 text-sm font-bold text-gray-900">{log.actor?.email || "System"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.action}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.entityType}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.message || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.ipAddress || "-"}</td>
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
