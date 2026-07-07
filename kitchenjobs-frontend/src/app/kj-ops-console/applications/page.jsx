"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  Loader2,
  Mail,
  Phone,
  Search,
  UserCheck,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value))
    : "-";
const formatStatus = (value = "") => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

function StatCard({ title, value, icon: Icon, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "amber"
        ? "bg-amber-50 text-amber-700"
        : "bg-orange-50 text-orange-700";
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className={`grid h-11 w-11 place-items-center rounded-xl ${toneClass}`}>
        <Icon size={21} />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-1 text-2xl font-black text-gray-900">{value}</p>
    </div>
  );
}

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({});
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionId, setActionId] = useState("");

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (status !== "all") query.set("status", status);
      const response = await apiFetch(`/admin/applications?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load applications.");
      setApplications(result.data?.applications || []);
      setStats(result.data?.stats || null);
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load applications.");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(loadApplications, 250);
    return () => window.clearTimeout(timer);
  }, [loadApplications]);

  const statValues = useMemo(
    () => ({
      total: stats?.total ?? pagination.total ?? 0,
      review: (stats?.viewed || 0) + (stats?.under_review || 0),
      shortlisted: stats?.shortlisted || 0,
      interviews: stats?.interview_scheduled || 0,
    }),
    [pagination.total, stats]
  );

  const updateStatus = async (application, nextStatus) => {
    setActionId(`${application.id}-${nextStatus}`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/applications/${application.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, note: "Updated by admin." }),
      });
      const result = await readApiJson(response, "Unable to update application.");
      setMessage(result.message || "Application updated.");
      await loadApplications();
    } catch (requestError) {
      setError(requestError.message || "Unable to update application.");
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Applications</p>
          <h1 className="mt-1 text-2xl font-black text-gray-900">Job Applications</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Track real applications, candidate details, recruiter pipeline status and hiring progress.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total applications" value={formatNumber(statValues.total)} icon={FileText} />
        <StatCard title="In review" value={formatNumber(statValues.review)} icon={Clock3} tone="amber" />
        <StatCard title="Shortlisted" value={formatNumber(statValues.shortlisted)} icon={UserCheck} tone="green" />
        <StatCard title="Interviews" value={formatNumber(statValues.interviews)} icon={CalendarCheck} />
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-black text-gray-900">Application pipeline</h2>
            <p className="mt-1 text-sm text-gray-500">Search and update application status from admin.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                type="text"
                placeholder="Search candidate, job, company..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-80"
              />
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            >
              <option value="all">All status</option>
              <option value="applied">Applied</option>
              <option value="under_review">Under review</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="interview_scheduled">Interview scheduled</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {["Candidate", "Contact", "Job", "Company", "Applied", "Status", "Actions"].map((heading) => (
                  <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={7} className="px-4 py-8 text-center text-sm font-semibold text-gray-500">Loading applications...</td></tr> : null}
              {!loading && applications.length === 0 ? <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-500">No applications found.</td></tr> : null}
              {!loading && applications.map((application) => (
                <tr key={application.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4">
                    <p className="font-bold text-gray-900">{application.candidateUser?.name || application.candidateSnapshot?.name || "Candidate"}</p>
                    <p className="text-xs text-gray-500">{application.candidateSnapshot?.headline || "Candidate"}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="flex items-center gap-1 text-sm font-semibold text-gray-800"><Mail size={13} className="text-gray-400" /> {application.candidateUser?.email || application.candidateSnapshot?.email || "-"}</p>
                    <p className="mt-1 flex items-center gap-1 text-sm text-gray-500"><Phone size={13} className="text-gray-400" /> {application.candidateUser?.phone || application.candidateSnapshot?.phone || "-"}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="flex items-center gap-1 text-sm font-bold text-gray-900"><BriefcaseBusiness size={14} className="text-orange-500" /> {application.jobSnapshot?.title || application.job?.title || "-"}</p>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-700">{application.jobSnapshot?.companyName || application.job?.company?.name || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatDate(application.appliedAt)}</td>
                  <td className="px-4 py-4">
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{formatStatus(application.status)}</span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <Link href={`/kj-ops-console/applications/${application.id}`} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:border-orange-200 hover:text-orange-600"><Eye size={16} /></Link>
                      <button onClick={() => updateStatus(application, "under_review")} className="rounded-lg border border-gray-200 p-2 text-amber-600 hover:bg-amber-50" aria-label="Mark under review">
                        {actionId === `${application.id}-under_review` ? <Loader2 size={16} className="animate-spin" /> : <Clock3 size={16} />}
                      </button>
                      <button onClick={() => updateStatus(application, "shortlisted")} className="rounded-lg border border-gray-200 p-2 text-emerald-600 hover:bg-emerald-50" aria-label="Shortlist">
                        <CheckCircle2 size={16} />
                      </button>
                      <button onClick={() => updateStatus(application, "rejected")} className="rounded-lg border border-gray-200 p-2 text-red-500 hover:bg-red-50" aria-label="Reject">
                        <XCircle size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
