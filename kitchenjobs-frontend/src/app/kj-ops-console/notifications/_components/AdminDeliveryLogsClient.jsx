"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Mail, MessageSquareText, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "-";

export default function AdminDeliveryLogsClient({ channel = "email" }) {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isSms = channel === "sms";

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch(`/admin/delivery-logs?channel=${channel}&limit=50`);
        const result = await readApiJson(response, "Unable to load delivery logs.");
        setLogs(result.data?.deliveryLogs || []);
        setStats(result.data?.stats || null);
      } catch (requestError) {
        setError(requestError.message || "Unable to load delivery logs.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [channel]);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Notifications</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">{isSms ? "SMS Delivery Logs" : "Email Delivery Logs"}</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">
          Live provider delivery logs. Configure Resend/MSG91 webhooks to populate delivery events automatically.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">{isSms ? <MessageSquareText className="text-orange-600" /> : <Mail className="text-orange-600" />}<p className="mt-4 text-sm text-gray-500">Total</p><p className="text-2xl font-black">{stats?.total || 0}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><CheckCircle2 className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Delivered</p><p className="text-2xl font-black">{stats?.byStatus?.delivered || 0}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><XCircle className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Failed</p><p className="text-2xl font-black">{stats?.byStatus?.failed || 0}</p></div>
      </div>

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black text-gray-900">Recent delivery events</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[960px] text-left">
            <thead><tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{["Recipient", "Provider", "Type", "Subject", "Status", "Event time"].map((h) => <th key={h} className="px-4 py-4 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={6} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
              {!loading && logs.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">No delivery logs found.</td></tr> : null}
              {!loading && logs.map((log) => (
                <tr key={log.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4 text-sm font-bold text-gray-900">{log.recipient}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.provider}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.messageType || log.template || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.subject || "-"}</td>
                  <td className="px-4 py-4"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{log.status}</span></td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatDate(log.eventAt || log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
