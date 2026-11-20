"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  MapPin,
  Search,
  UserRound,
  Video,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { SimpleLoader } from "@/components/ui/kitchen";

const scopeOptions = [
  ["upcoming", "Upcoming"],
  ["today", "Today"],
  ["pending", "Awaiting reply"],
  ["reschedule", "Needs action"],
  ["followup", "Follow-up"],
  ["completed", "Completed"],
  ["past", "Past"],
  ["all", "All"],
];

const modeLabels = {
  online: "Online",
  in_person: "In person",
  phone: "Phone call",
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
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

function StatCard({ label, value, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "slate"
      ? "bg-slate-100 text-slate-700"
      : "bg-orange-50 text-orange-700";

  return (
    <div className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm">
      <span className={`inline-flex rounded-2xl px-3 py-2 text-xs font-black ${toneClass}`}>
        {label}
      </span>
      <p className="mt-4 text-3xl font-black text-slate-950">
        {Number(value || 0).toLocaleString("en-IN")}
      </p>
    </div>
  );
}

export default function RecruiterInterviewsPage() {
  const [scope, setScope] = useState("upcoming");
  const [keyword, setKeyword] = useState("");
  const [interviews, setInterviews] = useState([]);
  const [counts, setCounts] = useState({});
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attendanceBusy, setAttendanceBusy] = useState("");
  const [renderedAt] = useState(() => Date.now());

  const fetchInterviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ scope, limit: "50" });
      if (keyword.trim()) query.set("keyword", keyword.trim());

      const response = await apiFetch(`/recruiter/interviews?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load interviews.");
      setInterviews(result.data?.interviews || []);
      setCounts(result.data?.counts || {});
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load interviews.");
      setInterviews([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, scope]);

  useEffect(() => {
    const timer = window.setTimeout(fetchInterviews, 250);
    return () => window.clearTimeout(timer);
  }, [fetchInterviews]);

  const recordAttendance = async (applicationId, attendance) => {
    if (attendanceBusy) return;
    const note = window.prompt("Optional private note for your team", "");
    if (note === null) return;
    setAttendanceBusy(applicationId);
    try {
      const response = await apiFetch(`/recruiter/applications/${applicationId}/interview`, {
        method: "PATCH",
        body: JSON.stringify({ action: "attendance", attendance, note }),
      });
      await readApiJson(response, "Unable to record attendance.");
      await fetchInterviews();
    } catch (requestError) {
      setError(requestError.message || "Unable to record attendance.");
    } finally {
      setAttendanceBusy("");
    }
  };

  const visibleCountLabel = useMemo(() => {
    if (loading) return "Loading interviews...";
    const count = pagination.total ?? interviews.length;
    return `${count} interview${count === 1 ? "" : "s"} found`;
  }, [interviews.length, loading, pagination.total]);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.22em] text-orange-500">
              Interview Management
            </p>
            <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
              Scheduled Interviews
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Track all candidate interviews from one place. Open any candidate to reschedule, add notes, or move them through the hiring pipeline.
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Upcoming" value={counts.upcoming} />
        <StatCard label="Today" value={counts.today} tone="green" />
        <StatCard label="Awaiting reply" value={counts.pending} tone="slate" />
        <StatCard label="Needs action" value={counts.reschedule} />
        <StatCard label="Follow-up" value={counts.followup} tone="slate" />
      </div>

      <div className="rounded-[28px] border border-orange-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {scopeOptions.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setScope(value)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                  scope === value
                    ? "bg-[#F97316] text-white shadow-lg shadow-orange-100"
                    : "border border-orange-100 text-slate-600 hover:bg-orange-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="flex h-11 w-full items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 lg:w-[360px]">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Search candidate or job"
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
        </div>
      </div>

      <div className="rounded-[28px] border border-orange-100 bg-white shadow-sm">
        <div className="border-b border-orange-100 px-5 py-4 sm:px-6">
          <h2 className="text-lg font-bold text-slate-950">Interview List</h2>
          <p className="mt-1 text-sm text-slate-500">{visibleCountLabel}</p>
        </div>

        {error ? (
          <div className="m-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        {!loading && !error && interviews.length === 0 ? (
          <div className="p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              <CalendarDays className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-black text-slate-950">No interviews found</h3>
            <p className="mt-2 text-sm text-slate-500">
              Schedule interviews from an applicant profile and they will appear here.
            </p>
          </div>
        ) : null}

        <div className="divide-y divide-orange-50">
          {loading
            ? [1].map((_, index) => (
                <div key={index} className="p-5">
                  <SimpleLoader label="Loading interviews..." />
                </div>
              ))
            : interviews.map((item) => {
                const candidate = item.candidate || {};
                const interview = item.interview || {};
                const isOnline = interview.mode === "online";
                const started = interview.scheduledAt && renderedAt >= new Date(interview.scheduledAt).getTime();

                return (
                  <article key={item.id} className="p-5 transition hover:bg-orange-50/30 sm:p-6">
                    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_260px]">
                      <div className="min-w-0">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <h3 className="truncate text-lg font-black text-slate-950">
                              {candidate.name || "Candidate"}
                            </h3>
                            <p className="mt-1 truncate text-sm text-slate-500">
                              {item.job?.title || "Job"} · {candidate.currentCity || "City not added"}
                            </p>
                          </div>
                          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-purple-50 px-3 py-1 text-xs font-bold text-purple-700">
                            <Video className="h-3.5 w-3.5" />
                            {modeLabels[interview.mode] || "Interview"}
                          </span>
                          <span className="inline-flex w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold capitalize text-emerald-700">{String(interview.coordinationStatus || "awaiting confirmation").replaceAll("_", " ")}</span>
                        </div>

                        <div className="mt-4 grid gap-3 md:grid-cols-3">
                          <div className="rounded-2xl bg-[#FFFCFA] p-3">
                            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                              <CalendarDays className="h-3.5 w-3.5" />
                              Schedule
                            </p>
                            <p className="mt-2 text-sm font-bold text-slate-800">
                              {formatDate(interview.scheduledAt)}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-[#FFFCFA] p-3">
                            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                              <UserRound className="h-3.5 w-3.5" />
                              Experience
                            </p>
                            <p className="mt-2 text-sm font-bold text-slate-800">
                              {formatExperience(candidate.totalExperienceMonths)}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-[#FFFCFA] p-3">
                            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                              <MapPin className="h-3.5 w-3.5" />
                              {isOnline ? "Meeting" : "Location"}
                            </p>
                            <p className="mt-2 truncate text-sm font-bold text-slate-800">
                              {isOnline ? interview.meetingLink || "Link not added" : interview.location || "Location not added"}
                            </p>
                          </div>
                        </div>

                        {interview.notes ? (
                          <p className="mt-4 rounded-2xl border border-orange-100 bg-white p-4 text-sm leading-6 text-slate-600">
                            {interview.notes}
                          </p>
                        ) : null}
                        {interview.candidateResponse?.note ? <p className="mt-3 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900"><strong>Candidate:</strong> {interview.candidateResponse.note}</p> : null}
                      </div>

                      <div className="flex flex-col gap-2 xl:items-end xl:justify-center">
                        {isOnline && interview.meetingLink ? (
                          <a
                            href={interview.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white hover:bg-orange-600 xl:w-[220px]"
                          >
                            Join / Open Link
                          </a>
                        ) : null}
                        <Link
                          href={`/recruiter/applications/${item.id}`}
                          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 text-sm font-bold text-[#F97316] hover:bg-orange-50 xl:w-[220px]"
                        >
                          View Applicant
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                        {started && interview.coordinationStatus !== "completed" ? <div className="grid w-full gap-2 xl:w-[220px]">
                          <button disabled={attendanceBusy === item.id} onClick={() => recordAttendance(item.id, "attended")} className="h-10 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white disabled:opacity-50">Interview completed</button>
                          <button disabled={attendanceBusy === item.id} onClick={() => recordAttendance(item.id, "candidate_did_not_attend")} className="h-10 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-700 disabled:opacity-50">Candidate did not attend</button>
                          <button disabled={attendanceBusy === item.id} onClick={() => recordAttendance(item.id, "interview_postponed")} className="h-10 rounded-xl border border-amber-200 px-3 text-xs font-bold text-amber-800 disabled:opacity-50">Interview postponed</button>
                        </div> : null}
                      </div>
                    </div>
                  </article>
                );
              })}
        </div>
      </div>
    </div>
  );
}


