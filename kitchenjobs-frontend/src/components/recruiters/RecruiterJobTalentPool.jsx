"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BriefcaseBusiness,
  Download,
  Filter,
  LockKeyhole,
  MapPin,
  Search,
  ShieldCheck,
  Send,
  MessageSquare,
  Save,
  Star,
  UnlockKeyhole,
  UserRound,
  Crown,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { SimpleLoader } from "@/components/ui/kitchen";
import CandidateResumePreview from "@/components/recruiters/CandidateResumePreview";

const sortOptions = [
  ["recent", "Recently active"],
  ["experience_high", "Experience: High to Low"],
  ["experience_low", "Experience: Low to High"],
  ["ats_high", "Match score"],
];

const formatSalary = (salary) => {
  const min = Number(salary?.min || 0);
  const max = Number(salary?.max || 0);
  const period = salary?.period === "yearly" ? "year" : "month";
  if (!min && !max) return "Not added";
  if (min && max) {
    return `₹${min.toLocaleString("en-IN")} - ₹${max.toLocaleString("en-IN")}/${period}`;
  }
  return `₹${(min || max).toLocaleString("en-IN")}/${period}`;
};

function CandidateLoadingCard() {
  return (
    <div className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm">
      <SimpleLoader label="Loading candidate..." />
    </div>
  );
}

export default function RecruiterJobTalentPool({
  embedded = false,
  jobTitle = "",
  jobId = "",
}) {
  const initialRoleSearch = embedded ? String(jobTitle || "").trim() : "";
  const [filters, setFilters] = useState({
    keyword: "",
    location: "",
    skill: "",
    sort: "recent",
  });
  const [submittedSearch, setSubmittedSearch] = useState(() =>
    embedded && initialRoleSearch
      ? {
          filters: {
            keyword: "",
            location: "",
            skill: "",
            sort: "recent",
          },
          requestedAt: Date.now(),
        }
      : null
  );
  const [page, setPage] = useState(1);
  const [candidates, setCandidates] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionId, setActionId] = useState("");
  const [editingNotesId, setEditingNotesId] = useState("");
  const [noteDrafts, setNoteDrafts] = useState({});
  const [savedSearchName, setSavedSearchName] = useState("");
  const [poolAccess, setPoolAccess] = useState("all");
  const [unlockCreditsRemaining, setUnlockCreditsRemaining] = useState(null);
  const [profileCandidate, setProfileCandidate] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const fetchCandidates = useCallback(async () => {
    if (!submittedSearch) return;

    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: "12",
        sort: submittedSearch.filters.sort,
      });

      if (submittedSearch.filters.keyword.trim()) query.set("keyword", submittedSearch.filters.keyword.trim());
      if (submittedSearch.filters.location.trim()) query.set("location", submittedSearch.filters.location.trim());
      if (submittedSearch.filters.skill.trim()) query.set("skill", submittedSearch.filters.skill.trim());
      if (jobId) query.set("jobId", jobId);
      if (poolAccess === "unlocked") query.set("access", "unlocked");

      const response = await apiFetch(`/recruiter/candidates?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load candidates.");

      setCandidates(result.data?.candidates || []);
      setPagination(result.data?.pagination || {});
      setUnlockCreditsRemaining(result.data?.unlockCreditsRemaining ?? null);
    } catch (requestError) {
      setCandidates([]);
      setError(requestError.message || "Unable to load candidates.");
    } finally {
      setLoading(false);
    }
  }, [jobId, page, poolAccess, submittedSearch]);

  useEffect(() => {
    const timer = window.setTimeout(fetchCandidates, 0);
    return () => window.clearTimeout(timer);
  }, [fetchCandidates]);

  const resultLabel = useMemo(() => {
    if (!submittedSearch) return "Enter filters and select Search candidates to begin.";
    if (loading) return "Loading candidates...";
    const total = pagination.total ?? candidates.length;
    return `${Number(total || 0).toLocaleString("en-IN")} candidate${total === 1 ? "" : "s"} found`;
  }, [candidates.length, loading, pagination.total, submittedSearch]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSubmittedSearch({
      filters: { ...filters },
      requestedAt: Date.now(),
    });
  };

  const replaceCandidate = (candidate) => {
    setCandidates((items) =>
      items.map((item) =>
        String(item.id) === String(candidate.id)
          ? { ...item, ...candidate, match: candidate.match || item.match }
          : item
      )
    );
  };

  const saveSearch = async () => {
    const name = savedSearchName.trim();
    if (!name || !submittedSearch) return;
    setActionId("save-search");
    setError("");
    try {
      const response = await apiFetch("/recruiter/candidate-searches", {
        method: "POST",
        body: JSON.stringify({
          name,
          filters: { ...submittedSearch.filters, ...(jobId ? { jobId } : {}) },
        }),
      });
      const result = await readApiJson(response, "Unable to save this search.");
      setNotice(result.message || "Candidate search saved.");
      setSavedSearchName("");
    } catch (requestError) {
      setError(requestError.message || "Unable to save this search.");
    } finally {
      setActionId("");
    }
  };

  const saveNotes = async (candidate) => {
    setActionId(`notes-${candidate.id}`);
    setError("");
    try {
      const response = await apiFetch(`/recruiter/candidates/${candidate.id}/meta`, {
        method: "PATCH",
        body: JSON.stringify({ notes: noteDrafts[candidate.id] ?? candidate.notes ?? "" }),
      });
      const result = await readApiJson(response, "Unable to save candidate notes.");
      if (result.data?.candidate) replaceCandidate(result.data.candidate);
      setEditingNotesId("");
      setNotice("Candidate notes saved.");
    } catch (requestError) {
      setError(requestError.message || "Unable to save candidate notes.");
    } finally {
      setActionId("");
    }
  };

  const inviteCandidate = async (candidate) => {
    if (!jobId) return;
    setActionId(`invite-${candidate.id}`);
    setError("");
    try {
      const response = await apiFetch(`/recruiter/candidates/${candidate.id}/invite`, {
        method: "POST",
        body: JSON.stringify({ jobId }),
      });
      const result = await readApiJson(response, "Unable to invite this candidate.");
      if (result.data?.candidate) replaceCandidate(result.data.candidate);
      setNotice(result.message || "Candidate invited.");
    } catch (requestError) {
      setError(requestError.message || "Unable to invite this candidate.");
    } finally {
      setActionId("");
    }
  };

  const viewCandidateProfile = async (candidate) => {
    setProfileLoading(true);
    setError("");
    try {
      const query = new URLSearchParams();
      if (jobId) query.set("jobId", jobId);
      const response = await apiFetch(`/recruiter/candidates/${candidate.id}${query.size ? `?${query.toString()}` : ""}`);
      const result = await readApiJson(response, "Unable to load candidate profile.");
      setProfileCandidate(result.data?.candidate || null);
      setUnlockCreditsRemaining(result.data?.unlockCreditsRemaining ?? unlockCreditsRemaining);
    } catch (requestError) {
      setError(requestError.message || "Unable to load candidate profile.");
    } finally {
      setProfileLoading(false);
    }
  };

  const saveCandidate = async (candidate) => {
    setActionId(`save-${candidate.id}`);
    try {
      const response = await apiFetch(`/recruiter/candidates/${candidate.id}/save`, {
        method: "POST",
        body: JSON.stringify({ saved: !candidate.saved }),
      });
      const result = await readApiJson(response, "Unable to update saved candidate.");
      if (result.data?.candidate) replaceCandidate(result.data.candidate);
    } catch (requestError) {
      setError(requestError.message || "Unable to update saved candidate.");
    } finally {
      setActionId("");
    }
  };

  const unlockCandidate = async (candidate) => {
    setActionId(`unlock-${candidate.id}`);
    try {
      const response = await apiFetch(`/recruiter/candidates/${candidate.id}/unlock`, {
        method: "POST",
      });
      const result = await readApiJson(response, "Unable to unlock candidate.");
      if (result.data?.candidate) {
        replaceCandidate(result.data.candidate);
        setProfileCandidate((current) => current?.id === candidate.id ? { ...current, ...result.data.candidate } : current);
      }
      setUnlockCreditsRemaining(result.data?.creditsRemaining ?? unlockCreditsRemaining);
      if (profileCandidate?.id === candidate.id && result.data?.candidate) {
        await viewCandidateProfile(result.data.candidate);
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to unlock candidate.");
    } finally {
      setActionId("");
    }
  };

  const downloadResume = async (candidate) => {
    setActionId(`download-${candidate.id}`);
    try {
      const response = await apiFetch(
        `/recruiter/candidates/${candidate.id}/resume-download`,
        { method: "POST" }
      );
      const result = await readApiJson(response, "Unable to download resume.");
      if (result.data?.resumeUrl) {
        window.open(result.data.resumeUrl, "_blank", "noopener,noreferrer");
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to download resume.");
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      {!embedded ? (
        <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.22em] text-orange-500">
              Candidate Database
            </p>
            <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
              Search hospitality candidates
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Find open-to-work candidates, save profiles, unlock contact details, and securely view resumes.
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
      ) : null}

      <div className={embedded ? "grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]" : "space-y-6"}>

      <form
        onSubmit={submitSearch}
        className={`rounded-[28px] border border-orange-100 bg-white p-4 shadow-sm ${embedded ? "xl:order-2 xl:self-start" : ""}`}
      >
        {embedded ? (
          <div className="mb-4 border-b border-orange-100 pb-4">
            <h2 className="text-lg font-black text-slate-950">Filters</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Find candidates by role, location, skill, and experience.</p>
          </div>
        ) : null}
        <div className={embedded ? "grid gap-3" : "grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(150px,0.7fr)_minmax(150px,0.7fr)_190px_auto]"}>
          {embedded ? (
            <div className="flex min-h-11 min-w-0 items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2">
              <BriefcaseBusiness className="h-4 w-4 shrink-0 text-orange-600" />
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wide text-orange-600">Matching selected job</p>
                <p className="truncate text-sm font-bold text-slate-800">{jobTitle}</p>
              </div>
            </div>
          ) : (
            <label className="flex h-11 min-w-0 items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                value={filters.keyword}
                onChange={(event) => updateFilter("keyword", event.target.value)}
                placeholder="Search role, department, city..."
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>
          )}
          <label className="flex h-11 min-w-0 items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              value={filters.location}
              onChange={(event) => updateFilter("location", event.target.value)}
              placeholder="Location"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <label className="flex h-11 min-w-0 items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4">
            <BriefcaseBusiness className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              value={filters.skill}
              onChange={(event) => updateFilter("skill", event.target.value)}
              placeholder="Skill"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <label className="flex h-11 items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4">
            <Filter className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={filters.sort}
              onChange={(event) => updateFilter("sort", event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-700 outline-none"
            >
              {sortOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-5 text-sm font-black text-white transition hover:bg-orange-600 disabled:cursor-wait disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? "Searching..." : "Search candidates"}
          </button>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Searching and paging are included with database access. Credits are used only when you unlock a candidate or run a paid matching action.
        </p>
        {submittedSearch ? (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="saved-search-name">Saved search name</label>
            <input
              id="saved-search-name"
              value={savedSearchName}
              onChange={(event) => setSavedSearchName(event.target.value)}
              maxLength={100}
              placeholder="Name this search"
              className="h-10 min-w-0 flex-1 rounded-xl border border-orange-100 px-3 text-sm focus-visible:outline-2 focus-visible:outline-orange-500"
            />
            <button
              type="button"
              onClick={saveSearch}
              disabled={!savedSearchName.trim() || actionId === "save-search"}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 text-sm font-bold text-orange-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> Save search
            </button>
          </div>
        ) : null}
      </form>

      <div className={`rounded-[28px] border border-orange-100 bg-white shadow-sm ${embedded ? "min-w-0 xl:order-1" : ""}`}>
        <div className="border-b border-orange-100 px-5 py-4 sm:px-6">
          {embedded ? (
            <div className="mb-4 flex flex-col gap-3 border-b border-orange-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-500">Job talent pool</p>
                <h2 className="mt-1 text-xl font-black text-slate-950">
                  {jobTitle ? `Candidates recommended for ${jobTitle}` : "All candidates"}
                </h2>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-black text-orange-700">
                <Crown className="h-4 w-4" />
                Matched candidates
              </span>
            </div>
          ) : null}
          {!embedded ? <h2 className="text-lg font-bold text-slate-950">Candidates</h2> : null}
          {embedded && initialRoleSearch ? (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Required job match:</span>
              <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">
                {initialRoleSearch}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-slate-600">Locked</span>
            </div>
          ) : null}
          {embedded ? (
            <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {[["all", "All matching"], ["unlocked", "Unlocked"]].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => { setPoolAccess(value); setPage(1); }}
                    className={`rounded-xl px-3 py-2 text-xs font-black ${poolAccess === value ? "bg-orange-500 text-white" : "bg-white text-slate-600 hover:bg-orange-50"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-2 text-sm font-black text-slate-700">
                <UnlockKeyhole className="h-4 w-4 text-orange-600" />
                {unlockCreditsRemaining === null
                  ? "Checking credits..."
                  : `${Number(unlockCreditsRemaining).toLocaleString("en-IN")} unlock credits left`}
              </div>
            </div>
          ) : null}
          <p className="mt-1 text-sm text-slate-500">{resultLabel}</p>
        </div>

        {error ? (
          <div className="m-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        <div className={`grid gap-4 p-5 ${embedded ? "grid-cols-1" : "xl:grid-cols-2"}`}>
          {loading
            ? Array.from({ length: 4 }).map((_, index) => (
                <CandidateLoadingCard key={index} />
              ))
            : candidates.map((candidate) => (
                <article
                  key={candidate.id}
                  className="min-w-0 rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-orange-50 text-orange-600">
                      {candidate.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={candidate.avatar}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserRound className="h-6 w-6" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-black text-slate-950">
                            {candidate.name}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                            {candidate.headline}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {candidate.match ? (
                            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
                              {candidate.match.score}% job match
                            </span>
                          ) : null}
                          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                            <Star className="h-3.5 w-3.5" />
                            Match {candidate.atsScore || 0}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-slate-500">
                        <span className="rounded-full bg-[#FFFCFA] px-3 py-1">
                          {candidate.currentCity || "Location not added"}
                        </span>
                        <span className="rounded-full bg-[#FFFCFA] px-3 py-1">
                          {candidate.experience?.label || "Fresher"}
                        </span>
                        <span className="rounded-full bg-[#FFFCFA] px-3 py-1">
                          {formatSalary(candidate.expectedSalary)}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {(candidate.skills || []).slice(0, 6).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-orange-100 px-3 py-1 text-xs font-semibold text-slate-600"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>

                      {candidate.match ? (
                        <ul className="mt-4 space-y-1 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs font-semibold text-emerald-800">
                          {(candidate.match.reasons || []).slice(0, 3).map((reason) => (
                            <li key={reason}>• {reason}</li>
                          ))}
                        </ul>
                      ) : null}

                      <div className="mt-5 rounded-2xl bg-[#FFFCFA] p-4 text-sm text-slate-600">
                        {candidate.unlocked ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            <span className="min-w-0 truncate">
                              Email: {candidate.contact?.email || "Not added"}
                            </span>
                            <span className="min-w-0 truncate">
                              Phone: {candidate.contact?.phone || "Not added"}
                            </span>
                          </div>
                        ) : (
                          <div className="grid gap-2 text-xs font-semibold text-slate-500 sm:grid-cols-2">
                            <span className="inline-flex items-center gap-2"><LockKeyhole className="h-4 w-4" />{candidate.maskedContact?.email || "Email hidden"}</span>
                            <span>{candidate.maskedContact?.phone || "Phone hidden"}</span>
                          </div>
                        )}
                      </div>

                      {editingNotesId === candidate.id ? (
                        <div className="mt-4 rounded-2xl border border-orange-100 p-3">
                          <label className="text-xs font-black uppercase tracking-wide text-slate-600" htmlFor={`notes-${candidate.id}`}>
                            Private recruiter notes
                          </label>
                          <textarea
                            id={`notes-${candidate.id}`}
                            value={noteDrafts[candidate.id] ?? candidate.notes ?? ""}
                            onChange={(event) =>
                              setNoteDrafts((current) => ({
                                ...current,
                                [candidate.id]: event.target.value,
                              }))
                            }
                            maxLength={1500}
                            className="mt-2 min-h-24 w-full rounded-xl border border-orange-100 p-3 text-sm focus-visible:outline-2 focus-visible:outline-orange-500"
                            placeholder="Add assessment notes visible to your recruiting team."
                          />
                          <button
                            type="button"
                            onClick={() => saveNotes(candidate)}
                            disabled={actionId === `notes-${candidate.id}`}
                            className="mt-2 inline-flex h-9 items-center gap-2 rounded-xl bg-slate-900 px-3 text-xs font-bold text-white disabled:opacity-50"
                          >
                            <Save className="h-3.5 w-3.5" /> Save notes
                          </button>
                        </div>
                      ) : null}

                      <div className="mt-5 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => viewCandidateProfile(candidate)}
                          disabled={profileLoading}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-sky-200 px-4 text-sm font-bold text-sky-700 hover:bg-sky-50 disabled:opacity-60"
                        >
                          <UserRound className="h-4 w-4" />
                          View full profile
                        </button>
                        <button
                          type="button"
                          onClick={() => saveCandidate(candidate)}
                          disabled={actionId === `save-${candidate.id}`}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 text-sm font-bold text-[#F97316] hover:bg-orange-50 disabled:opacity-60"
                        >
                          <Bookmark className="h-4 w-4" />
                          {candidate.saved ? "Saved" : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingNotesId((current) =>
                              current === candidate.id ? "" : candidate.id
                            )
                          }
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 text-sm font-bold text-slate-700 hover:bg-orange-50"
                        >
                          <MessageSquare className="h-4 w-4" /> Notes
                        </button>
                        {jobId ? (
                          <button
                            type="button"
                            onClick={() => inviteCandidate(candidate)}
                            disabled={
                              actionId === `invite-${candidate.id}` ||
                              String(candidate.invite?.jobId || "") === String(jobId)
                            }
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-60"
                          >
                            <Send className="h-4 w-4" />
                            {String(candidate.invite?.jobId || "") === String(jobId)
                              ? "Invited"
                              : "Invite"}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => unlockCandidate(candidate)}
                          disabled={candidate.unlocked || actionId === `unlock-${candidate.id}`}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white shadow-lg shadow-orange-100 hover:bg-orange-600 disabled:opacity-60"
                        >
                          <UnlockKeyhole className="h-4 w-4" />
                          {candidate.unlocked ? "Unlocked" : "Unlock (1 credit)"}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadResume(candidate)}
                          disabled={
                            !candidate.unlocked ||
                            !candidate.hasResume ||
                            actionId === `download-${candidate.id}`
                          }
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 text-sm font-bold text-slate-700 hover:bg-orange-50 disabled:opacity-50"
                        >
                          <Download className="h-4 w-4" />
                          Resume
                        </button>
                        {candidate.verificationStatus?.phone || candidate.verificationStatus?.email ? (
                          <span className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-50 px-4 text-sm font-bold text-emerald-700">
                            <ShieldCheck className="h-4 w-4" />
                            {candidate.verificationStatus?.phone && candidate.verificationStatus?.email ? "Contact verified" : candidate.verificationStatus?.email ? "Email verified" : "Phone verified"}
                          </span>
                        ) : null}
                        {candidate.premiumProfileBadge ? (
                          <span className="inline-flex h-10 items-center gap-2 rounded-xl bg-amber-50 px-4 text-sm font-bold text-amber-700">
                            <Crown className="h-4 w-4" />
                            {candidate.verifiedPremiumBadge ? "Verified Premium" : "Premium member"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
        </div>

        {!submittedSearch ? (
          <div className="p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-orange-600">
              <Search className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-black text-slate-950">
              Search when you are ready
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {embedded
                ? "Use location or skill filters to narrow candidates already matched to this job."
                : "Add a role, skill or location, then run one intentional search."}
            </p>
          </div>
        ) : null}
        {notice ? (
          <div className="m-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700" role="status">
            {notice}
          </div>
        ) : null}

        {submittedSearch && !loading && !error && candidates.length === 0 ? (
          <div className="p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-orange-600">
              <UserRound className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-black text-slate-950">
              No candidates found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try changing the role, skill, or location search.
            </p>
          </div>
        ) : null}

        {submittedSearch && pagination.totalPages > 1 ? (
          <div className="flex flex-col gap-3 border-t border-orange-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Page {pagination.page || page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(value - 1, 1))}
                className="h-10 rounded-xl border border-orange-200 px-4 text-sm font-bold text-[#F97316] disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((value) => value + 1)}
                className="h-10 rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>
      </div>

      {profileCandidate ? (
        <CandidateResumePreview
          candidate={profileCandidate}
          jobTitle={jobTitle}
          creditsRemaining={unlockCreditsRemaining}
          actionId={actionId}
          onClose={() => setProfileCandidate(null)}
          onUnlock={unlockCandidate}
          onDownload={downloadResume}
        />
      ) : null}
    </div>
  );
}


