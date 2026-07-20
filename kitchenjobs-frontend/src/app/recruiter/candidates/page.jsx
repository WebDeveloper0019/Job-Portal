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
  Star,
  UnlockKeyhole,
  UserRound,
  Crown,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { SimpleLoader } from "@/components/ui/kitchen";

const sortOptions = [
  ["recent", "Recently active"],
  ["experience_high", "Experience: High to Low"],
  ["experience_low", "Experience: Low to High"],
  ["ats_high", "ATS score"],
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

export default function RecruiterCandidatesPage() {
  const [filters, setFilters] = useState({
    keyword: "",
    location: "",
    skill: "",
    sort: "recent",
  });
  const [submittedSearch, setSubmittedSearch] = useState(null);
  const [page, setPage] = useState(1);
  const [candidates, setCandidates] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState("");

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

      const response = await apiFetch(`/recruiter/candidates?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load candidates.");

      setCandidates(result.data?.candidates || []);
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setCandidates([]);
      setError(requestError.message || "Unable to load candidates.");
    } finally {
      setLoading(false);
    }
  }, [page, submittedSearch]);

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
      items.map((item) => (String(item.id) === String(candidate.id) ? candidate : item))
    );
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
      if (result.data?.candidate) replaceCandidate(result.data.candidate);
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
              Find open-to-work candidates, save profiles, unlock contact details, and download resumes using your recruiter credits.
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

      <form onSubmit={submitSearch} className="rounded-[28px] border border-orange-100 bg-white p-4 shadow-sm">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(150px,0.7fr)_minmax(150px,0.7fr)_190px_auto]">
          <label className="flex h-11 min-w-0 items-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              value={filters.keyword}
              onChange={(event) => updateFilter("keyword", event.target.value)}
              placeholder="Search role, department, city..."
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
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
          Every submitted search uses one resume-search credit. Moving to another results page submits another charged search; editing filters alone does not.
        </p>
      </form>

      <div className="rounded-[28px] border border-orange-100 bg-white shadow-sm">
        <div className="border-b border-orange-100 px-5 py-4 sm:px-6">
          <h2 className="text-lg font-bold text-slate-950">Candidates</h2>
          <p className="mt-1 text-sm text-slate-500">{resultLabel}</p>
        </div>

        {error ? (
          <div className="m-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 p-5 xl:grid-cols-2">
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
                        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                          <Star className="h-3.5 w-3.5" />
                          ATS {candidate.atsScore || 0}
                        </span>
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
                          <div className="flex items-center gap-2 font-semibold text-slate-500">
                            <LockKeyhole className="h-4 w-4" />
                            Contact details are locked.
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex flex-wrap gap-3">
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
                          onClick={() => unlockCandidate(candidate)}
                          disabled={candidate.unlocked || actionId === `unlock-${candidate.id}`}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white shadow-lg shadow-orange-100 hover:bg-orange-600 disabled:opacity-60"
                        >
                          <UnlockKeyhole className="h-4 w-4" />
                          {candidate.unlocked ? "Unlocked" : "Unlock"}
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
              Add a role, skill or location, then run one intentional search.
            </p>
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
  );
}


