"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

export default function CandidateSavedJobsPage() {
  const { t } = useCandidateLanguage();
  const [savedJobs, setSavedJobs] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [jobType, setJobType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    apiFetch("/candidate/saved-jobs?limit=50")
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Unable to load saved jobs.");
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
      })
      .catch((requestError) => {
        if (!mounted) return;
        setError(requestError.message);
        setSavedJobs([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [requestKey]);

  const visibleJobs = useMemo(
    () =>
      savedJobs.filter((job) => {
        const text = `${job.title} ${job.company}`.toLowerCase();
        return (
          text.includes(keyword.toLowerCase()) &&
          (!jobType || job.type === jobType)
        );
      }),
    [jobType, keyword, savedJobs]
  );

  const removeSavedJob = async (jobId) => {
    try {
      const response = await apiFetch(`/candidate/saved-jobs/${jobId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        setSavedJobs((current) => current.filter((job) => job.id !== jobId));
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to remove saved job.");
    }
  };

  return (
    <div className="min-w-0 space-y-8">
      <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />

        <div className="relative z-10">
          <p className="text-sm font-semibold text-[#F97316]">
            {t("candidateSavedJobs")}
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">
            {t("savedJobs")}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            {t("savedJobsDescription")}
          </p>
        </div>
      </section>

      <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
        <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_180px] lg:grid-cols-[minmax(0,1fr)_180px_180px]">
          <div className="flex items-center rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3">
            <Search size={18} className="mr-3 text-gray-400" />

            <input
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={t("searchSavedJobs")}
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>

          <select
            value={jobType}
            onChange={(event) => setJobType(event.target.value)}
            className="rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm text-gray-600 outline-none"
          >
            <option value="">{t("allJobTypes")}</option>
            <option>Full Time</option>
            <option>Internship</option>
            <option>Part Time</option>
          </select>

          <select className="rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm text-gray-600 outline-none">
            <option>{t("recentlySaved")}</option>
            <option>{t("salaryHighToLow")}</option>
            <option>{t("location")}</option>
          </select>
        </div>
      </section>

      <section className="rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("yourSavedJobs")}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {savedJobs.length} {t("jobsSavedLater")}
            </p>
          </div>

          <Link
            href="/jobs"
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
                description="Fetching jobs you saved for later."
              />
            </div>
          )}
          {!loading && error && (
            <div className="lg:col-span-2">
              <StateMessage
                type="error"
                title={t("savedJobsLoadError")}
                description={error}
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
          {!loading && !error && visibleJobs.length === 0 && (
            <div className="lg:col-span-2">
              <StateMessage
                type="empty"
                title={t("noSavedJobsFound")}
                description="Save jobs you like and return later when you are ready to apply."
                actionLabel={t("browseJobs")}
                actionHref="/jobs"
              />
            </div>
          )}
          {!loading && !error && visibleJobs.map((job) => (
            <div
              key={job.id || `${job.title}-${job.company}`}
              className="rounded-[28px] border border-orange-100 bg-[#FFFCFA] p-5 transition-all hover:bg-white hover:shadow-[0_18px_45px_rgba(249,115,22,0.10)]"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-4">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={job.logo}
                      alt={job.company}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <h3 className=" text-lg font-bold text-[#1F2937]">
                      {job.title}
                    </h3>

                    <p className="mt-1 text-sm font-medium text-gray-600">
                      {job.company}
                    </p>

                    <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                      <Star size={15} className="fill-[#F97316] text-[#F97316]" />
                      {job.rating} company rating
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeSavedJob(job.id)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              <div className="mt-5 flex flex-wrap gap-4 text-sm text-gray-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={15} />
                  {job.location}
                </span>

                <span className="inline-flex items-center gap-1">
                  <BriefcaseBusiness size={15} />
                  {job.type}
                </span>

                <span className="inline-flex items-center gap-1">
                  <Clock3 size={15} />
                  {job.savedDate}
                </span>
              </div>

              <div className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[#1F2937]">
                {job.salary}
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={job.slug ? `/jobs/${job.slug}` : "/jobs"}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-orange-200 bg-white px-5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
                >
                  {t("viewJob")}
                </Link>

                <Link
                  href={job.slug ? `/jobs/${job.slug}` : "/jobs"}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#F97316] px-5 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                  Apply Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-[30px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#F97316] shadow-sm">
              <Bookmark size={16} />
              {t("jobTip")}
            </div>

            <h2 className=" text-xl font-bold text-[#1F2937]">
              Apply before saved jobs expire
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Hospitality jobs often close quickly. Apply early to improve your chances.
            </p>
          </div>

          <Link
            href="/jobs"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
          >
            {t("exploreSimilarJobs")}
          </Link>
        </div>
      </section>
    </div>
  );
}
