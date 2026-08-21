"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  Loader2,
  PauseCircle,
  Search,
  Star,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value))
    : "-";

const formatStatus = (value = "") =>
  String(value || "").replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

const statusStyles = {
  active: "bg-emerald-50 text-emerald-700",
  draft: "bg-amber-50 text-amber-700",
  paused: "bg-slate-100 text-slate-700",
  closed: "bg-red-50 text-red-700",
  expired: "bg-red-50 text-red-700",
};

const getDisplayStatus = (job) => {
  if (job?.moderationStatus === "pending") return { label: "Pending Review", tone: "bg-blue-50 text-blue-700" };
  if (job?.moderationStatus === "needs_changes") return { label: "Changes Requested", tone: "bg-amber-50 text-amber-700" };
  if (job?.moderationStatus === "rejected") return { label: "Rejected", tone: "bg-red-50 text-red-700" };
  return { label: formatStatus(job?.status), tone: statusStyles[job?.status] || statusStyles.draft };
};

function StatCard({ title, value, icon: Icon, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "amber"
        ? "bg-amber-50 text-amber-700"
        : tone === "red"
          ? "bg-red-50 text-red-700"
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

export default function AdminJobsClient({
  title = "Job Management",
  eyebrow = "Jobs",
  description = "Manage live job posts, moderation status, featured listings and application performance.",
  defaultStatus = "all",
  defaultModerationStatus = "all",
  kind = "all",
  featuredOnly = false,
}) {
  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({});
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState(defaultStatus);
  const [moderationStatus, setModerationStatus] = useState(defaultModerationStatus);
  const [listingKind, setListingKind] = useState(kind);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionId, setActionId] = useState("");

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (listingKind !== "all") query.set("kind", listingKind);
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (status !== "all") query.set("status", status);
      if (moderationStatus !== "all") query.set("moderationStatus", moderationStatus);
      if (featuredOnly) query.set("featured", "true");
      const response = await apiFetch(`/admin/jobs?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load jobs.");
      setJobs(result.data?.jobs || []);
      setStats(result.data?.stats || null);
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load jobs.");
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [featuredOnly, keyword, listingKind, moderationStatus, status]);

  useEffect(() => {
    const timer = window.setTimeout(loadJobs, 250);
    return () => window.clearTimeout(timer);
  }, [loadJobs]);

  const statValues = useMemo(
    () => ({
      total: stats?.jobs ?? pagination.total ?? 0,
      active: stats?.active || 0,
      draft: stats?.draft || 0,
      featured: stats?.featured || 0,
      closed: (stats?.closed || 0) + (stats?.expired || 0),
    }),
    [pagination.total, stats]
  );

  const updateJob = async (job, updates) => {
    const actionKey = `${job.id}-${Object.keys(updates).join("-")}`;
    setActionId(actionKey);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/jobs/${job.id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
      const result = await readApiJson(response, "Unable to update job.");
      setMessage(result.message || "Job updated.");
      await loadJobs();
    } catch (requestError) {
      setError(requestError.message || "Unable to update job.");
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">{eyebrow}</p>
          <h1 className="mt-1 text-2xl font-black text-gray-900">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">{description}</p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard title="Total jobs" value={formatNumber(statValues.total)} icon={BriefcaseBusiness} />
        <StatCard title="Active" value={formatNumber(statValues.active)} icon={CheckCircle2} tone="green" />
        <StatCard title="Pending review" value={formatNumber(stats?.moderation?.pending || 0)} icon={PauseCircle} tone="amber" />
        <StatCard title="Featured" value={formatNumber(statValues.featured)} icon={Star} />
        <StatCard title="Closed/Expired" value={formatNumber(statValues.closed)} icon={XCircle} tone="red" />
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        {kind === "all" ? (
          <div className="mb-5 flex flex-wrap gap-2" aria-label="Opportunity type">
            {[["all", "All"], ["job", "Jobs"], ["internship", "Internships"]].map(([value, label]) => (
              <button key={value} type="button" onClick={() => setListingKind(value)} aria-pressed={listingKind === value} className={`rounded-xl px-4 py-2 text-sm font-bold ${listingKind === value ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                {label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-black text-gray-900">Jobs database</h2>
            <p className="mt-1 text-sm text-gray-500">Search, approve, pause, close or feature job posts.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                type="text"
                placeholder="Search job, company, city..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-80"
              />
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            >
              <option value="all">All status</option>
              <option value="active">Active</option>
              <option value="draft">Draft/Pending</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
              <option value="expired">Expired</option>
            </select>
            <select
              value={moderationStatus}
              onChange={(event) => setModerationStatus(event.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            >
              <option value="all">All moderation</option>
              <option value="pending">Pending review</option>
              <option value="approved">Approved</option>
              <option value="needs_changes">Changes requested</option>
              <option value="rejected">Rejected</option>
              <option value="not_submitted">Not submitted</option>
            </select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {["Job", "Company", "Location", "Type", "Salary", "Applications", "Status", "Featured", "Actions"].map((heading) => (
                  <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-sm font-semibold text-gray-500">Loading jobs...</td></tr>
              ) : null}
              {!loading && jobs.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-500">No jobs found.</td></tr>
              ) : null}
              {!loading && jobs.map((job) => (
                <tr key={job.id} className="border-b border-gray-100 transition hover:bg-orange-50/30">
                  <td className="px-4 py-4">
                    <p className="font-bold text-gray-900">{job.title}</p>
                    <p className="text-xs text-gray-500">{job.publicId || job.slug} · {formatDate(job.createdAt)}</p>
                  </td>
                  <td className="px-4 py-4 text-sm font-semibold text-gray-800">{job.company?.name || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{job.locationLabel || "-"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatStatus(job.jobType)}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{job.salaryLabel}</td>
                  <td className="px-4 py-4 text-sm font-bold text-gray-900">{formatNumber(job.applicationsCount)}</td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${getDisplayStatus(job).tone}`}>
                      {getDisplayStatus(job).label}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      onClick={() => updateJob(job, { isFeatured: !job.isFeatured })}
                      disabled={job.status !== "active"}
                      className={`rounded-full px-3 py-1 text-xs font-black ${job.isFeatured ? "bg-orange-50 text-orange-700" : "bg-gray-100 text-gray-600"}`}
                    >
                      {job.isFeatured ? "Featured" : "Normal"}
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <Link href={`/kj-ops-console/jobs/all/${job.id}`} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:border-orange-200 hover:text-orange-600">
                        <Eye size={16} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => updateJob(job, { status: "active" })}
                        disabled={job.status === "active"}
                        className="rounded-lg border border-gray-200 p-2 text-emerald-600 hover:bg-emerald-50 disabled:opacity-40"
                        aria-label="Activate job"
                      >
                        {actionId === `${job.id}-status` ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateJob(job, { status: job.status === "paused" ? "active" : "paused" })}
                        disabled={!['active', 'paused'].includes(job.status)}
                        className="rounded-lg border border-gray-200 p-2 text-amber-600 hover:bg-amber-50"
                        aria-label="Pause job"
                      >
                        <PauseCircle size={16} />
                      </button>
                      {job.moderationStatus === "pending" ? (
                        <button
                          type="button"
                          onClick={() => updateJob(job, { status: "draft" })}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-black text-orange-700 hover:bg-orange-50"
                        >
                          Request changes
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => updateJob(job, { status: "closed" })}
                        disabled={job.status === "closed"}
                        className="rounded-lg border border-gray-200 p-2 text-red-500 hover:bg-red-50 disabled:opacity-40"
                        aria-label="Close job"
                      >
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
