"use client";

import Link from "next/link";
import CompanyLogo from "@/components/company/CompanyLogo";
import { useEffect, useState } from "react";
import {
  Bookmark,
  BriefcaseBusiness,
  Clock3,
  MapPin,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { StateMessage } from "@/components/ui/kitchen";
import { useLanguage } from "@/i18n/useLanguage";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

const getSavedJobHref = (job, apply = false) => {
  const isInternship = job.jobType === "internship" || job.type === "Internship";
  if (!job.slug) return isInternship ? "/internships" : "/jobs";
  const base = isInternship ? `/internships/${job.slug}` : `/jobs/${job.slug}`;
  return apply ? `${base}?apply=1` : base;
};

export default function CandidateSavedJobsPage() {
  const { t, language, localeHref, localeTag } = useLanguage();
  const [savedJobs, setSavedJobs] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [jobType, setJobType] = useState("");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [unavailableCount, setUnavailableCount] = useState(0);
  const [removingId, setRemovingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    const timer = window.setTimeout(() => {
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ limit: "10", page: String(page), sort });
    query.set("language", language);
    if (keyword.trim()) query.set("keyword", keyword.trim());
    if (jobType) query.set("jobType", jobType);
    apiFetch(`/candidate/saved-jobs?${query.toString()}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || t("savedJobsLoadError"));
        return result;
      })
      .then((result) => {
        if (!mounted) return;
        setSavedJobs(
          (result.data?.savedJobs || []).map((item) => ({
            ...item.job,
            savedDate: item.savedDate,
          }))
        );
        const nextPagination = result.data?.pagination || { page: 1, total: 0, totalPages: 1 };
        setPagination(nextPagination);
        setUnavailableCount(result.data?.unavailableCount || 0);
        if (page > Math.max(nextPagination.totalPages || 1, 1)) setPage(Math.max(nextPagination.totalPages || 1, 1));
      })
      .catch((requestError) => {
        if (!mounted) return;
        setError(requestError.message);
        setSavedJobs([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    }, 250);

    return () => {
      mounted = false;
      window.clearTimeout(timer);
    };
  }, [jobType, keyword, language, page, requestKey, sort, t]);

  const removeSavedJob = async (jobId) => {
    if (removingId || !window.confirm(t("removeSavedConfirm"))) return;
    setRemovingId(jobId);
    setError("");
    try {
      const response = await apiFetch(`/candidate/saved-jobs/${jobId}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("removeSavedJobError"));
      setSavedJobs((current) => current.filter((job) => job.id !== jobId));
      setPagination((current) => ({ ...current, total: Math.max(0, current.total - 1) }));
      setRequestKey((current) => current + 1);
    } catch (requestError) {
      setError(requestError.message || t("removeSavedJobError"));
    } finally { setRemovingId(""); }
  };

  const formatJobType = (type) => {
    const key = {
      "Full Time": "fullTime",
      "Part Time": "partTime",
      Internship: "internships",
      Contract: "contract",
      Temporary: "temporary",
      Freelance: "freelance",
    }[type];
    return key ? t(key) : type;
  };

  const formatSalary = (salary) => {
    if (!salary || salary === "Not disclosed") return t("notDisclosed");
    return String(salary).replace(/\/month\b/i, `/${t("month")}`);
  };

  const formatSavedDate = (savedDate) => {
    const value = String(savedDate || "").replace(/^Saved\s+/i, "");
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return savedDate;
    return `${t("saved")} ${date.toLocaleDateString(localeTag, { day: "2-digit", month: "short", year: "numeric" })}`;
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-7">
      <section className="border-b border-slate-200 pb-5 sm:pb-7">
        <div>
          <p className="text-sm font-semibold text-[#F97316]">
            {t("candidateSavedJobs")}
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#1F2937] sm:text-3xl">
            {t("savedOpportunities")}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            {t("savedJobsDescription")}
          </p>
        </div>
      </section>

      <section aria-label={t("savedJobFilters")} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <div className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_180px] lg:grid-cols-[minmax(0,1fr)_180px_180px]">
          <div className="flex items-center rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3">
            <Search size={18} className="mr-3 text-gray-400" />

            <input
              type="text"
              value={keyword}
              onChange={(event) => { setKeyword(event.target.value); setPage(1); }}
              placeholder={t("searchSavedJobs")}
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>

          <select
            value={jobType}
            onChange={(event) => { setJobType(event.target.value); setPage(1); }}
            className="rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm text-gray-600 outline-none"
          >
            <option value="">{t("allJobTypes")}</option>
              <option value="full_time">{t("fullTime")}</option>
              <option value="internship">{t("internships")}</option>
              <option value="part_time">{t("partTime")}</option>
              <option value="contract">{t("contract")}</option>
              <option value="temporary">{t("temporary")}</option>
              <option value="freelance">{t("freelance")}</option>
          </select>

          <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm text-gray-600 outline-none">
            <option value="recent">{t("recentlySaved")}</option>
            <option value="salary_high">{t("salaryHighToLow")}</option>
            <option value="location">{t("location")}</option>
          </select>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("savedOpportunities")}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {pagination.total} {t("jobsSavedLater")}
              {unavailableCount ? ` ${t("currentlyUnavailable", { count: unavailableCount })}` : ""}
            </p>
          </div>

          <Link
            href={localeHref("/jobs")}
            className="hidden rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 sm:inline-flex"
          >
            {t("browseMoreJobs")}
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {loading && (
            <div className="lg:col-span-2">
              <StateMessage
                type="loading"
                title={t("loadingSavedJobs")}
                description={t("fetchingSavedJobs")}
              />
            </div>
          )}
          {!loading && error && (
            <div className="lg:col-span-2">
              <StateMessage
                type="error"
                title={t("savedJobsLoadError")}
                description={t("savedJobsFriendlyError")}
                action={
                  <button
                    type="button"
                    onClick={() => setRequestKey((current) => current + 1)}
                    className="kj-button-primary"
                  >
                    {t("tryAgain")}
                  </button>
                }
              />
            </div>
          )}
          {!loading && !error && savedJobs.length === 0 && (
            <div className="lg:col-span-2">
              <StateMessage
                type="empty"
                title={t("noSavedJobsFound")}
                description={t("saveJobsForLater")}
                actionLabel={t("browseJobs")}
                actionHref={localeHref("/jobs")}
              />
            </div>
          )}
          {!loading && !error && savedJobs.map((job) => (
            <div
              key={job.id || `${job.title}-${job.company}`}
              className={`rounded-2xl border p-4 transition sm:p-5 ${job.available ? "border-slate-200 bg-white hover:border-orange-200" : "border-gray-200 bg-gray-50 opacity-80"}`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-4">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <CompanyLogo src={job.logo} name={job.company} sizes="56px" />
                  </div>

                  <div className="min-w-0">
                    <h3 className=" text-lg font-bold text-[#1F2937]">
                      {translateOpportunityText(job.title, language)}
                    </h3>

                    <p className="mt-1 text-sm font-medium text-gray-600">
                      {job.company}
                    </p>

                    <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                      <Star size={15} className="fill-[#F97316] text-[#F97316]" />
                      {job.rating} {t("companyRating")}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeSavedJob(job.id)}
                  disabled={Boolean(removingId)}
                  aria-label={t("removeSavedJob", { job: job.title })}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {removingId === job.id ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-200 border-t-red-500" /> : <Trash2 size={18} />}
                </button>
              </div>

              <div className="mt-5 flex flex-wrap gap-4 text-sm text-gray-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={15} />
                  {translateOpportunityText(job.location, language)}
                </span>

                <span className="inline-flex items-center gap-1">
                  <BriefcaseBusiness size={15} />
                  {formatJobType(job.type)}
                </span>

                <span className="inline-flex items-center gap-1">
                  <Clock3 size={15} />
                  {formatSavedDate(job.savedDate)}
                </span>
              </div>

              <div className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[#1F2937]">
                {formatSalary(job.salary)}
              </div>

                  {!job.available ? <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{t("noLongerAvailable")} <span className="mt-1 block text-xs font-normal text-amber-700">{t("jobUnavailableReason")}</span></div> : null}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                {job.available ? <Link
                  href={localeHref(getSavedJobHref(job))}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-orange-200 bg-white px-5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
                >
                  {job.jobType === "internship" ? t("viewInternship") : t("viewJob")}
                      </Link> : <span className="inline-flex h-11 flex-1 cursor-not-allowed items-center justify-center rounded-xl border border-gray-200 bg-gray-100 px-5 text-sm font-semibold text-gray-400">{t("jobClosed")}</span>}

                {job.available && !job.applied ? <Link
                  href={localeHref(getSavedJobHref(job, true))}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#F97316] px-5 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                  {t("applyNow")}
                </Link> : null}
                {job.available && job.applied ? <Link
                  href={localeHref("/candidate/applications")}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                  {t("viewApplication")}
                </Link> : null}
              </div>
            </div>
          ))}
        </div>
        {pagination.totalPages > 1 ? (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-xl border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40">{t("previous")}</button>
            {Array.from({ length: pagination.totalPages }, (_, index) => index + 1).filter((pageNumber) => pageNumber === 1 || pageNumber === pagination.totalPages || Math.abs(pageNumber - page) <= 1).map((pageNumber) => <button key={pageNumber} type="button" onClick={() => setPage(pageNumber)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${pageNumber === page ? "bg-[#F97316] text-white" : "border border-orange-100 bg-white text-gray-500 hover:bg-orange-50"}`}>{pageNumber}</button>)}
          <button type="button" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))} className="rounded-xl border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40">{t("next")}</button>
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 sm:p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#F97316] shadow-sm">
              <Bookmark size={16} />
              {t("jobTip")}
            </div>

            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("applyBeforeExpiry")}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              {t("applyEarlyTip")}
            </p>
          </div>

          <Link
            href={localeHref("/jobs")}
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 sm:w-auto"
          >
            {t("exploreSimilarJobs")}
          </Link>
        </div>
      </section>
    </div>
  );
}
