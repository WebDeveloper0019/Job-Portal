"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
  Star,
  UserRound,
  FileText,
} from "lucide-react";
import { buildJobFilterPath } from "@/lib/jobFilterUrl";
import { StateMessage } from "@/components/ui/kitchen";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { useCandidateDashboard } from "@/components/candidate/CandidateDashboardProvider";

export default function CandidateDashboardPage() {
  const { t } = useCandidateLanguage();
  const { data, loading: loadingRecommendations, error: loadError, retry } = useCandidateDashboard();
  const jobSliderRef = useRef(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const recommendedJobs = data?.recommendedJobs || [];
  const recommendationMode = data?.recommendationMode || "personalized";
  const stats = data?.stats || {};
  const latestApplications = data?.latestApplications || [];

  useEffect(() => {
    const slider = jobSliderRef.current;
    if (!slider) return undefined;

    const updateScrollState = () => {
      setCanScrollLeft(slider.scrollLeft > 1);
      setCanScrollRight(
        slider.scrollLeft + slider.clientWidth < slider.scrollWidth - 1
      );
    };

    updateScrollState();
    slider.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);

    return () => {
      slider.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [recommendedJobs.length, loadingRecommendations]);

  const scrollSlider = (ref, direction) => {
    if (!ref.current) return;

    ref.current.scrollBy({
      left: direction === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  const searchHref = searchKeyword.trim()
    ? buildJobFilterPath({ keyword: searchKeyword.trim() })
    : "/jobs";

  return (
    <div className="mt-2 min-w-0 space-y-8">
      <section className="relative overflow-hidden rounded-[32px] border border-orange-200 bg-white px-5 py-8 shadow-sm sm:px-8 sm:py-10 lg:min-h-[520px] lg:px-12">
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-orange-100/60 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-orange-50 blur-3xl" />

        <div className="relative z-10 grid min-w-0 items-center gap-12 lg:grid-cols-2">
          <div className="min-w-0 max-w-xl">
            <span className="inline-flex body-font items-center rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
              {t("welcomeBack")}
            </span>

            <h1 className="mt-5 text-3xl font-bold leading-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
              {t("findNextJobLine1")}
              <span className="block text-[#F97316]">{t("findNextJobLine2")}</span>
            </h1>

            <p className="mb-4 mt-4 body-font text-[15px] leading-7 text-gray-500">
              {t("dashboardHeroDescription")}
            </p>

            <div className="mt-7 flex min-w-0 items-center rounded-2xl border border-orange-100 bg-white px-4 py-3 shadow-sm sm:px-5 sm:py-4">
              <Search size={20} className="mr-3 shrink-0 text-gray-400" />

              <label htmlFor="dashboard-job-search" className="sr-only">
                Search jobs by role, skill, or company
              </label>
              <input
                id="dashboard-job-search"
                type="text"
                value={searchKeyword}
                onChange={(event) => setSearchKeyword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    window.location.href = searchHref;
                  }
                }}
                placeholder={t("searchPlaceholder")}
                className="w-full bg-transparent text-sm text-gray-700 outline-none"
              />

              <Link
                href={searchHref}
                className="hidden rounded-xl bg-[#F97316] px-6 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 sm:inline-flex"
              >
                {t("search")}
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/candidate/profile"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600"
              >
                <UserRound size={17} />
                {t("completeProfile")}
              </Link>

              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
              >
                <BriefcaseBusiness size={17} />
                {t("browseJobs")}
              </Link>
            </div>
          </div>

          <div className="hidden justify-center lg:flex">
            <Image
              src="/images/dashboard/job-search-illustration.png"
              alt="Kitchen Jobs"
              width={420}
              height={420}
              priority
              className="h-auto w-full max-w-[420px] object-contain"
            />
          </div>
        </div>
      </section>

      {!loadingRecommendations && !loadError && (
        <section aria-labelledby="candidate-progress-heading" className="rounded-[30px] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <h2 id="candidate-progress-heading" className="text-xl font-bold text-[#1F2937]">
                Your job-search progress
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                  ["Applications", stats.totalApplications],
                  ["Shortlisted", stats.shortlisted],
                  ["Interviews", stats.interviews],
                  ["Offers", stats.offers],
                  ["Resume views", stats.resumeViews],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-2xl border border-orange-200 bg-[#FFFCFA] p-4">
                    <p className="text-2xl font-black text-[#1F2937]">{Number(value) || 0}</p>
                    <p className="mt-1 text-xs font-semibold text-gray-600">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {latestApplications.length > 0 && (
              <div className="w-full rounded-2xl border border-orange-200 p-4 lg:max-w-sm">
                <h3 className="font-bold text-[#1F2937]">Latest application</h3>
                <p className="mt-2 truncate text-sm font-semibold text-gray-700">
                  {latestApplications[0].jobTitle}
                </p>
                <p className="truncate text-sm text-gray-600">{latestApplications[0].company}</p>
                <span className="mt-3 inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-bold capitalize text-orange-700">
                  {String(latestApplications[0].status || "submitted").replaceAll("_", " ")}
                </span>
                <Link href="/candidate/applications" className="mt-3 flex items-center gap-1 text-sm font-semibold text-orange-700">
                  View applications <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="rounded-[30px] bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("recommendedJobs")}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {recommendationMode === "personalized" ? t("recommendedJobsDescription") : "Complete your profile for personalized matches. Showing popular recent jobs for now."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Show previous recommended jobs"
              disabled={!canScrollLeft}
              onClick={() => scrollSlider(jobSliderRef, "left")}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-200 bg-white text-gray-600 shadow-sm transition hover:bg-orange-50 hover:text-[#F97316] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={19} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Show next recommended jobs"
              disabled={!canScrollRight}
              onClick={() => scrollSlider(jobSliderRef, "right")}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316] text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={jobSliderRef}
          className="flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {loadingRecommendations && (
            <div className="w-full">
              <StateMessage
                type="loading"
                title="Loading recommendations"
                description="Finding fresh hospitality jobs for your profile."
              />
            </div>
          )}
          {!loadingRecommendations && loadError && (
            <div className="w-full rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
              <StateMessage
                type="error"
                title="Recommendations could not be loaded"
                description={loadError}
                action={
                  <button
                    type="button"
                    onClick={retry}
                    className="kj-button-primary"
                  >
                    Try again
                  </button>
                }
              />
            </div>
          )}
          {!loadingRecommendations && !loadError && recommendedJobs.length === 0 && (
            <div className="w-full">
              <StateMessage
                type="empty"
                title="No recommended jobs yet"
                description="Browse all jobs while KitchenJobs learns more about your profile."
                actionLabel="Browse jobs"
                actionHref="/jobs"
              />
            </div>
          )}
          {!loadingRecommendations && !loadError && recommendedJobs.map((job) => (
            <Link
              key={job.id || `${job.title}-${job.company}`}
              href={job.slug ? `/jobs/${job.slug}` : "/jobs"}
              className="group min-w-[285px] snap-start rounded-[24px] border border-orange-100 bg-[#FFFCFA] p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_20px_50px_rgba(249,115,22,0.14)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="relative h-12 w-12 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                  <Image
                    src={job.logo}
                    alt={job.company}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>

                <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316]">
                  {job.type}
                </span>
              </div>

              <h3 className="mt-5 line-clamp-1 text-base font-bold text-[#1F2937]">
                {job.title}
              </h3>

              {job.matchScore !== null && job.matchScore !== undefined ? (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">{job.matchScore}% match</span>
                  {job.matchReasons?.[0] ? <span className="line-clamp-1 text-[11px] text-gray-500">{job.matchReasons[0]}</span> : null}
                </div>
              ) : null}

              <p className="mt-1 line-clamp-1 text-sm text-gray-500">
                {job.company}
              </p>

              <div className="mt-4 space-y-2">
                <p className="flex items-center gap-2 text-sm text-gray-500">
                  <MapPin size={15} />
                  {job.location}
                </p>

                <p className="flex items-center gap-2 text-sm text-gray-500">
                  <BriefcaseBusiness size={15} />
                  {job.salary} / month
                </p>

                <p className="flex items-center gap-2 text-sm text-gray-500">
                  <Star size={15} className="fill-[#F97316] text-[#F97316]" />
                  {job.rating} company rating
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-orange-100 pt-4">
                {job.activelyHiring ? (
                  <span className="text-xs font-semibold text-emerald-700">
                    Actively hiring
                  </span>
                ) : (
                  <span className="text-xs font-medium text-gray-600">
                    View job details
                  </span>
                )}

                <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316]">
                  View
                  <ArrowRight
                    size={15}
                    className="transition group-hover:translate-x-1"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-[30px] bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6">
          <h2 className=" text-xl font-bold text-[#1F2937]">
            Career Insights
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Grow your hospitality career with expert guidance
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <Link
            href="/career-guide"
            className="rounded-[24px] border border-orange-100 p-5 transition hover:shadow-lg"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50">
              <BriefcaseBusiness className="text-[#F97316]" />
            </div>

            <h3 className="font-bold text-[#1F2937]">
              Hospitality Career Guide
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Learn how to grow from commis chef to executive chef.
            </p>
          </Link>

          <Link
            href="/resume-tips"
            className="rounded-[24px] border border-orange-100 p-5 transition hover:shadow-lg"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50">
              <FileText className="text-[#F97316]" />
            </div>

            <h3 className="font-bold text-[#1F2937]">
              Resume Improvement Tips
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Make your resume stand out to recruiters.
            </p>
          </Link>

          <Link
            href="/interview-tips"
            className="rounded-[24px] border border-orange-100 p-5 transition hover:shadow-lg"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50">
              <Sparkles className="text-[#F97316]" />
            </div>

            <h3 className="font-bold text-[#1F2937]">
              Interview Preparation
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Get ready for hotel and restaurant interviews.
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
