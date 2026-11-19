"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, BriefcaseBusiness, Clock3, RefreshCw, UsersRound } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { StateMessage } from "@/components/ui/kitchen";

const Metric = ({ label, value, note, icon: Icon, tone = "orange" }) => {
  const tones = {
    orange: "bg-orange-50 text-orange-600",
    red: "bg-red-50 text-red-600",
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-600",
  };
  return <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><span className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}><Icon size={20} /></span><p className="mt-4 text-sm font-bold text-gray-500">{label}</p><strong className="mt-1 block text-3xl font-black text-gray-950">{value ?? "—"}</strong><p className="mt-2 text-xs leading-5 text-gray-500">{note}</p></article>;
};

const fetchReport = async () => {
  const response = await apiFetch("/admin/reports/marketplace-health");
  const result = await readApiJson(response, "Unable to load marketplace health.");
  return result.data || null;
};

export default function MarketplaceHealthPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await fetchReport()); }
    catch (requestError) { setError(requestError.message || "Unable to load marketplace health."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    fetchReport()
      .then((result) => { if (active) setData(result); })
      .catch((requestError) => { if (active) setError(requestError.message || "Unable to load marketplace health."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const applications = data?.applications || {};
  const jobs = data?.jobs || {};
  const outcomes = data?.outcomes || {};
  return <div className="space-y-6">
    <header className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-black uppercase tracking-[0.18em] text-orange-600">Marketplace operations</p><h1 className="mt-1 text-2xl font-black text-gray-950">Responsiveness and job health</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-gray-500">Monitor waiting applications and job freshness without exposing candidate data.</p></div><button type="button" onClick={load} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-black text-white disabled:opacity-50"><RefreshCw size={17} className={loading ? "animate-spin" : ""} />Refresh</button></div></header>
    {loading ? <StateMessage type="loading" title="Loading marketplace health" /> : null}
    {!loading && error ? <StateMessage type="error" title="Marketplace health did not load" description={error} action={<button type="button" onClick={load} className="kj-button-primary">Try again</button>} /> : null}
    {!loading && data ? <><div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">{data.privacy}</div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Waiting for first response" value={applications.awaitingResponse || 0} note="Applications still at the received stage." icon={UsersRound} /><Metric label="Waiting over 24 hours" value={applications.overdue24Hours || 0} note="Recruiters should review these next." icon={Clock3} tone="amber" /><Metric label="Waiting over 48 hours" value={applications.overdue48Hours || 0} note="High-priority marketplace attention." icon={AlertTriangle} tone="red" /><Metric label="Response rate" value={`${applications.responseRate || 0}%`} note={`Median first response: ${applications.medianResponseHours ?? "not available"} hours.`} icon={UsersRound} tone="blue" /></div><div className="grid gap-4 sm:grid-cols-3"><Metric label="Active jobs" value={jobs.active || 0} note="Currently available opportunities." icon={BriefcaseBusiness} /><Metric label="Expiring in 7 days" value={jobs.expiringWithin7Days || 0} note="Recruiters can close or update them before expiry." icon={Clock3} tone="amber" /><Metric label="Stale active jobs" value={jobs.staleActive || 0} note="Expired dates still marked active; investigate worker health." icon={AlertTriangle} tone="red" /></div><section><h2 className="mb-3 text-lg font-black text-gray-950">Hiring outcomes · last 30 days</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Positions filled" value={outcomes.filledJobs || 0} note={`Average time to hire: ${outcomes.averageTimeToHireHours ?? "not available"} hours.`} icon={BriefcaseBusiness} tone="blue" /><Metric label="Closed without hire" value={outcomes.closedWithoutHire || 0} note={`${outcomes.closedJobs || 0} total jobs closed with a recorded outcome.`} icon={Clock3} tone="amber" /><Metric label="Applicants informed" value={outcomes.applicantsInformed || 0} note="Open applications finalized through confirmed job closure." icon={UsersRound} /><Metric label="Waiting after closure" value={outcomes.waitingAfterClosure || 0} note="Should remain zero; any value requires operational review." icon={AlertTriangle} tone={outcomes.waitingAfterClosure ? "red" : "orange"} /></div></section></> : null}
  </div>;
}
