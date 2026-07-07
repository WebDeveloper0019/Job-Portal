"use client";

import { useEffect, useState } from "react";
import { KeyRound, Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "-";

export default function AdminOtpLogsPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin/otp-logs?limit=50");
        const result = await readApiJson(response, "Unable to load OTP logs.");
        setLogs(result.data?.otpLogs || []);
        setStats(result.data?.stats || null);
      } catch (requestError) {
        setError(requestError.message || "Unable to load OTP logs.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Security Logs</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">OTP Logs</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">Safe OTP metadata only. OTP values and hashes are never shown.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><ShieldCheck className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Active OTP records</p><p className="text-2xl font-black">{formatNumber(stats?.total)}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><KeyRound className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Attempts</p><p className="text-2xl font-black">{formatNumber(stats?.attempts)}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><Smartphone className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Purposes</p><p className="text-2xl font-black">{formatNumber(Object.keys(stats?.byPurpose || {}).length)}</p></div>
      </div>

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black text-gray-900">Recent OTP requests</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead><tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{["Phone", "User", "Purpose", "Attempts", "Expiry", "Created"].map((h) => <th key={h} className="px-4 py-4 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={6} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
              {!loading && logs.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">No OTP records found.</td></tr> : null}
              {!loading && logs.map((log) => (
                <tr key={log.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4 text-sm font-bold text-gray-900">{log.phone}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.user?.email || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{String(log.purpose).replaceAll("_", " ")}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{log.attempts}</td>
                  <td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-black ${log.isExpired ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{log.isExpired ? "Expired" : formatDate(log.expiresAt)}</span></td>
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
