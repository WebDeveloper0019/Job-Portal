"use client";

import Link from "next/link";
import CompanyLogo from "@/components/company/CompanyLogo";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  usePathname,
  useRouter,
} from "next/navigation";
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  Clock3,
  Filter,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import FilterSidebar from "@/components/jobs/FilterSidebar";
import MobileFilterDrawer from "@/components/jobs/MobileFilterDrawer";
import { apiFetch } from "@/lib/apiClient";
import { useJobActions } from "@/hooks/useJobActions";
import GuestActionAuthPrompt from "@/components/auth/GuestActionAuthPrompt";
import {
  buildJobFilterPath,
  parseJobFilterPath,
} from "@/lib/jobFilterUrl";
import {
  DEFAULT_JOB_FILTERS,
  EXPERIENCE_OPTIONS,
  JOB_PROFILE_OPTIONS,
  LOCATION_OPTIONS,
} from "@/constants/jobFilters";
import { StateMessage } from "@/components/ui/kitchen";
import { getUserSafeErrorMessage } from "@/lib/apiErrors";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { stripExperienceLocale } from "@/lib/candidateLocale";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

const cloneDefaultFilters = () => ({
  ...DEFAULT_JOB_FILTERS,
  jobType: [],
  experience: [],
  locations: [],
  categories: [],
});

const toArray = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (value === undefined || value === null || value === "") return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const queryValue = (params, key) => {
  const values = params.getAll(key);
  return values.length > 1 ? values : params.get(key);
};

const getRouteState = (pathname = "/jobs", searchString = "") => {
  const params = new URLSearchParams(searchString);
  const prettyPath = stripExperienceLocale(params.get("prettyPath") || pathname);
  const pretty = parseJobFilterPath(prettyPath);
  const value = (key) => pretty[key] ?? queryValue(params, key);
  const salaryMinLpa = Number(value("salaryMinLpa"));
  const salaryMaxLpa = Number(value("salaryMaxLpa"));
  const jobType = toArray(value("jobType")).filter(
    (type) => type !== "internship"
  );

  return {
    filters: {
      jobType,
      experience: toArray(value("experienceBands")),
      salaryMinLpa: Number.isFinite(salaryMinLpa) ? salaryMinLpa : 0,
      salaryMaxLpa:
        Number.isFinite(salaryMaxLpa) && salaryMaxLpa > 0
          ? salaryMaxLpa
          : 50,
      locations: toArray(value("location")),
      categories: toArray(value("departments")),
      postedDate: value("postedDate") || "any",
    },
    keyword: value("keyword") || "",
    sort: value("sort") || "latest",
  };
};

const serializeFilterState = (filters, keyword, sort) => {
  const serialized = {
    keyword: keyword.trim() || undefined,
    jobType: filters.jobType,
    experienceBands: filters.experience,
    location: filters.locations,
    departments: filters.categories,
    postedDate:
      filters.postedDate === "any" ? undefined : filters.postedDate,
    sort: sort === "latest" ? undefined : sort,
  };

  if (filters.salaryMinLpa > 0 || filters.salaryMaxLpa < 50) {
    serialized.salaryMinLpa = filters.salaryMinLpa;
    serialized.salaryMaxLpa = filters.salaryMaxLpa;
  }

  return serialized;
};

const buildApiQuery = (filters, keyword, sort, cursor = "", language = "en") => {
  const serialized = serializeFilterState(filters, keyword, sort);
  const query = new URLSearchParams({
    limit: "20",
    sort,
    opportunityType: "jobs",
    jobType: "full_time,part_time,contract,freelance,temporary",
    language,
  });

  Object.entries(serialized).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value) && value.length === 0) return;
    if (key === "salaryMinLpa") {
      query.set("salaryMin", String(Number(value) * 100000));
      query.set("salaryUnit", "annual");
      return;
    }
    if (key === "salaryMaxLpa") {
      query.set("salaryMax", String(Number(value) * 100000));
      query.set("salaryUnit", "annual");
      return;
    }
    query.set(key, Array.isArray(value) ? value.join(",") : String(value));
  });

  if (cursor) query.set("cursor", cursor);
  return query;
};

function JobCardActions({ job }) {
  const { t, localeHref } = useCandidateLanguage();
  const {
    authPrompt,
    busy,
    dismissAuthPrompt,
    saved,
    toggleSaved,
  } = useJobActions(job.id, {
    callbackUrl: localeHref(`/jobs/${job.slug}`),
  });

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          toggleSaved();
        }}
        disabled={busy === "save"}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] transition hover:bg-orange-50"
        aria-label={t(saved ? "removeSavedJobShort" : "saveJob")}
      >
        <Bookmark size={18} className={saved ? "fill-current" : ""} />
      </button>
      <GuestActionAuthPrompt
        {...authPrompt}
        onClose={dismissAuthPrompt}
      />
    </>
  );
}

function HeroAutocomplete({
  icon: Icon,
  value,
  onChange,
  options,
  placeholder,
  showOnFocus = false,
  useOptionLabel = false,
}) {
  const { t, language } = useCandidateLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const normalizedValue = value.trim().toLowerCase();
  const suggestions = options
    .filter(
      (option) =>
        (showOnFocus || normalizedValue) &&
        (option.label.toLowerCase().includes(normalizedValue) ||
          translateOpportunityText(option.label, language).toLowerCase().includes(normalizedValue))
    )
    .slice(0, 7);

  useEffect(() => {
    const close = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={rootRef} className="relative min-w-0">
      <label className="flex items-center rounded-2xl bg-[#FFFCFA] px-4 py-3">
        <Icon size={18} className="mr-3 shrink-0 text-gray-400" />
        <input
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full min-w-0 bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
        />
      </label>

      {open && (showOnFocus || normalizedValue) && (
        <div className="absolute left-0 right-0 top-full z-[80] mt-2 max-h-60 overflow-y-auto rounded-xl border border-orange-100 bg-white p-1.5 shadow-xl shadow-orange-100/60">
          {suggestions.map((option) => (
            <button
              key={option.value}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(useOptionLabel ? option.label : option.value);
                setOpen(false);
              }}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]"
            >
              {translateOpportunityText(option.label, language)}
            </button>
          ))}
          {suggestions.length === 0 && normalizedValue && (
            <p className="px-3 py-3 text-center text-xs text-gray-400">
              {t("noResultsFound")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function JobsPage() {
  const { t, language, localeHref } = useCandidateLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [filters, setFilters] = useState(cloneDefaultFilters);
  const [keyword, setKeyword] = useState("");
  const [heroLocation, setHeroLocation] = useState("");
  const [heroExperience, setHeroExperience] = useState("");
  const [sort, setSort] = useState("latest");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      const initial = getRouteState(
        pathname,
        typeof window === "undefined" ? "" : window.location.search
      );
      setFilters(initial.filters);
      setKeyword(initial.keyword);
      setHeroLocation(initial.filters.locations[0] || "");
      setHeroExperience(
        EXPERIENCE_OPTIONS.find(
          (option) => option.value === initial.filters.experience[0]
        )?.label || ""
      );
      setSort(initial.sort);
      setReady(true);
    }, 0);

    return () => clearTimeout(timer);
  }, [pathname]);

  const updateUrl = (nextFilters, nextKeyword = keyword, nextSort = sort) => {
    const serialized = serializeFilterState(
      nextFilters,
      nextKeyword,
      nextSort
    );
    const hasFilters = Object.values(serialized).some((value) =>
      Array.isArray(value) ? value.length > 0 : Boolean(value)
    );
    router.replace(
      localeHref(hasFilters ? buildJobFilterPath(serialized) : "/jobs"),
      { scroll: false }
    );
  };

  const applyFilters = (nextFilters) => {
    setFilters(nextFilters);
    updateUrl(nextFilters);
  };

  const clearFilters = (commit = true) => {
    const cleared = cloneDefaultFilters();
    if (commit) {
      setFilters(cleared);
      setKeyword("");
      setHeroLocation("");
      setHeroExperience("");
      updateUrl(cleared);
    }
    return cleared;
  };

  useEffect(() => {
    if (!ready) return undefined;

    let controller;
    const timer = setTimeout(() => {
      controller = new AbortController();
      setLoading(true);
      setError("");
      const query = buildApiQuery(filters, keyword, sort, "", language);

      apiFetch(`/jobs?${query.toString()}`, {
        cache: "default",
        signal: controller.signal,
      })
        .then(async (response) => {
          const result = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(result.message || t("jobsLoadError"));
          }
          return result;
        })
        .then((result) => {
          setJobs(result.data?.jobs || []);
          setNextCursor(result.data?.pagination?.nextCursor || null);
          setHasMore(Boolean(result.data?.pagination?.hasMore));
        })
        .catch((requestError) => {
          if (requestError.name === "AbortError") return;
          setError(
            getUserSafeErrorMessage(
              requestError,
              t("jobsLoadError")
            )
          );
          setJobs([]);
          setNextCursor(null);
          setHasMore(false);
        })
        .finally(() => setLoading(false));
    }, 180);

    return () => {
      clearTimeout(timer);
      controller?.abort();
    };
  }, [filters, keyword, language, ready, requestKey, sort, t]);

  const loadMoreJobs = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");

    try {
      const query = buildApiQuery(filters, keyword, sort, nextCursor, language);
      const response = await apiFetch(`/jobs?${query.toString()}`, {
        cache: "default",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || t("loadMoreJobsError"));
      }

      setJobs((current) => {
        const existingIds = new Set(current.map((job) => job.id));
        return [
          ...current,
          ...(result.data?.jobs || []).filter(
            (job) => !existingIds.has(job.id)
          ),
        ];
      });
      setNextCursor(result.data?.pagination?.nextCursor || null);
      setHasMore(Boolean(result.data?.pagination?.hasMore));
    } catch (requestError) {
      setError(
        getUserSafeErrorMessage(
          requestError,
          t("loadMoreJobsError")
        )
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const runHeroSearch = () => {
    const selectedExperience = EXPERIENCE_OPTIONS.find(
      (option) =>
        option.value === heroExperience ||
        option.label.toLowerCase() === heroExperience.trim().toLowerCase()
    );
    const nextFilters = {
      ...filters,
      locations: heroLocation ? [heroLocation] : [],
      experience: selectedExperience ? [selectedExperience.value] : [],
    };
    setFilters(nextFilters);
    updateUrl(nextFilters, keyword);
  };

  const activeFilterCount = useMemo(() => {
    const arrayCount = [
      filters.jobType,
      filters.experience,
      filters.locations,
      filters.categories,
    ].reduce((total, values) => total + values.length, 0);
    return (
      arrayCount +
      (filters.salaryMinLpa > 0 || filters.salaryMaxLpa < 50 ? 1 : 0) +
      (filters.postedDate !== "any" ? 1 : 0)
    );
  }, [filters]);

  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      <section className="border-b border-orange-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[34px] border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50 p-6 shadow-sm lg:p-8">
            <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
                <Sparkles size={15} />
                {t("kitchenJobSearch")}
              </div>
              <h1 className="mt-4 heading-font text-3xl font-bold tracking-tight text-[#1F2937] lg:text-4xl">
                {t("findRightKitchenJob")}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                {t("jobsHeroDescription")}
              </p>

              <div className="mt-7 rounded-[24px] border border-orange-100 bg-white p-3 shadow-[0_18px_45px_rgba(249,115,22,0.08)]">
                <div className="grid gap-3 lg:grid-cols-[1fr_220px_180px_130px]">
                  <HeroAutocomplete
                    icon={Search}
                    value={keyword}
                    onChange={setKeyword}
                    options={JOB_PROFILE_OPTIONS}
                    placeholder={t("jobProfileKeyword")}
                  />

                  <HeroAutocomplete
                    icon={MapPin}
                    value={heroLocation}
                    onChange={setHeroLocation}
                    options={LOCATION_OPTIONS}
                    placeholder={t("searchLocation")}
                  />

                  <HeroAutocomplete
                    icon={BriefcaseBusiness}
                    value={heroExperience}
                    onChange={setHeroExperience}
                    options={EXPERIENCE_OPTIONS}
                    placeholder={t("experience")}
                    showOnFocus
                    useOptionLabel
                  />

                  <button
                    type="button"
                    onClick={runHeroSearch}
                    className="rounded-2xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
                  >
                    {t("search")}
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  ["kitchenJobs", "kitchen_operations"],
                  ["hotelJobs", "hotel_operations"],
                  ["restaurantJobs", "restaurant_management"],
                  ["bakeryJobs", "bakery_pastry"],
                ].map(([labelKey, department]) => (
                  <Link
                    key={department}
                    href={localeHref(buildJobFilterPath({
                      departments: [department],
                    }))}
                    className="rounded-full border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
                  >
                    {t(labelKey)}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl min-w-0 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[310px_minmax(0,1fr)] lg:px-8">
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-5">
            <FilterSidebar
              filters={filters}
              onChange={applyFilters}
              onClear={() => clearFilters(true)}
            />

            <div className="rounded-[28px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-5 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#F97316] shadow-sm">
                <Building2 size={22} />
              </div>
              <h3 className="mt-4 heading-font text-lg font-bold text-[#1F2937]">
                {t("getNoticedFaster")}
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {t("completeProfileSearchText")}
              </p>
              <Link
                href={localeHref("/candidate/profile")}
                className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
              >
                {t("completeProfile")}
              </Link>
            </div>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          <div className="rounded-[26px] border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                  {t("recommendedJobsHeading")}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {loading
                    ? t("loadingJobs")
                    : t("jobsLoaded", { count: `${jobs.length}${hasMore ? "+" : ""}` })}
                </p>
              </div>

              <div className="flex min-w-0 flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] lg:hidden"
                >
                  <Filter size={17} />
                  {t("filters")}
                  {activeFilterCount > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#F97316] px-1 text-[10px] text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <select
                  value={sort}
                  onChange={(event) => {
                    const nextSort = event.target.value;
                    setSort(nextSort);
                    updateUrl(filters, keyword, nextSort);
                  }}
                  className="min-w-0 max-w-full flex-1 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 py-2.5 text-sm text-gray-600 outline-none sm:flex-none"
                >
                  <option value="latest">{t("sortLatest")}</option>
                  <option value="salary_high_to_low">
                    {t("salaryHighToLow")}
                  </option>
                  <option value="most_relevant">{t("mostRelevant")}</option>
                </select>
              </div>
            </div>
          </div>

          {loading && (
            <StateMessage
              type="loading"
              title={t("loadingJobsTitle")}
              description={t("findingMatchingJobs")}
            />
          )}

          {!loading && error && (
            <StateMessage
              type="error"
              title={t("jobsLoadError")}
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
          )}

          {!loading && !error && jobs.length === 0 && (
            <StateMessage
              type="empty"
              title={t("noJobsMatch")}
              description={t("broaderJobSearch")}
              action={
                <button
                  type="button"
                  onClick={() => clearFilters(true)}
                  className="kj-button-secondary"
                >
                  {t("clearFilters")}
                </button>
              }
            />
          )}

          {!loading && !error && jobs.map((job) => (
            <Link
              key={job.id}
              href={localeHref(`/jobs/${job.slug}`)}
              className="group block rounded-[30px] border border-orange-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_20px_55px_rgba(249,115,22,0.12)]"
            >
              <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <CompanyLogo src={job.logo} name={job.company} sizes="64px" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="heading-font text-xl font-bold text-[#1F2937] group-hover:text-[#F97316]">
                        {translateOpportunityText(job.title, language)}
                      </h3>
                      <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316]">
                        {translateOpportunityText(job.type, language)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-gray-600">
                      {job.company}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={15} />
                        {translateOpportunityText(job.location, language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BriefcaseBusiness size={15} />
                        {translateOpportunityText(job.experience, language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={15} />
                        {translateOpportunityText(job.posted, language)}
                      </span>
                    </div>
                    <p className="mt-4 font-bold text-[#1F2937]">
                      {translateOpportunityText(job.salary, language)}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {job.tags?.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[#F6FBFF] px-3 py-1.5 text-xs font-semibold text-gray-500"
                        >
                          {translateOpportunityText(tag, language)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 xl:items-end">
                  <JobCardActions job={job} />
                </div>
              </div>
            </Link>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={loadMoreJobs}
                disabled={loadingMore}
                className="rounded-xl border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50 disabled:opacity-60"
              >
                {loadingMore ? t("loading") : t("loadMoreJobs")}
              </button>
            </div>
          )}
        </div>
      </section>

      <MobileFilterDrawer
        open={mobileFiltersOpen}
        filters={filters}
        onClose={() => setMobileFiltersOpen(false)}
        onClear={clearFilters}
        onApply={(nextFilters) => {
          applyFilters(nextFilters);
          setMobileFiltersOpen(false);
        }}
      />
    </main>
  );
}
