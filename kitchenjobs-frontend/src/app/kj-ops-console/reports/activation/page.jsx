"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, ArrowDown, BriefcaseBusiness, RefreshCw, Users } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { StateMessage } from "@/components/ui/kitchen";

const Funnel = ({ title, icon: Icon, stages = [] }) => (
  <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600"><Icon size={20} /></span><div><h2 className="font-black text-gray-900">{title}</h2><p className="text-xs text-gray-500">Current aggregate conversion</p></div></div>
    <ol className="mt-5 space-y-2">
      {stages.map((stage, index) => (
        <li key={stage.key}>
          {index ? <ArrowDown size={15} className="mx-auto my-1 text-gray-300" aria-hidden="true" /> : null}
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center justify-between gap-4"><span className="text-sm font-bold text-gray-700">{stage.label}</span><strong className="text-xl font-black text-gray-950">{stage.count.toLocaleString("en-IN")}</strong></div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500"><span>{stage.fromStartPercent}% of registrations</span>{index ? <span>{stage.fromPreviousPercent}% from previous step</span> : null}</div>
          </div>
        </li>
      ))}
    </ol>
  </section>
);

const Trend = ({ series }) => {
  const rows = useMemo(() => {
    const dates = new Map();
    Object.entries(series || {}).forEach(([key, values]) => values.forEach((item) => dates.set(item.date, { ...(dates.get(item.date) || { date: item.date }), [key]: item.count })));
    return [...dates.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  }, [series]);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-2">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><Activity size={20} /></span><div><h2 className="font-black text-gray-900">Recent platform activity</h2><p className="text-xs text-gray-500">Latest 14 active days from the last 30 days</p></div></div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500"><th className="px-3 py-3">Date</th><th className="px-3 py-3">Registrations</th><th className="px-3 py-3">Applications</th><th className="px-3 py-3">Published jobs</th></tr></thead><tbody>{rows.map((row) => <tr key={row.date} className="border-b border-gray-100"><td className="px-3 py-3 font-bold text-gray-800">{row.date}</td><td className="px-3 py-3">{row.registrations || 0}</td><td className="px-3 py-3">{row.applications || 0}</td><td className="px-3 py-3">{row.publishedJobs || 0}</td></tr>)}</tbody></table>
        {!rows.length ? <p className="py-8 text-center text-sm text-gray-500">No activity was recorded in this period.</p> : null}
      </div>
    </section>
  );
};

const fetchActivationReport = async () => {
  const response = await apiFetch("/admin/reports/activation");
  const result = await readApiJson(response, "Unable to load activation reporting.");
  return result.data || null;
};

export default function ActivationReportPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await fetchActivationReport());
    } catch (requestError) {
      setError(requestError.message || "Unable to load activation reporting.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchActivationReport()
      .then((result) => { if (active) setData(result); })
      .catch((requestError) => { if (active) setError(requestError.message || "Unable to load activation reporting."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-black uppercase tracking-[0.18em] text-orange-600">Growth operations</p><h1 className="mt-1 text-2xl font-black text-gray-950">Activation funnel</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-gray-500">See where candidates and recruiters stop before reaching a useful outcome. The report contains aggregate counts only.</p></div><button type="button" onClick={load} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-black text-white disabled:opacity-50"><RefreshCw size={17} className={loading ? "animate-spin" : ""} />Refresh</button></div></header>
      {loading ? <StateMessage type="loading" title="Loading activation funnel" /> : null}
      {!loading && error ? <StateMessage type="error" title="Activation report did not load" description={error} action={<button type="button" onClick={load} className="kj-button-primary">Try again</button>} /> : null}
      {!loading && data ? <><div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">{data.privacy}</div><div className="grid gap-6 xl:grid-cols-2"><Funnel title="Candidate journey" icon={Users} stages={data.candidates} /><Funnel title="Recruiter journey" icon={BriefcaseBusiness} stages={data.recruiters} /><Trend series={data.last30Days} /></div></> : null}
    </div>
  );
}

