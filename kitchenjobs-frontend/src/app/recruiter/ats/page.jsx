"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  GripVertical,
  MapPin,
  Search,
  UserRound,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { SimpleLoader } from "@/components/ui/kitchen";

const stageTone = {
  applied: "bg-blue-50 text-blue-700",
  under_review: "bg-yellow-50 text-yellow-700",
  shortlisted: "bg-emerald-50 text-emerald-700",
  interview_scheduled: "bg-purple-50 text-purple-700",
  offer: "bg-green-50 text-green-700",
  hired: "bg-green-100 text-green-800",
  rejected: "bg-red-50 text-red-700",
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

function ApplicationCard({ application, onDragStart, movingId }) {
  const candidate = application.candidate || {};
  const job = application.job || {};
  const isMoving = movingId === application.id;

  return (
    <article
      draggable
      onDragStart={(event) => onDragStart(event, application)}
      className={`rounded-2xl border border-orange-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        isMoving ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-black text-slate-950">
            {candidate.name || "Candidate"}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
            {candidate.headline || job.title || "Hospitality candidate"}
          </p>
        </div>
        <GripVertical className="h-4 w-4 shrink-0 text-slate-300" />
      </div>

      <div className="mt-3 space-y-2 text-xs font-semibold text-slate-500">
        <p className="flex min-w-0 items-center gap-2">
          <BriefcaseBusiness className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{job.title || "Job"}</span>
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{candidate.currentCity || "City not added"}</span>
        </p>
        <p className="flex items-center gap-2">
          <UserRound className="h-3.5 w-3.5 shrink-0" />
          <span>{formatExperience(candidate.totalExperienceMonths)}</span>
        </p>
        <p className="flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
          <span>Applied {formatDate(application.appliedAt)}</span>
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {(candidate.skills || []).slice(0, 4).map((skill) => (
          <span
            key={skill}
            className="rounded-full bg-[#FFFCFA] px-2.5 py-1 text-[11px] font-bold text-slate-600"
          >
            {skill}
          </span>
        ))}
      </div>

      <Link
        href={`/recruiter/applications/${application.id}`}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 px-3 py-2 text-xs font-black text-[#F97316] hover:bg-orange-50"
      >
        Open profile
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </article>
  );
}

export default function RecruiterAtsPage() {
  const [keyword, setKeyword] = useState("");
  const [jobId, setJobId] = useState("all");
  const [stages, setStages] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [draggedApplication, setDraggedApplication] = useState(null);
  const [movingId, setMovingId] = useState("");

  const fetchPipeline = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({ limit: "20" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (jobId !== "all") query.set("jobId", jobId);

      const response = await apiFetch(`/recruiter/ats/pipeline?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load ATS pipeline.");
      setStages(result.data?.stages || []);
      setJobs(result.data?.jobs || []);
      setCounts(result.data?.counts || {});
    } catch (requestError) {
      setStages([]);
      setError(requestError.message || "Unable to load ATS pipeline.");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [jobId, keyword]);

  useEffect(() => {
    const timer = window.setTimeout(fetchPipeline, 250);
    return () => window.clearTimeout(timer);
  }, [fetchPipeline]);

  const totalCount = useMemo(
    () => Number(counts.total || 0).toLocaleString("en-IN"),
    [counts.total]
  );

  const handleDragStart = (event, application) => {
    setDraggedApplication(application);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", application.id);
  };

  const moveApplication = async (application, stage) => {
    if (!application?.id || !stage?.key || application.status === stage.key) return;

    setMovingId(application.id);
    setMessage("");
    setError("");

    const previousStages = stages;
    setStages((currentStages) =>
      currentStages.map((currentStage) => {
        const withoutApplication = currentStage.applications.filter(
          (item) => item.id !== application.id
        );

        if (currentStage.key === stage.key) {
          return {
            ...currentStage,
            applications: [
              {
                ...application,
                status: stage.key,
                statusLabel: stage.label,
              },
              ...withoutApplication,
            ],
          };
        }

        return {
          ...currentStage,
          applications: withoutApplication,
        };
      })
    );

    try {
      const response = await apiFetch(`/recruiter/applications/${application.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: stage.key,
          note: `Moved to ${stage.label} from ATS board.`,
        }),
      });
      const result = await readApiJson(response, "Unable to move candidate.");
      setMessage(result.message || `Candidate moved to ${stage.label}.`);
      await fetchPipeline({ showLoading: false });
    } catch (requestError) {
      setStages(previousStages);
      setError(requestError.message || "Unable to move candidate.");
    } finally {
      setMovingId("");
      setDraggedApplication(null);
    }
  };

  const handleDrop = (event, stage) => {
    event.preventDefault();
    if (!draggedApplication) return;
    moveApplication(draggedApplication, stage);
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.22em] text-orange-500">
              Applicant Tracking System
            </p>
            <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
              ATS Pipeline
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Move candidates through screening, shortlist, interview, offer, and hire stages from one board.
            </p>
          </div>
          <Link
            href="/recruiter/dashboard"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-orange-200 px-4 text-sm font-bold text-[#F97316] hover:bg-orange-50"
          >
            Back to dashboard
          </Link>
        </div>
      </div>

      <div className="rounded-[28px] border border-orange-100 bg-white p-4 shadow-sm">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_280px_160px]">
          <label className="flex h-11 min-w-0 items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Search candidate, email, city, skill, job..."
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>

          <select
            value={jobId}
            onChange={(event) => setJobId(event.target.value)}
            className="h-11 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 text-sm font-semibold text-slate-700 outline-none"
          >
            <option value="all">All job posts</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>

          <div className="flex h-11 items-center justify-center rounded-xl bg-orange-50 px-4 text-sm font-black text-orange-700">
            {loading ? "Loading..." : `${totalCount} total`}
          </div>
        </div>
      </div>

      {message ? (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto pb-3">
        <div className="grid min-w-[1180px] grid-cols-7 gap-4">
          {loading
            ? Array.from({ length: 7 }).map((_, index) => (
                <div key={index} className="min-h-[420px] rounded-[24px] border border-orange-100 bg-white">
                  <SimpleLoader label="Loading pipeline..." className="min-h-[420px]" />
                </div>
              ))
            : stages.map((stage) => (
                <section
                  key={stage.key}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => handleDrop(event, stage)}
                  className="min-h-[520px] rounded-[24px] border border-orange-100 bg-[#FFFCFA] p-3"
                >
                  <div className="sticky top-0 z-10 rounded-2xl bg-[#FFFCFA] pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-black ${
                          stageTone[stage.key] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {stage.label}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-black text-slate-500">
                        {stage.count || 0}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">
                      {stage.description}
                    </p>
                  </div>

                  <div className="mt-3 space-y-3">
                    {stage.applications?.length ? (
                      stage.applications.map((application) => (
                        <ApplicationCard
                          key={application.id}
                          application={application}
                          onDragStart={handleDragStart}
                          movingId={movingId}
                        />
                      ))
                    ) : (
                      <div className="rounded-2xl border border-dashed border-orange-200 bg-white/70 p-4 text-center text-xs font-semibold text-slate-400">
                        Drop candidates here
                      </div>
                    )}
                  </div>
                </section>
              ))}
        </div>
      </div>
    </div>
  );
}


