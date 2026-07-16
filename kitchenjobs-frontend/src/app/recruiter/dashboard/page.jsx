"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, CheckCircle2, Clock3, Eye, FileText, Search, UsersRound } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const statusLabels = {
  all: "All Status",
  active: "Active",
  draft: "Draft",
  paused: "Paused",
  closed: "Closed",
  expired: "Expired",
};

const statusStyles = {
  active: "bg-green-50 text-green-700",
  draft: "bg-yellow-50 text-yellow-700",
  pending_review: "bg-blue-50 text-blue-700",
  needs_changes: "bg-orange-50 text-orange-700",
  rejected: "bg-red-50 text-red-600",
  paused: "bg-orange-50 text-orange-700",
  closed: "bg-gray-100 text-gray-600",
  expired: "bg-red-50 text-red-600",
};

const getJobDisplayStatus = (job) => {
  if (job?.moderationStatus === "rejected") {
    return { key: "rejected", label: "Rejected" };
  }
  if (job?.status === "draft") {
    if (job.moderationStatus === "pending") {
      return { key: "pending_review", label: "Pending Review" };
    }
    if (job.moderationStatus === "needs_changes") {
      return { key: "needs_changes", label: "Changes Requested" };
    }
    if (job.moderationStatus === "rejected") {
      return { key: "rejected", label: "Rejected" };
    }
  }

  return {
    key: job?.status || "draft",
    label: statusLabels[job?.status] || job?.status || "Draft",
  };
};

const jobTypeLabels = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
  freelance: "Freelance",
};

const emptyStats = {};

const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const formatNumber = (value) => Number(value || 0).toLocaleString("en-IN");

const getJobTypeLabel = (value) => jobTypeLabels[value] || value || "Job";

const getPlanName = (plan) => {
  if (!plan) return "Free";
  if (typeof plan === "string") return plan;
  return plan.name || "Free";
};

const getPlanCreditsText = (plan) => {
  if (!plan || typeof plan !== "object") return "";
  const credits = Number(plan.availableJobCredits ?? 0);
  return ` · ${credits} job credit${credits === 1 ? "" : "s"} left`;
};

export default function RecruiterDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [error, setError] = useState("");
  const [jobError, setJobError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [closingJobId, setClosingJobId] = useState("");
  const [featureJobId, setFeatureJobId] = useState("");

  const fetchDashboard = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/recruiter/dashboard");
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to load recruiter dashboard.");
      setDashboard(result.data || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load recruiter dashboard.");
      setDashboard(null);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  const fetchJobs = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) setJobsLoading(true);
    setJobError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (status !== "all") query.set("status", status);

      const response = await apiFetch(`/recruiter/jobs?${query.toString()}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to load job posts.");
      setJobs(result.data?.jobs || []);
    } catch (requestError) {
      setJobError(requestError.message || "Unable to load job posts.");
      setJobs([]);
    } finally {
      if (showLoading) setJobsLoading(false);
    }
  }, [keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchDashboard();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchDashboard]);

  useEffect(() => {
    const timer = window.setTimeout(fetchJobs, 250);
    return () => window.clearTimeout(timer);
  }, [fetchJobs]);

  const stats = dashboard?.stats || emptyStats;
  const recruiter = dashboard?.recruiter || {};
  const isVerified = recruiter.verificationStatus === "verified";
  const jobCredits = Number(recruiter.plan?.availableJobCredits ?? 0);
  const createJobHref = !isVerified
    ? "/recruiter/verification"
    : jobCredits <= 0
      ? "/recruiter/billing"
      : "/recruiter/jobs/new";
  const createJobLabel = !isVerified
    ? "Complete Verification"
    : jobCredits <= 0
      ? "Buy Plan"
      : "Create Job Post";
  const recentApplications = dashboard?.recentApplications || [];

  const statCards = useMemo(
    () => [
      {
        label: "Total Job Posts",
        value: stats.totalJobPosts,
        icon: BriefcaseBusiness,
      },
      { label: "Active Jobs", value: stats.activeJobs, icon: CheckCircle2 },
      { label: "Draft Jobs", value: stats.draftJobs, icon: FileText },
      { label: "Closed Jobs", value: stats.closedJobs, icon: Clock3 },
      { label: "Applications", value: stats.totalApplications, icon: UsersRound },
    ],
    [stats]
  );

  const closeJob = async (jobId) => {
    if (!jobId || closingJobId) return;
    setClosingJobId(jobId);
    setActionMessage("");
    try {
      const response = await apiFetch(`/recruiter/jobs/${jobId}/close`, {
        method: "PATCH",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to close job.");
      setActionMessage(result.message || "Job closed successfully.");
      await Promise.all([
        fetchDashboard({ showLoading: false }),
        fetchJobs({ showLoading: false }),
      ]);
    } catch (requestError) {
      setActionMessage(requestError.message || "Unable to close job.");
    } finally {
      setClosingJobId("");
    }
  };

  const toggleFeaturedJob = async (job) => {
    if (!job?._id || featureJobId) return;
    setFeatureJobId(job._id);
    setActionMessage("");

    try {
      const response = await apiFetch(`/recruiter/jobs/${job._id}/featured`, {
        method: "PATCH",
        body: JSON.stringify({ featured: !job.isFeatured }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Unable to update featured placement.");
      }

      setActionMessage(result.message || "Featured placement updated.");
      await Promise.all([
        fetchDashboard({ showLoading: false }),
        fetchJobs({ showLoading: false }),
      ]);
    } catch (requestError) {
      setActionMessage(requestError.message || "Unable to update featured placement.");
    } finally {
      setFeatureJobId("");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#F97316]">
              Recruiter Dashboard
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-gray-900">
              Welcome{recruiter.companyName ? `, ${recruiter.companyName}` : ""}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your job posts, applications, and hiring pipeline from real KitchenJobs data.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/recruiter/verification"
              className="rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
            >
              Verification: {recruiter.verificationStatus || "pending"}
            </Link>
            <Link
              href="/recruiter/settings"
              className="rounded-xl bg-[#F97316] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
            >
              Complete Company Profile
            </Link>
            {Number(recruiter.plan?.interviewCredits || 0) > 0 ? (
              <Link
                href="/recruiter/interviews"
                className="rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
              >
                Interviews
              </Link>
            ) : null}
            <Link
              href="/recruiter/ats"
              className="rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
            >
              ATS Pipeline
            </Link>
            <Link
              href="/recruiter/analytics"
              className="rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
            >
              Analytics & Reports
            </Link>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
                <Icon size={19} />
              </div>
              <p className="mt-4 text-sm text-gray-500">{item.label}</p>
              <p className="mt-2 text-2xl font-semibold text-gray-900">
                {loading ? "..." : formatNumber(item.value)}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Hiring Plan
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Profile completion: {recruiter.profileCompletion || 0}% · Plan:{" "}
                {getPlanName(recruiter.plan)}
                {getPlanCreditsText(recruiter.plan)}
              </p>
            </div>
            <Link
              href="/recruiter/billing"
              className="rounded-xl border border-orange-200 px-4 py-2 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
            >
              View Subscription
            </Link>
          </div>
          <div className="mt-5 h-3 overflow-hidden rounded-full bg-orange-50">
            <div
              className="h-full rounded-full bg-[#F97316]"
              style={{ width: `${Math.min(recruiter.profileCompletion || 0, 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">
              Recent Applications
            </h2>
            <span className="text-xs font-semibold text-[#F97316]">
              {formatNumber(recentApplications.length)} latest
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {recentApplications.length === 0 && (
              <p className="text-sm text-gray-500">No applications received yet.</p>
            )}
            {recentApplications.slice(0, 3).map((application) => (
              <div key={application.id} className="rounded-xl bg-[#FFFCFA] p-3">
                <p className="text-sm font-semibold text-gray-900">
                  {application.candidateName || "Candidate"}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Applied for {application.jobTitle || "job"} · {formatDate(application.appliedAt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-orange-100 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-orange-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Job Posts</h2>
            <p className="mt-1 text-sm text-gray-500">
              Click any post to manage applications and hiring stages.
            </p>
          </div>

            <Link
              href={createJobHref}
              className="rounded-xl bg-[#F97316] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
            >
              {createJobLabel}
            </Link>
        </div>

        <div className="flex flex-col gap-3 border-b border-orange-100 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex h-11 w-full items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 lg:w-[420px]">
            <Search size={17} className="text-gray-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              type="text"
              placeholder="Search job posts"
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-11 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 text-sm outline-none"
          >
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {actionMessage && (
          <div className="mx-6 mt-4 rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm font-medium text-[#F97316]">
            {actionMessage}
          </div>
        )}

        {jobError && (
          <div className="mx-6 mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            {jobError}
          </div>
        )}

        <div className="space-y-4 p-4 lg:hidden">
          {jobsLoading && (
            <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5 text-center text-sm text-gray-500">
              Loading job posts...
            </div>
          )}

          {!jobsLoading && jobs.length === 0 && (
            <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5 text-center text-sm text-gray-500">
              No job posts found.
            </div>
          )}

          {!jobsLoading &&
            jobs.map((job) => (
              <article
                key={job._id}
                className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/recruiter/dashboard/${job._id}`}
                      className="line-clamp-2 font-semibold text-gray-900 hover:text-[#F97316]"
                    >
                      {job.title}
                    </Link>
                    {job.isFeatured && (
                      <span className="mt-2 inline-flex rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#F97316]">
                        Featured
                      </span>
                    )}
                    <p className="mt-1 text-xs text-gray-500">
                      {getJobTypeLabel(job.jobType)} · {job.location?.city || "Location not added"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                      statusStyles[getJobDisplayStatus(job).key] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {getJobDisplayStatus(job).label}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-[#FFFCFA] p-3">
                    <p className="text-xs text-gray-400">Views</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {formatNumber(job.views)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFFCFA] p-3">
                    <p className="text-xs text-gray-400">Applications</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {formatNumber(job.applicationsCount)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFFCFA] p-3">
                    <p className="text-xs text-gray-400">Posted</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {formatDate(job.publishedAt || job.createdAt)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFFCFA] p-3">
                    <p className="text-xs text-gray-400">Closing</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {formatDate(job.expiresAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <Link
                    href={`/recruiter/dashboard/${job._id}`}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-[#F97316] px-4 text-sm font-semibold text-white hover:bg-orange-600"
                  >
                    View applications
                  </Link>
                  {!(["closed", "expired"].includes(job.status) && job.moderationStatus === "approved") ? (
                    <Link
                      href={`/recruiter/jobs/${job._id}/edit`}
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 px-4 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
                    >
                      Edit job
                    </Link>
                  ) : null}
                  {job.status === "active" && (
                    <button
                      type="button"
                      onClick={() => toggleFeaturedJob(job)}
                      disabled={featureJobId === job._id}
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 px-4 text-sm font-semibold text-[#F97316] hover:bg-orange-50 disabled:opacity-60"
                    >
                      {featureJobId === job._id
                        ? "Updating..."
                        : job.isFeatured
                          ? "Remove featured"
                          : "Feature job"}
                    </button>
                  )}
                  {job.status !== "closed" && (
                    <button
                      type="button"
                      onClick={() => closeJob(job._id)}
                      disabled={closingJobId === job._id}
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60"
                    >
                      {closingJobId === job._id ? "Closing..." : "Close"}
                    </button>
                  )}
                </div>
              </article>
            ))}
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-[#FFFCFA] text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-6 py-4">Job Title</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Views</th>
                <th className="px-6 py-4">Applications</th>
                <th className="px-6 py-4">Posted Date</th>
                <th className="px-6 py-4">Closing Date</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-orange-50">
              {jobsLoading && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    Loading job posts...
                  </td>
                </tr>
              )}

              {!jobsLoading && jobs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    No job posts found.
                  </td>
                </tr>
              )}

              {!jobsLoading &&
                jobs.map((job) => (
                  <tr key={job._id} className="hover:bg-orange-50/30">
                    <td className="px-6 py-5">
                      <Link
                        href={`/recruiter/dashboard/${job._id}`}
                        className="font-semibold text-gray-900 hover:text-[#F97316]"
                      >
                        {job.title}
                      </Link>
                      {job.isFeatured && (
                        <span className="mt-2 inline-flex rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#F97316]">
                          Featured
                        </span>
                      )}
                      <p className="mt-1 text-xs text-gray-500">
                        {getJobTypeLabel(job.jobType)} · {job.location?.city || "Location not added"}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`rounded-full px-4 py-1 text-xs font-semibold ${
                          statusStyles[getJobDisplayStatus(job).key] || "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {getJobDisplayStatus(job).label}
                      </span>
                    </td>

                    <td className="px-6 py-5 text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <Eye size={15} />
                        {formatNumber(job.views)}
                      </span>
                    </td>

                    <td className="px-6 py-5 font-semibold text-gray-900">
                      {formatNumber(job.applicationsCount)}
                    </td>

                    <td className="px-6 py-5 text-gray-600">
                      {formatDate(job.publishedAt || job.createdAt)}
                    </td>

                    <td className="px-6 py-5 text-gray-600">
                      {formatDate(job.expiresAt)}
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/recruiter/dashboard/${job._id}`}
                          className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                        >
                          View applications
                        </Link>
                        {!(["closed", "expired"].includes(job.status) && job.moderationStatus === "approved") ? (
                          <Link
                            href={`/recruiter/jobs/${job._id}/edit`}
                            className="rounded-xl border border-orange-200 px-4 py-2 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
                          >
                            Edit
                          </Link>
                        ) : null}
                        {job.status === "active" && (
                          <button
                            type="button"
                            onClick={() => toggleFeaturedJob(job)}
                            disabled={featureJobId === job._id}
                            className="rounded-xl border border-orange-200 px-4 py-2 text-sm font-semibold text-[#F97316] hover:bg-orange-50 disabled:opacity-60"
                          >
                            {featureJobId === job._id
                              ? "Updating..."
                              : job.isFeatured
                                ? "Unfeature"
                                : "Feature"}
                          </button>
                        )}
                        {job.status !== "closed" && (
                          <button
                            type="button"
                            onClick={() => closeJob(job._id)}
                            disabled={closingJobId === job._id}
                            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60"
                          >
                            {closingJobId === job._id ? "Closing..." : "Close"}
                          </button>
                        )}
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
