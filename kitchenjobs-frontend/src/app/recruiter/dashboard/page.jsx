"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, BadgeCheck, CircleUserRound, EllipsisVertical, Eye, Search, TicketCheck } from "lucide-react";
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

function JobActionsMenu({ job, featureJobId, onToggleFeatured }) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0 });
  const buttonRef = useRef(null);
  const dropdownRef = useRef(null);
  const oneTimeEditUsed = Boolean(job.recruiterDescriptionEditedAt);
  const isFinalizedListing =
    ["closed", "expired"].includes(job.status) && job.moderationStatus === "approved";
  const canEdit = !oneTimeEditUsed && !isFinalizedListing;
  const opportunityName = job.jobType === "internship" ? "internship" : "job";
  const publicJobHref = job.slug
    ? `/${job.jobType === "internship" ? "internships" : "jobs"}/${job.slug}`
    : "";

  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutsideClick = (event) => {
      if (
        !buttonRef.current?.contains(event.target) &&
        !dropdownRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const closeOnViewportChange = () => setOpen(false);

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnViewportChange);
    window.addEventListener("scroll", closeOnViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnViewportChange);
      window.removeEventListener("scroll", closeOnViewportChange, true);
    };
  }, [open]);

  const toggleMenu = () => {
    if (open) {
      setOpen(false);
      return;
    }

    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = 224;
    const estimatedMenuHeight = 150;
    const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
    const top =
      window.innerHeight - rect.bottom >= estimatedMenuHeight
        ? rect.bottom + 8
        : Math.max(12, rect.top - estimatedMenuHeight - 8);

    setMenuPosition({ left, top });
    setOpen(true);
  };

  return (
    <div className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        className="grid h-10 w-10 place-items-center rounded-xl border border-orange-100 text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
        aria-label={`Actions for ${job.title}`}
        aria-expanded={open}
      >
        <EllipsisVertical size={20} />
      </button>

      {open ? createPortal(
        <div
          ref={dropdownRef}
          style={{ left: menuPosition.left, top: menuPosition.top }}
          className="fixed z-[9999] w-56 overflow-hidden rounded-xl border border-orange-100 bg-white p-1.5 text-left shadow-xl"
        >
          {publicJobHref ? (
            <Link
              href={publicJobHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#F97316]"
            >
              View {opportunityName}
            </Link>
          ) : null}
          {canEdit ? (
            <Link
              href={`/recruiter/jobs/${job._id}/edit`}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#F97316]"
            >
              Edit {opportunityName}
            </Link>
          ) : null}
          {job.status === "active" ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onToggleFeatured(job);
              }}
              disabled={featureJobId === job._id}
              className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#F97316] disabled:opacity-60"
            >
              {featureJobId === job._id
                ? "Updating..."
                : job.isFeatured
                  ? "Remove featured"
                  : `Feature ${opportunityName}`}
            </button>
          ) : null}
        </div>,
        document.body
      ) : null}
    </div>
  );
}

export default function RecruiterDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [listingTab, setListingTab] = useState("jobs");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [error, setError] = useState("");
  const [jobError, setJobError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [featureJobId, setFeatureJobId] = useState("");

  const fetchDashboard = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/recruiter/dashboard");
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to load recruiter dashboard.");
      setDashboard(result.data ? { ...result.data, clientLoadedAt: Date.now() } : null);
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

  const recruiter = dashboard?.recruiter || {};
  const isVerified = recruiter.verificationStatus === "verified";
  const jobCredits = Number(recruiter.plan?.availableJobCredits ?? 0);
  const createJobHref = !isVerified
    ? "/recruiter/onboarding"
    : jobCredits <= 0
      ? "/recruiter/billing"
      : listingTab === "internships"
        ? "/recruiter/jobs/new?type=internship"
        : "/recruiter/jobs/new";
  const createJobLabel = !isVerified
    ? "Verification processing"
    : jobCredits <= 0
      ? "Buy Plan"
      : listingTab === "internships"
        ? "Create Internship"
        : "Create Job Post";
  const profileCompletion = Math.min(Number(recruiter.profileCompletion || 0), 100);
  const planExpiryTime = recruiter.plan?.expiresAt
    ? new Date(recruiter.plan.expiresAt).getTime()
    : Number.NaN;
  const dashboardLoadedAt = Number(dashboard?.clientLoadedAt || 0);
  const planExpired = Boolean(recruiter.plan?.expiredPlanName) || (
    Number.isFinite(planExpiryTime) && dashboardLoadedAt > 0 && planExpiryTime <= dashboardLoadedAt
  );
  const planExpiringSoon = !planExpired && Number.isFinite(planExpiryTime) && dashboardLoadedAt > 0 &&
    planExpiryTime > dashboardLoadedAt && planExpiryTime - dashboardLoadedAt <= 7 * 24 * 60 * 60 * 1000;
  const planDaysRemaining = planExpiringSoon
    ? Math.max(1, Math.ceil((planExpiryTime - dashboardLoadedAt) / (24 * 60 * 60 * 1000)))
    : 0;
  const hasDashboardData = Boolean(dashboard?.recruiter);
  const showProfileAlert = !loading && hasDashboardData && profileCompletion < 70;
  const showCreditAlert = !loading && hasDashboardData && jobCredits <= 2;
  const showPlanAlert = !loading && hasDashboardData && (planExpired || planExpiringSoon);
  const visibleJobs = jobs.filter((job) =>
    listingTab === "internships" ? job.jobType === "internship" : job.jobType !== "internship"
  );
  const responsiveness = dashboard?.responsiveness || {};
  const attentionApplications = responsiveness.attentionApplications || [];
  const expiringJobs = responsiveness.expiringJobs || [];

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
    <div className="min-w-0 space-y-4 overflow-x-hidden sm:space-y-6">
      <div className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#F97316]">
              Recruiter Dashboard
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-gray-900">
              Welcome{recruiter.companyName ? `, ${recruiter.companyName}` : ""}
            </h1>
            <p className="mt-1 hidden text-sm text-gray-500 sm:block">
              Manage your job posts, applications, and hiring pipeline from real KitchenJobs data.
            </p>
          </div>

          <div>
            <Link
              href={isVerified ? "/recruiter/dashboard" : "/recruiter/onboarding"}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${isVerified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
            >
              <BadgeCheck size={16} />
              {isVerified ? "Company verified" : "Onboarding pending"}
            </Link>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}
      </div>

      {showProfileAlert || showCreditAlert || showPlanAlert ? (
        <div className="grid min-w-0 gap-3 lg:grid-cols-3" aria-label="Account actions needed">
          {showProfileAlert ? (
            <Link href="/recruiter/settings" className="flex min-h-16 items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 transition hover:border-amber-300">
              <CircleUserRound size={19} className="shrink-0 text-amber-700" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-gray-900">Complete company profile</span>
                <span className="block text-xs text-gray-600">Only {profileCompletion}% complete · Add required details</span>
              </span>
            </Link>
          ) : null}

          {showCreditAlert ? (
            <Link href="/recruiter/billing" className="flex min-h-16 items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 transition hover:border-amber-300">
              <TicketCheck size={19} className="shrink-0 text-amber-700" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-gray-900">{jobCredits === 0 ? "No job credits left" : "Job credits running low"}</span>
                <span className="block text-xs text-gray-600">{jobCredits} remaining · Buy or manage credits</span>
              </span>
            </Link>
          ) : null}

          {showPlanAlert ? (
            <Link href="/recruiter/billing" className="flex min-h-16 items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 transition hover:border-amber-300">
              <AlertTriangle size={19} className="shrink-0 text-amber-700" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-gray-900">{planExpired ? "Plan expired" : "Plan expires soon"}</span>
                <span className="block text-xs text-gray-600">{planExpired ? "Review plans to continue hiring" : `${planDaysRemaining} day${planDaysRemaining === 1 ? "" : "s"} remaining · Review plan`}</span>
              </span>
            </Link>
          ) : null}
        </div>
      ) : null}

      {!loading && hasDashboardData ? (
        <section className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="response-attention-title">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-orange-600">Hiring responsiveness</p>
              <h2 id="response-attention-title" className="mt-1 text-lg font-black text-gray-950">Applications needing attention</h2>
              <p className="mt-1 text-sm text-gray-500">Review older applications first. No automatic rejection or candidate promise is made.</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-full bg-orange-50 px-3 py-1.5 text-orange-700">{responsiveness.awaitingResponse || 0} waiting</span>
              <span className="rounded-full bg-red-50 px-3 py-1.5 text-red-700">{responsiveness.overdue48Hours || 0} over 48h</span>
              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-blue-700">{responsiveness.responseRate || 0}% response rate</span>
            </div>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <div>
              <h3 className="text-sm font-black text-gray-900">Oldest unanswered applications</h3>
              <div className="mt-3 space-y-2">
                {attentionApplications.length ? attentionApplications.slice(0, 5).map((application) => (
                  <Link key={application.id} href={`/recruiter/applications/${application.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3 transition hover:border-orange-200 hover:bg-orange-50/40">
                    <span className="min-w-0"><strong className="block truncate text-sm text-gray-900">{application.candidateName}</strong><span className="block truncate text-xs text-gray-500">{application.jobTitle}</span></span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${application.urgency === "urgent" ? "bg-red-100 text-red-700" : application.urgency === "overdue" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-700"}`}>{application.waitingHours}h waiting</span>
                  </Link>
                )) : <p className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">No applications are waiting for a first response.</p>}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900">Jobs expiring within 7 days</h3>
              <div className="mt-3 space-y-2">
                {expiringJobs.length ? expiringJobs.slice(0, 5).map((job) => (
                  <Link key={job.id} href={`/recruiter/dashboard/${job.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3 transition hover:border-orange-200 hover:bg-orange-50/40"><span className="min-w-0"><strong className="block truncate text-sm text-gray-900">{job.title}</strong><span className="block text-xs text-gray-500">{job.applicationsCount} application{job.applicationsCount === 1 ? "" : "s"}</span></span><span className="shrink-0 text-xs font-bold text-amber-700">Closes {formatDate(job.expiresAt)}</span></Link>
                )) : <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">No active jobs expire in the next 7 days.</p>}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="rounded-2xl border border-orange-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-orange-100 px-4 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Jobs & Internships</h2>
            <p className="mt-1 hidden text-sm text-gray-500 sm:block">
              Switch between listings and manage applications and hiring stages.
            </p>
          </div>

            <Link
              href={createJobHref}
              className="rounded-xl bg-[#F97316] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
            >
              {createJobLabel}
            </Link>
        </div>

        <div className="flex gap-7 border-b border-orange-100 px-4 sm:px-6" role="tablist" aria-label="Opportunity type">
          {[
            { value: "jobs", label: "Jobs" },
            { value: "internships", label: "Internships" },
          ].map((tab) => {
            const active = listingTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setListingTab(tab.value)}
                className={`relative py-3 text-sm font-semibold transition ${
                  active ? "text-[#F97316]" : "text-gray-500 hover:text-gray-900"
                }`}
              >
                {tab.label}
                {active ? (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#F97316]" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-2 border-b border-orange-100 px-4 py-3 sm:px-6 lg:flex lg:items-center lg:justify-between">
          <label className="flex h-11 w-full items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 transition lg:w-[420px]">
            <Search size={17} className="text-gray-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              type="text"
              placeholder={`Search ${listingTab === "internships" ? "internships" : "job posts"}`}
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

          {!jobsLoading && visibleJobs.length === 0 && (
            <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5 text-center text-sm text-gray-500">
              No {listingTab === "internships" ? "internships" : "job posts"} found.
            </div>
          )}

          {!jobsLoading &&
            visibleJobs.map((job) => (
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

                <div className="mt-4 flex items-center gap-2">
                  <Link
                    href={`/recruiter/dashboard/${job._id}`}
                    className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#F97316] px-4 text-sm font-semibold text-white hover:bg-orange-600"
                  >
                    View applications
                  </Link>
                  <JobActionsMenu
                    job={job}
                    featureJobId={featureJobId}
                    onToggleFeatured={toggleFeaturedJob}
                  />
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

              {!jobsLoading && visibleJobs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    No {listingTab === "internships" ? "internships" : "job posts"} found.
                  </td>
                </tr>
              )}

              {!jobsLoading &&
                visibleJobs.map((job) => (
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
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/recruiter/dashboard/${job._id}`}
                          className="whitespace-nowrap rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                        >
                          View applications
                        </Link>
                        <JobActionsMenu
                          job={job}
                          featureJobId={featureJobId}
                          onToggleFeatured={toggleFeaturedJob}
                        />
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
