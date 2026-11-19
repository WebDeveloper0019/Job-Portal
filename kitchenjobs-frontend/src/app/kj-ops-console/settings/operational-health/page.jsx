"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Clock3, Loader2, RefreshCcw, ServerCog, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const tone = (ready) => ready
  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
  : "border-red-200 bg-red-50 text-red-700";

const displayDate = (value) => value
  ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
  : "Not recorded yet";

export default function OperationalHealthPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/admin/settings/operational-health");
      const result = await readApiJson(response, "Unable to load operational health.");
      setHealth(result.data || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load operational health.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const overallHealthy = health?.overall === "healthy";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.18em] text-orange-600">Supreme Admin</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-black text-gray-900"><Activity className="text-orange-600" />Operational Health</h1>
          <p className="mt-2 text-sm text-gray-500">Private runtime, integration and background-worker status. Credentials are never displayed.</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white disabled:opacity-60">
          {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCcw size={16} />}Refresh checks
        </button>
      </header>

      {error ? <div className="rounded-2xl border border-red-200 bg-red-50 p-4 font-bold text-red-700">{error}</div> : null}
      {loading && !health ? <div className="rounded-2xl bg-white p-10 text-center"><Loader2 className="mx-auto animate-spin text-orange-600" /></div> : null}

      {health ? (
        <>
          <section className={`rounded-2xl border p-5 ${tone(overallHealthy)}`}>
            <div className="flex items-start gap-3">
              {overallHealthy ? <CheckCircle2 className="shrink-0" /> : <AlertTriangle className="shrink-0" />}
              <div><h2 className="font-black">{overallHealthy ? "All required checks are healthy" : "Operational attention is required"}</h2><p className="mt-1 text-sm">Checked {displayDate(health.checkedAt)} · release {health.runtime?.release || "unknown"} · uptime {health.runtime?.uptimeSeconds || 0}s</p></div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-black uppercase tracking-wide text-gray-500">Unresolved incidents</p>
              <p className="mt-2 text-3xl font-black text-gray-900">{health.incidents?.open || 0}</p>
            </article>
            <article className={`rounded-2xl border p-5 shadow-sm ${tone(health.incidents?.critical === 0)}`}>
              <p className="text-xs font-black uppercase tracking-wide">Critical incidents</p>
              <p className="mt-2 text-3xl font-black">{health.incidents?.critical || 0}</p>
            </article>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-lg font-black text-gray-900"><ServerCog size={20} className="text-orange-600" />Integrations</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {(health.integrations || []).map((item) => (
                <article key={item.name} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3"><div><h3 className="font-black text-gray-900">{item.name}</h3><p className="mt-1 text-xs font-bold uppercase tracking-wide text-gray-500">{String(item.status || "unknown").replaceAll("_", " ")}</p></div>{item.ready ? <CheckCircle2 className="text-emerald-600" /> : <XCircle className={item.required ? "text-red-600" : "text-amber-500"} />}</div>
                  <p className="mt-4 text-xs font-bold text-gray-500">{item.required ? "Required in production" : "Optional integration"}</p>
                </article>
              ))}
            </div>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-lg font-black text-gray-900"><Clock3 size={20} className="text-orange-600" />Background workers</h2>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
              <table className="min-w-[900px] w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-3">Worker</th><th className="px-4 py-3">State</th><th className="px-4 py-3">Schedule</th><th className="px-4 py-3">Last success</th><th className="px-4 py-3">Runs</th><th className="px-4 py-3">Last error</th></tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {(health.workers || []).map((worker) => (
                    <tr key={worker.name}><td className="px-4 py-4 font-black text-gray-900">{worker.name}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-black ${worker.healthy ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{String(worker.state || "unknown").replaceAll("_", " ")}</span></td><td className="px-4 py-4 text-gray-600">{worker.schedule || "-"}</td><td className="px-4 py-4 text-gray-600">{displayDate(worker.lastSuccessAt)}</td><td className="px-4 py-4 font-bold text-gray-700">{worker.runCount || worker.successCount || 0}</td><td className="max-w-xs px-4 py-4 text-red-600">{worker.lastError?.message || "-"}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
