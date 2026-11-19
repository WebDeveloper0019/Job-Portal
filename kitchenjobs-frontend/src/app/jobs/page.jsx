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
} from "lucide-react";
import FilterSidebar from "@/components/jobs/FilterSidebar";
import MobileFilterDrawer from "@/components/jobs/MobileFilterDrawer";
import MobileResultSkeletons from "@/components/jobs/MobileResultSkeletons";
import { apiFetch } from "@/lib/apiClient";
import { useJobActions } from "@/hooks/useJobActions";
import GuestActionAuthPrompt from "@/components/auth/GuestActionAuthPrompt";
import {
  buildJobFilterPath,
  parseJobFilterPath,
} from "@/lib/jobFilterUrl";
import {
  DEFAULT_JOB_FILTERS,
  JOB_PROFILE_OPTIONS,
  LOCATION_OPTIONS,
} from "@/constants/jobFilters";
import { StateMessage } from "@/components/ui/kitchen";
import { getUserSafeErrorMessage } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";
import { stripExperienceLocale } from "@/lib/candidateLocale";
import { translateOpportunityText } from "@/lib/opportunityTranslation";
import SaveSearchButton from "@/components/candidate/SaveSearchButton";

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
  const { t, localeHref } = useLanguage();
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
  const { t, language } = useLanguage();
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
      <label className="flex min-h-11 items-center rounded-xl border border-slate-200 bg-[#FFFCFA] px-3 py-2.5">
        <Icon size={18} className="mr-3 shrink-0 text-gray-400" />
        <input
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label={placeholder}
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

export default function JobsPage({ initialData = null, landingTitle = "", landingDescription = "" }) {
  const { t, language, localeHref } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [filters, setFilters] = useState(cloneDefaultFilters);
  const [keyword, setKeyword] = useState("");
  const [heroLocation, setHeroLocation] = useState("");
  const [sort, setSort] = useState("latest");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [jobs, setJobs] = useState(initialData?.jobs || []);
  const [loading, setLoading] = useState(!initialData);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [nextCursor, setNextCursor] = useState(initialData?.pagination?.nextCursor || null);
  const [hasMore, setHasMore] = useState(Boolean(initialData?.pagination?.hasMore));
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
    const nextFilters = {
      ...filters,
      locations: heroLocation ? [heroLocation] : [],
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

  const discoveryLinks = [
    ["Jobs in Delhi", buildJobFilterPath({ location: "Delhi" })],
    ["Jobs in Mumbai", buildJobFilterPath({ location: "Mumbai" })],
    ["Jobs in Bengaluru", buildJobFilterPath({ location: "Bengaluru" })],
    ["Sous Chef Jobs", buildJobFilterPath({ keyword: "Sous Chef" })],
    ["Commis Chef Jobs", buildJobFilterPath({ keyword: "Commis Chef" })],
    ["Kitchen Helper Jobs", buildJobFilterPath({ keyword: "Kitchen Helper" })],
    ["Full Time Jobs", buildJobFilterPath({ jobType: "full_time" })],
    ["Part Time Jobs", buildJobFilterPath({ jobType: "part_time" })],
    ["Work From Home Jobs", buildJobFilterPath({ workMode: "remote" })],
    ["Kitchen Operations Jobs", buildJobFilterPath({ departments: "kitchen_operations" })],
  ];

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F6FBFF] pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0">
      <section className="border-b border-orange-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <div>
              <h1 className="heading-font text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
                {landingTitle || t("findRightKitchenJob")}
              </h1>
              <p className="mt-1 text-xs leading-5 text-gray-500 sm:text-sm">
                {landingDescription || t("jobsHeroDescription")}
              </p>

              <div className="mt-3">
                <div className="grid gap-2 lg:grid-cols-[1fr_240px_130px]">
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

                  <button
                    type="button"
                    onClick={runHeroSearch}
                    className="min-h-11 rounded-xl bg-[#F97316] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
                  >
                    {t("search")}
                  </button>
                </div>
              </div>

              <div className="mt-3 flex w-full min-w-0 max-w-full gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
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
                    className="inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-orange-100 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316] sm:text-sm"
                  >
                    {t(labelKey)}
                  </Link>
                ))}
              </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl min-w-0 gap-5 px-4 py-3 sm:px-6 sm:py-7 lg:grid-cols-[310px_minmax(0,1fr)] lg:gap-6 lg:px-8 lg:py-8">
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

        <div className="min-w-0 space-y-3 sm:space-y-5">
          <div className="rounded-2xl border border-orange-100 bg-white p-3 shadow-sm sm:rounded-[26px] sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="heading-font text-base font-bold text-[#1F2937] sm:text-xl">
                  {loading
                    ? t("loadingJobs")
                    : t("jobsLoaded", { count: `${jobs.length}${hasMore ? "+" : ""}` })}
                </h2>
              </div>

              <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:justify-end sm:gap-3">
                <SaveSearchButton
                  name={landingTitle || (keyword.trim() ? `${keyword.trim()} ${t("jobs")}` : t("latestJobsSearch"))}
                  className="col-span-2 sm:col-span-1"
                />
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm font-semibold text-[#F97316] lg:hidden"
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
                  aria-label={t("sortLatest")}
                  className="min-h-11 min-w-0 max-w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-2.5 py-2 text-sm text-gray-600 outline-none sm:px-4"
                >
                  <option value="latest">{t("latestShort")}</option>
                  <option value="salary_high_to_low">
                    {t("salaryHighToLow")}
                  </option>
                  <option value="most_relevant">{t("mostRelevant")}</option>
                </select>
              </div>
            </div>
          </div>

          {loading && (
            <>
              <MobileResultSkeletons />
              <StateMessage
                type="loading"
                title={t("loadingJobsTitle")}
                description={t("findingMatchingJobs")}
                className="hidden rounded-3xl border border-orange-100 bg-white shadow-sm lg:block"
              />
            </>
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
              className="rounded-2xl border border-orange-100 bg-white px-4 py-6 shadow-sm sm:py-8"
              action={activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={() => clearFilters(true)}
                  className="kj-button-secondary"
                >
                  {t("clearFilters")}
                </button>
              ) : null}
            />
          )}

          {!loading && !error && jobs.map((job) => (
            <Link
              key={job.id}
              href={localeHref(`/jobs/${job.slug}`)}
              className="group block rounded-2xl border border-orange-100 bg-white p-4 shadow-sm transition-all hover:border-orange-200 hover:shadow-[0_14px_35px_rgba(249,115,22,0.1)] sm:rounded-[26px] sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-orange-100 bg-orange-50 sm:h-16 sm:w-16 sm:rounded-2xl">
                    <CompanyLogo src={job.logo} name={job.company} sizes="64px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <h3 className="heading-font line-clamp-2 text-base font-bold text-[#1F2937] group-hover:text-[#F97316] sm:text-xl">
                        {translateOpportunityText(job.title, language)}
                      </h3>
                      <span className="hidden rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316] sm:inline-flex">
                        {translateOpportunityText(job.type, language)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-gray-600">
                      {job.company}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500 sm:mt-3 sm:gap-4 sm:text-sm">
                      <span className="hidden items-center gap-1 sm:inline-flex">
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
                    <p className="mt-2.5 text-sm font-bold text-[#1F2937] sm:mt-4 sm:text-base">
                      {translateOpportunityText(job.salary, language)}
                    </p>
                    <div className="mt-4 hidden flex-wrap gap-2 sm:flex">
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

                <div className="flex shrink-0 items-center gap-3">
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
      <nav aria-label="Popular job searches" className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8"><h2 className="text-sm font-black text-slate-800">Popular job searches</h2><div className="mt-3 flex flex-wrap gap-2">{discoveryLinks.map(([label, href]) => <Link key={href} href={localeHref(href)} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-orange-300 hover:text-orange-700">{label}</Link>)}</div></nav>
    </main>
  );
}
