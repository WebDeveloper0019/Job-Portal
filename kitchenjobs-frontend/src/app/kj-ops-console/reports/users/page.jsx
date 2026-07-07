"use client";

import { useEffect, useState } from "react";
import { Building2, Loader2, ShieldCheck, UserCheck, Users } from "lucide-react";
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

export default function UserReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin/reports/users");
        const result = await readApiJson(response, "Unable to load user reports.");
        setData(result.data || null);
      } catch (requestError) {
        setError(requestError.message || "Unable to load user reports.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const roles = Object.fromEntries((data?.roles || []).map((row) => [row._id, row.count]));
  const statuses = Object.fromEntries((data?.statuses || []).map((row) => [row._id, row.count]));

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Reports</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">User Reports</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">Live user, candidate and recruiter counts from database.</p>
      </div>

      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      {!loading && data ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total users" value={formatNumber((roles.candidate || 0) + (roles.recruiter || 0) + (roles.admin || 0))} icon={Users} />
            <StatCard title="Candidates" value={formatNumber(roles.candidate)} icon={UserCheck} />
            <StatCard title="Recruiters" value={formatNumber(roles.recruiter)} icon={Building2} />
            <StatCard title="Active accounts" value={formatNumber(statuses.active)} icon={ShieldCheck} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-gray-900">Candidate health</h2>
              <div className="mt-5 space-y-3 text-sm text-gray-700">
                <p>Total profiles: <span className="font-black">{formatNumber(data.candidates?.total)}</span></p>
                <p>Open to work: <span className="font-black">{formatNumber(data.candidates?.openToWork)}</span></p>
                <p>Resume uploaded: <span className="font-black">{formatNumber(data.candidates?.resumeUploaded)}</span></p>
                <p>High completion: <span className="font-black">{formatNumber(data.candidates?.highCompletion)}</span></p>
              </div>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-gray-900">Recruiter verification</h2>
              <div className="mt-5 space-y-3 text-sm text-gray-700">
                <p>Total profiles: <span className="font-black">{formatNumber(data.recruiters?.total)}</span></p>
                <p>Pending: <span className="font-black">{formatNumber(data.recruiters?.verification?.pending)}</span></p>
                <p>Verified: <span className="font-black">{formatNumber(data.recruiters?.verification?.verified)}</span></p>
                <p>Rejected: <span className="font-black">{formatNumber(data.recruiters?.verification?.rejected)}</span></p>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
