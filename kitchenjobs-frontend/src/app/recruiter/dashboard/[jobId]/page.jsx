"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Crown, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import RecruiterJobTalentPool from "@/components/recruiters/RecruiterJobTalentPool";
import ApplicantResumeSummary from "@/components/recruiters/ApplicantResumeSummary";

const statusOptions = [
  ["all", "All"],
  ["applied", "New"],
  ["viewed", "Viewed"],
  ["shortlisted", "Shortlisted"],
  ["interview_scheduled", "Interview"],
  ["hired", "Hired"],
  ["rejected", "Rejected"],
];

const updateStatusOptions = [
  ["viewed", "Viewed"],
  ["shortlisted", "Shortlist"],
  ["interview_scheduled", "Interview"],
  ["hired", "Hire"],
  ["rejected", "Reject"],
];

const statusStyles = {
  applied: "bg-blue-50 text-blue-700",
  viewed: "bg-sky-50 text-sky-700",
  under_review: "bg-yellow-50 text-yellow-700",
  shortlisted: "bg-emerald-50 text-emerald-700",
  interview_scheduled: "bg-purple-50 text-purple-700",
  offer: "bg-green-50 text-green-700",
  hired: "bg-green-100 text-green-800",
  rejected: "bg-red-50 text-red-700",
};

const TALENT_POOL_UNAVAILABLE_MESSAGE =
  "Talent Pool is temporarily closed due to a technical issue. Sorry for the inconvenience.";

const getJobStatusLabel = (job) => {
  if (job?.moderationStatus === "rejected") {
    return "Rejected";
  }
  if (job?.status === "draft" && job?.moderationStatus === "pending") {
    return "Pending Review";
  }
  if (job?.status === "draft" && job?.moderationStatus === "needs_changes") {
    return "Changes Requested";
  }
  if (job?.status === "draft" && job?.moderationStatus === "rejected") {
    return "Rejected";
  }
  return String(job?.status || "-").replaceAll("_", " ");
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const formatExperience = (months) => {
  const value = Number(months || 0);
  if (!value) return "Fresher";
  if (value < 12) return `${value} months`;
  const years = Math.floor(value / 12);
  const remainingMonths = value % 12;
  return remainingMonths ? `${years} yr ${remainingMonths} mo` : `${years} yr`;
};

export default function JobInnerDashboardPage({ forcedView = "applications" }) {
  const params = useParams();
  const router = useRouter();
  const jobId = params?.jobId;
  const [job, setJob] = useState(null);
  const [applicationCounts, setApplicationCounts] = useState({});
  const [applications, setApplications] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [message, setMessage] = useState("");
  const [rankingLoading, setRankingLoading] = useState(false);
  const [aiRankings, setAiRankings] = useState({});
  const [filters, setFilters] = useState({
    topOnly: false,
    experience: "all",
    education: "all",
    gender: "all",
  });
  const workspaceView = forcedView === "database" ? "database" : "applications";

  const selectWorkspaceView = (nextView) => {
    if (nextView === "database") {
      setMessage(TALENT_POOL_UNAVAILABLE_MESSAGE);
      return;
    }
    router.replace(`/recruiter/dashboard/${jobId}${nextView === "database" ? "/talent" : ""}`);
  };

  const fetchApplications = useCallback(async ({ showLoading = true } = {}) => {
    if (!jobId) return;
    if (showLoading) setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (status !== "all") query.set("status", status);

      const response = await apiFetch(
        `/recruiter/jobs/${jobId}/applications?${query.toString()}`
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to load applications.");
      setJob(result.data?.job || null);
      setApplicationCounts(result.data?.applicationCounts || {});
      setApplications(result.data?.applications || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load applications.");
      setApplications([]);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [jobId, keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(fetchApplications, 250);
    return () => window.clearTimeout(timer);
  }, [fetchApplications]);

  const stageCards = useMemo(
    () => [
      ["applied", "New", applicationCounts.applied || 0],
      ["shortlisted", "Shortlisted", applicationCounts.shortlisted || 0],
      ["interview_scheduled", "Interview", applicationCounts.interviews || 0],
      ["hired", "Hired", applicationCounts.hired || 0],
      ["rejected", "Rejected", applicationCounts.rejected || 0],
    ],
    [applicationCounts]
  );

  const filteredApplications = useMemo(() => {
    return applications.filter((application) => {
      const candidate = application.candidate || {};
      const months = Number(candidate.totalExperienceMonths || 0);
      const education = candidate.education || [];
      const gender = String(candidate.gender || "").toLowerCase();

      if (filters.topOnly && !aiRankings[application.id]) return false;
      if (filters.experience === "fresher" && months > 0) return false;
      if (filters.experience === "experienced" && months <= 0) return false;
      if (filters.experience === "one_plus" && months < 12) return false;
      if (filters.experience === "three_plus" && months < 36) return false;
      if (filters.education !== "all") {
        const hasLevel = education.some((item) =>
          String(item.level || item.course || "").toLowerCase().includes(filters.education)
        );
        if (!hasLevel) return false;
      }
      if (filters.gender !== "all" && gender !== filters.gender) return false;
      return true;
    });
  }, [aiRankings, applications, filters]);

  const updateApplicationStatus = async (applicationId, nextStatus) => {
    if (!applicationId || !nextStatus) return;
    setUpdatingId(applicationId);
    setMessage("");
    try {
      const response = await apiFetch(`/recruiter/applications/${applicationId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to update application.");
      setMessage(result.message || "Application status updated.");
      await fetchApplications({ showLoading: false });
    } catch (requestError) {
      setMessage(requestError.message || "Unable to update application.");
    } finally {
      setUpdatingId("");
    }
  };

  const generateAiRanking = async () => {
    if (!jobId || rankingLoading) return;
    setRankingLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await apiFetch(`/recruiter/jobs/${jobId}/ai-ranking`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Unable to generate the rules-based ranking.");
      }

      const rankingMap = (result.data?.rankedApplications || []).reduce(
        (acc, item, index) => {
          acc[item.application?.id] = {
            rank: index + 1,
            matchScore: item.insight?.matchScore || 0,
            reasons: item.insight?.rankingReasons || [],
          };
          return acc;
        },
        {}
      );

      setAiRankings(rankingMap);
      setMessage(result.message || "Rules-based candidate ranking generated.");
    } catch (requestError) {
      setError(requestError.message || "Unable to generate the rules-based ranking.");
    } finally {
      setRankingLoading(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/recruiter/dashboard"
                className="text-sm font-semibold text-[#F97316]"
              >
                Back to job posts
              </Link>
              {jobId ? (
                <Link
                  href={`/recruiter/jobs/${jobId}/edit`}
                  className="rounded-xl border border-orange-200 px-3 py-1.5 text-xs font-bold text-[#F97316] hover:bg-orange-50"
                >
                  Edit job
                </Link>
              ) : null}
            </div>

            <h1 className="mt-3 text-2xl font-semibold text-gray-900">
              {job?.title || "Hiring Desk"}
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              {workspaceView === "database"
                ? "Discover and invite candidates without leaving this hiring workspace."
                : "Track applications, interviews, and hiring progress for this job."}
            </p>
          </div>

          {workspaceView === "applications" ? (
            <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex h-11 w-full items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 sm:w-[300px]">
              <Search size={17} className="text-gray-400" />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                type="text"
                placeholder="Search candidates"
                className="w-full bg-transparent text-sm outline-none"
              />
            </label>
            </div>
          ) : null}
        </div>
      </div>

      {workspaceView === "applications" ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stageCards.map(([value, label, count]) => (
          <button
            type="button"
            key={value}
            onClick={() => {
              selectWorkspaceView("applications");
              setStatus(value);
            }}
            className={`rounded-2xl border p-4 text-left transition ${
              status === value
                ? "border-orange-200 bg-orange-50"
                : "border-orange-100 bg-white hover:bg-orange-50/50"
            }`}
          >
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900">
              {count}
            </p>
          </button>
        ))}
        </div>
      ) : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[260px_minmax(0,1fr)_320px]">
        <aside className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">Hiring Inbox</h2>
          <nav className="mt-4 space-y-2">
            <button
              type="button"
              onClick={() => selectWorkspaceView("database")}
              aria-disabled="true"
              title={TALENT_POOL_UNAVAILABLE_MESSAGE}
              className="flex w-full cursor-not-allowed items-center justify-between rounded-xl bg-slate-100 px-3 py-3 text-left text-sm font-semibold text-slate-400"
            >
              <span className="inline-flex items-center gap-2">
                <Crown size={16} />
                Talent Pool
              </span>
              <span className="rounded-full bg-white px-2 py-1 text-[10px] font-black uppercase tracking-wide text-orange-600">
                Closed
              </span>
            </button>

            <div className="my-3 border-t border-orange-100" />

            {statusOptions.map(([value, label]) => (
              <button
                type="button"
                key={value}
                onClick={() => {
                  selectWorkspaceView("applications");
                  setStatus(value);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                  workspaceView === "applications" && status === value
                    ? "bg-orange-50 text-[#F97316]"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span>{label}</span>
                {value !== "all" && (
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs text-gray-500">
                    {value === "interview_scheduled"
                      ? applicationCounts.interviews || 0
                      : applicationCounts[value] || 0}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {workspaceView === "database" ? (
          <div className="min-w-0 xl:col-span-2">
            {job?.title ? (
              <RecruiterJobTalentPool
                embedded
                jobId={jobId}
                jobTitle={job.title}
              />
            ) : (
              <div className="rounded-2xl border border-orange-100 bg-white p-8 text-center text-sm font-semibold text-gray-500 shadow-sm">
                Loading job-based candidate recommendations...
              </div>
            )}
          </div>
        ) : (
          <>
        <main className="space-y-4">
          <div className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Candidate Pipeline
                </h2>
                <p className="text-sm text-gray-500">
                  {loading
                    ? "Loading candidates..."
                    : `${filteredApplications.length} candidate${filteredApplications.length === 1 ? "" : "s"} shown`}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={generateAiRanking}
                  disabled={rankingLoading}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  <Sparkles size={15} />
                  {rankingLoading ? "Ranking..." : "Rules-based rank"}
                </button>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="h-10 rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 text-sm outline-none"
                >
                  {statusOptions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {message && (
            <div className="rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm font-medium text-[#F97316]">
              {message}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {!loading && !error && filteredApplications.length === 0 && (
            <div className="rounded-2xl border border-orange-100 bg-white p-8 text-center text-sm text-gray-500">
              No applications found for this filter.
            </div>
          )}

          <div className="space-y-5">
            {filteredApplications.map((application) => (
              <ApplicantResumeSummary
                key={application.id}
                application={application}
                statusClass={statusStyles[application.status] || "bg-gray-50 text-gray-600"}
                formattedExperience={formatExperience(application.candidate?.totalExperienceMonths)}
                formattedAppliedAt={formatDate(application.appliedAt)}
                updating={updatingId === application.id}
                ranking={aiRankings[application.id]}
                statusOptions={updateStatusOptions.filter(
                  ([value]) => value !== "interview_scheduled" && application.allowedNextStatuses?.includes(value)
                )}
                onStatusChange={(nextStatus) => updateApplicationStatus(application.id, nextStatus)}
              />
            ))}
          </div>
        </main>

        <aside className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-5">
              <SlidersHorizontal className="h-5 w-5 text-slate-600" />
              <h2 className="text-lg font-black text-slate-800">Filters</h2>
            </div>

            <details open className="group border-b border-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-black text-slate-700">
                Most Popular
                <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
              <div className="space-y-3 px-5 pb-5">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-600">Search applicant</span>
                  <input
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder="e.g. Rahul"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-orange-400"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={filters.topOnly}
                    onChange={(event) => setFilters((current) => ({ ...current, topOnly: event.target.checked }))}
                    className="h-4 w-4 accent-[#F97316]"
                  />
                  Top candidates only
                </label>
              </div>
            </details>

            <details className="group border-b border-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-black text-slate-700">
                Experience
                <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5">
                <select
                  value={filters.experience}
                  onChange={(event) => setFilters((current) => ({ ...current, experience: event.target.value }))}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="all">Any experience</option>
                  <option value="fresher">Fresher</option>
                  <option value="experienced">Experienced</option>
                  <option value="one_plus">1+ years</option>
                  <option value="three_plus">3+ years</option>
                </select>
              </div>
            </details>

            <details className="group border-b border-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-black text-slate-700">
                Education
                <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5">
                <select
                  value={filters.education}
                  onChange={(event) => setFilters((current) => ({ ...current, education: event.target.value }))}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="all">Any education</option>
                  <option value="school">School</option>
                  <option value="diploma">Diploma</option>
                  <option value="graduate">Graduate</option>
                  <option value="degree">Degree</option>
                </select>
              </div>
            </details>

            <details className="group border-b border-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-black text-slate-700">
                Application Progress
                <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5">
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-orange-400"
                >
                  {statusOptions.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </details>

            <details className="group border-b border-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-black text-slate-700">
                Gender
                <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5">
                <select
                  value={filters.gender}
                  onChange={(event) => setFilters((current) => ({ ...current, gender: event.target.value }))}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="all">Any gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </details>

            <div className="flex gap-2 px-5 py-4">
                <button
                  type="button"
                  onClick={() => {
                    setKeyword("");
                    setStatus("all");
                    setFilters({ topOnly: false, experience: "all", education: "all", gender: "all" });
                  }}
                  className="h-10 flex-1 rounded-xl border border-orange-200 px-4 text-sm font-black text-orange-600 hover:bg-orange-50"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => fetchApplications({ showLoading: true })}
                  className="h-10 flex-1 rounded-xl bg-[#F97316] px-4 text-sm font-black text-white hover:bg-orange-600"
                >
                  Show results
                </button>
            </div>
          </div>
        </aside>
          </>
        )}
      </div>
    </div>
  );
}
