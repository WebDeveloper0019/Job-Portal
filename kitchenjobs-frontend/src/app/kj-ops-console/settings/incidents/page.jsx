"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCcw } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const dateTime = (value) => value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "-";

export default function ProductionIncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [status, setStatus] = useState("open");
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/settings/incidents?status=${encodeURIComponent(status)}&limit=100`);
      const result = await readApiJson(response, "Unable to load production incidents.");
      setIncidents(result.data?.incidents || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load production incidents.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, [load]);

  const changeStatus = async (incidentId, nextStatus) => {
    setWorkingId(incidentId);
    setError("");
    try {
      const response = await apiFetch(`/admin/settings/incidents/${incidentId}`, { method: "PATCH", body: JSON.stringify({ status: nextStatus }) });
      await readApiJson(response, "Unable to update the incident.");
      await load();
    } catch (requestError) {
      setError(requestError.message || "Unable to update the incident.");
    } finally {
      setWorkingId("");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-sm font-black uppercase tracking-[0.18em] text-orange-600">Supreme Admin</p><h1 className="mt-1 flex items-center gap-2 text-2xl font-black text-gray-900"><AlertTriangle className="text-orange-600" />Production Incidents</h1><p className="mt-2 text-sm text-gray-500">Deduplicated server failures with request IDs and release context. Request bodies and credentials are not stored.</p></div>
        <button type="button" onClick={load} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white disabled:opacity-60">{loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCcw size={16} />}Refresh</button>
      </header>

      <div className="flex flex-wrap gap-2">{["open", "acknowledged", "resolved"].map((value) => <button type="button" key={value} onClick={() => setStatus(value)} className={`rounded-full px-4 py-2 text-sm font-black capitalize ${status === value ? "bg-gray-900 text-white" : "border border-gray-200 bg-white text-gray-600"}`}>{value}</button>)}</div>
      {error ? <div className="rounded-2xl border border-red-200 bg-red-50 p-4 font-bold text-red-700">{error}</div> : null}

      <div className="space-y-4">
        {!loading && !incidents.length ? <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center text-emerald-700"><CheckCircle2 className="mx-auto" /><p className="mt-2 font-black">No {status} incidents</p></div> : null}
        {incidents.map((incident) => (
          <article key={incident._id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-black uppercase ${incident.severity === "critical" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{incident.severity}</span><span className="text-xs font-bold text-gray-500">{incident.code || incident.errorClass || "SERVER_ERROR"}</span><span className="text-xs font-bold text-gray-500">Occurred {incident.count} time{incident.count === 1 ? "" : "s"}</span></div><h2 className="mt-3 break-words font-black text-gray-900">{incident.method} {incident.path}</h2><p className="mt-2 break-words text-sm text-gray-600">{incident.message}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500"><span>First: {dateTime(incident.firstSeenAt)}</span><span>Last: {dateTime(incident.lastSeenAt)}</span><span>Request: {incident.lastRequestId || "-"}</span><span>Release: {incident.release || "unknown"}</span></div></div><div className="flex shrink-0 flex-wrap gap-2">{incident.status !== "acknowledged" ? <button type="button" disabled={workingId === incident._id} onClick={() => changeStatus(incident._id, "acknowledged")} className="rounded-xl border border-amber-200 px-3 py-2 text-xs font-black text-amber-700 disabled:opacity-50">Acknowledge</button> : null}{incident.status !== "resolved" ? <button type="button" disabled={workingId === incident._id} onClick={() => changeStatus(incident._id, "resolved")} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white disabled:opacity-50">Resolve</button> : null}{incident.status !== "open" ? <button type="button" disabled={workingId === incident._id} onClick={() => changeStatus(incident._id, "open")} className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-black text-gray-700 disabled:opacity-50">Reopen</button> : null}</div></div>
          </article>
        ))}
      </div>
    </div>
  );
}
