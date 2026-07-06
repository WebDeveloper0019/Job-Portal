"use client";

import { useEffect, useState } from "react";
import { BriefcaseBusiness, CheckCircle2, Loader2, Star, Users } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));

function StatCard({ title, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-600">
        <Icon size={21} />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-1 text-2xl font-black text-gray-900">{value}</p>
    </div>
  );
}

export default function JobReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin/reports/jobs");
        const result = await readApiJson(response, "Unable to load job reports.");
        setData(result.data || null);
      } catch (requestError) {
        setError(requestError.message || "Unable to load job reports.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = data?.stats || {};

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Reports</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Job Reports</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">Live job, city and performance analytics.</p>
      </div>

      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      {!loading && data ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total jobs" value={formatNumber(stats.jobs)} icon={BriefcaseBusiness} />
            <StatCard title="Active" value={formatNumber(stats.active)} icon={CheckCircle2} />
            <StatCard title="Featured" value={formatNumber(stats.featured)} icon={Star} />
            <StatCard title="Internships" value={formatNumber(stats.internships)} icon={Users} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-gray-900">Top jobs</h2>
              <div className="mt-5 space-y-3">
                {(data.topJobs || []).map((job) => (
                  <div key={job.id} className="rounded-xl border border-gray-100 p-4">
                    <p className="font-black text-gray-900">{job.title}</p>
                    <p className="mt-1 text-sm text-gray-500">{job.company?.name || "-"} · {formatNumber(job.applicationsCount)} applications · {formatNumber(job.views)} views</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-gray-900">Top cities</h2>
              <div className="mt-5 space-y-3">
                {(data.cities || []).map((city) => (
                  <div key={city._id || "unknown"} className="flex justify-between rounded-xl border border-gray-100 p-4 text-sm">
                    <span className="font-bold text-gray-900">{city._id || "Unknown"}</span>
                    <span className="text-gray-600">{formatNumber(city.count)} jobs · {formatNumber(city.applications)} applications</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
