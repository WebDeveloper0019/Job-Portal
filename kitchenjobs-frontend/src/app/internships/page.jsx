"use client";

import Link from "next/link";
import CompanyLogo from "@/components/company/CompanyLogo";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  CalendarDays,
  Clock3,
  Filter,
  GraduationCap,
  MapPin,
  Search,
} from "lucide-react";
import InternshipFilterSidebar from "@/components/internships/InternshipFilterSidebar";
import InternshipMobileFilterDrawer from "@/components/internships/InternshipMobileFilterDrawer";
import MobileResultSkeletons from "@/components/jobs/MobileResultSkeletons";
import { apiFetch } from "@/lib/apiClient";
import { useJobActions } from "@/hooks/useJobActions";
import GuestActionAuthPrompt from "@/components/auth/GuestActionAuthPrompt";
import {
  buildInternshipFilterPath,
  parseInternshipFilterPath,
} from "@/lib/internshipFilterUrl";
import {
  DEFAULT_INTERNSHIP_FILTERS,
  INTERNSHIP_DURATION_OPTIONS,
  INTERNSHIP_PROFILE_OPTIONS,
} from "@/constants/internshipFilters";
import { LOCATION_OPTIONS } from "@/constants/jobFilters";
import { StateMessage } from "@/components/ui/kitchen";
import { getUserSafeErrorMessage } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";
import { stripExperienceLocale } from "@/lib/candidateLocale";
import { translateOpportunityText } from "@/lib/opportunityTranslation";
import SaveSearchButton from "@/components/candidate/SaveSearchButton";

const cloneDefaults = () => ({
  ...DEFAULT_INTERNSHIP_FILTERS,
  durationBands: [],
  locations: [],
  categories: [],
});

const toArray = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (!value) return [];
  return String(value).split(",").map((item) => item.trim()).filter(Boolean);
};

const queryValue = (params, key) => {
  const values = params.getAll(key);
  return values.length > 1 ? values : params.get(key);
};

const readRouteState = (pathname) => {
  const params = new URLSearchParams(
    typeof window === "undefined" ? "" : window.location.search
  );
  const parsed = parseInternshipFilterPath(
    stripExperienceLocale(params.get("prettyPath") || pathname)
  );
  const value = (key) => parsed[key] ?? queryValue(params, key);
  const stipendMin = Number(value("stipendMin") ?? value("salaryMin"));
  const stipendMax = Number(value("stipendMax") ?? value("salaryMax"));

  return {
    filters: {
      durationBands: toArray(value("durationBands")),
      stipendMin: Number.isFinite(stipendMin) ? stipendMin : 0,
      stipendMax:
        Number.isFinite(stipendMax) && stipendMax > 0 ? stipendMax : 50000,
      locations: toArray(value("location")),
      categories: toArray(value("departments")),
      postedDate: value("postedDate") || "any",
    },
    keyword: value("keyword") || "",
    sort: value("sort") || "latest",
  };
};

const serialize = (filters, keyword, sort) => ({
  keyword: keyword.trim() || undefined,
  location: filters.locations,
  durationBands: filters.durationBands,
  stipendMin:
    filters.stipendMin > 0 || filters.stipendMax < 50000
      ? filters.stipendMin
      : undefined,
  stipendMax:
    filters.stipendMin > 0 || filters.stipendMax < 50000
      ? filters.stipendMax
      : undefined,
  departments: filters.categories,
  postedDate: filters.postedDate === "any" ? undefined : filters.postedDate,
  sort: sort === "latest" ? undefined : sort,
});

const buildQuery = (filters, keyword, sort, cursor = "", language = "en") => {
  const query = new URLSearchParams({
    jobType: "internship",
    limit: "20",
    sort,
    language,
  });
  const values = serialize(filters, keyword, sort);
  Object.entries(values).forEach(([key, value]) => {
    if (value === undefined || value === "") return;
    if (key === "stipendMin") query.set("salaryMin", String(value));
    else if (key === "stipendMax") query.set("salaryMax", String(value));
    else query.set(key, Array.isArray(value) ? value.join(",") : String(value));
  });
  if (cursor) query.set("cursor", cursor);
  return query;
};

function Autocomplete({
  icon: Icon,
  value,
  onChange,
  options,
  placeholder,
  showOnFocus = false,
  useLabel = false,
  className = "",
}) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const search = value.trim().toLowerCase();
  const suggestions = options
    .filter(
      (option) =>
        (showOnFocus || search) &&
        (option.label.toLowerCase().includes(search) || translateOpportunityText(option.label, language).toLowerCase().includes(search))
    )
    .slice(0, 7);

  useEffect(() => {
    const close = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={root} className={`relative min-w-0 ${className}`}>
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
          autoComplete="off"
          className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-gray-400"
        />
      </label>
      {open && (showOnFocus || search) && (
        <div className="absolute left-0 right-0 top-full z-[80] mt-2 max-h-60 overflow-y-auto rounded-xl border border-orange-100 bg-white p-1.5 shadow-xl">
          {suggestions.map((option) => (
            <button
              key={option.value}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(useLabel ? option.label : option.value);
                setOpen(false);
              }}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-orange-50 hover:text-[#F97316]"
            >
              {translateOpportunityText(option.label, language)}
            </button>
          ))}
          {!suggestions.length && search && (
            <p className="px-3 py-3 text-center text-xs text-gray-400">
              {t("noResultsFound")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function InternshipCardActions({ internship }) {
  const { t, localeHref } = useLanguage();
  const {
    authPrompt,
    busy,
    dismissAuthPrompt,
    saved,
    toggleSaved,
  } = useJobActions(internship.id, {
    callbackUrl: localeHref(`/internships/${internship.slug}`),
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
        aria-label={t(saved ? "removeSavedInternship" : "saveInternship")}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] hover:bg-orange-50"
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

export default function InternshipsPage({ initialData = null, landingTitle = "", landingDescription = "" }) {
  const { t, language, localeHref } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [filters, setFilters] = useState(cloneDefaults);
  const [keyword, setKeyword] = useState("");
  const [heroLocation, setHeroLocation] = useState("");
  const [heroDuration, setHeroDuration] = useState("");
  const [sort, setSort] = useState("latest");
  const [internships, setInternships] = useState(initialData?.jobs || []);
  const [loading, setLoading] = useState(!initialData);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [nextCursor, setNextCursor] = useState(initialData?.pagination?.nextCursor || null);
  const [hasMore, setHasMore] = useState(Boolean(initialData?.pagination?.hasMore));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const initial = readRouteState(pathname);
      setFilters(initial.filters);
      setKeyword(initial.keyword);
      setHeroLocation(initial.filters.locations[0] || "");
      setHeroDuration(
        INTERNSHIP_DURATION_OPTIONS.find(
          (item) => item.value === initial.filters.durationBands[0]
        )?.label || ""
      );
      setSort(initial.sort);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  const updateUrl = (nextFilters, nextKeyword = keyword, nextSort = sort) => {
    const values = serialize(nextFilters, nextKeyword, nextSort);
    const active = Object.values(values).some((value) =>
      Array.isArray(value) ? value.length : Boolean(value)
    );
    router.replace(
      localeHref(active ? buildInternshipFilterPath(values) : "/internships"),
      { scroll: false }
    );
  };

  const applyFilters = (next) => {
    setFilters(next);
    updateUrl(next);
  };

  const clearFilters = (commit = true) => {
    const cleared = cloneDefaults();
    if (commit) {
      setFilters(cleared);
      setKeyword("");
      setHeroLocation("");
      setHeroDuration("");
      router.replace(localeHref("/internships"), { scroll: false });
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
      apiFetch(`/jobs?${buildQuery(filters, keyword, sort, "", language)}`, {
        cache: "default",
        signal: controller.signal,
      })
        .then(async (response) => {
          const result = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(result.message || t("internshipsLoadError"));
          }
          return result;
        })
        .then((result) => {
          setInternships(result.data?.jobs || []);
          setNextCursor(result.data?.pagination?.nextCursor || null);
          setHasMore(Boolean(result.data?.pagination?.hasMore));
        })
        .catch((requestError) => {
          if (requestError.name === "AbortError") return;
          setError(
            getUserSafeErrorMessage(
              requestError,
              t("internshipsLoadError")
            )
          );
          setInternships([]);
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

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const response = await apiFetch(
        `/jobs?${buildQuery(filters, keyword, sort, nextCursor, language)}`,
        { cache: "default" }
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message);
      setInternships((current) => {
        const ids = new Set(current.map((item) => item.id));
        return [
          ...current,
          ...(result.data?.jobs || []).filter((item) => !ids.has(item.id)),
        ];
      });
      setNextCursor(result.data?.pagination?.nextCursor || null);
      setHasMore(Boolean(result.data?.pagination?.hasMore));
    } catch (requestError) {
      setError(
        getUserSafeErrorMessage(
          requestError,
          t("loadMoreInternshipsError")
        )
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const runSearch = () => {
    const duration = INTERNSHIP_DURATION_OPTIONS.find(
      (item) =>
        item.value === heroDuration ||
        item.label.toLowerCase() === heroDuration.trim().toLowerCase()
    );
    const next = {
      ...filters,
      locations: heroLocation ? [heroLocation] : [],
      durationBands: duration ? [duration.value] : [],
    };
    setFilters(next);
    updateUrl(next, keyword);
  };

  const activeCount = useMemo(
    () =>
      filters.durationBands.length +
      filters.locations.length +
      filters.categories.length +
      (filters.stipendMin > 0 || filters.stipendMax < 50000 ? 1 : 0) +
      (filters.postedDate !== "any" ? 1 : 0),
    [filters]
  );

  const discoveryLinks = [
    ["Internships in Delhi", buildInternshipFilterPath({ location: "Delhi" })],
    ["Internships in Mumbai", buildInternshipFilterPath({ location: "Mumbai" })],
    ["Internships in Bengaluru", buildInternshipFilterPath({ location: "Bengaluru" })],
    ["Cook Trainee Internships", buildInternshipFilterPath({ keyword: "Cook Trainee" })],
    ["Kitchen Operations Internships", buildInternshipFilterPath({ keyword: "Kitchen Operations Intern" })],
    ["Bakery Internships", buildInternshipFilterPath({ keyword: "Bakery & Pastry Intern" })],
    ["1 Month Internships", buildInternshipFilterPath({ durationBands: "1" })],
    ["2-3 Month Internships", buildInternshipFilterPath({ durationBands: "2-3" })],
  ];

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F6FBFF] pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0">
      <section className="border-b border-orange-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <div>
              <h1 className="heading-font text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
                {landingTitle || t("findRightInternship")}
              </h1>
              <p className="mt-1 text-xs leading-5 text-gray-500 sm:text-sm">
                {landingDescription || t("internshipsHeroDescription")}
              </p>
              <div className="mt-3">
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-[1fr_220px_180px_130px]">
                  <Autocomplete
                    icon={Search}
                    value={keyword}
                    onChange={setKeyword}
                    options={INTERNSHIP_PROFILE_OPTIONS}
                    placeholder={t("internshipProfileKeyword")}
                    className="col-span-2 lg:col-span-1"
                  />
                  <Autocomplete
                    icon={MapPin}
                    value={heroLocation}
                    onChange={setHeroLocation}
                    options={LOCATION_OPTIONS}
                    placeholder={t("locationShort")}
                  />
                  <Autocomplete
                    icon={CalendarDays}
                    value={heroDuration}
                    onChange={setHeroDuration}
                    options={INTERNSHIP_DURATION_OPTIONS}
                    placeholder={t("duration")}
                    showOnFocus
                    useLabel
                  />
                  <button
                    type="button"
                    onClick={runSearch}
                    className="col-span-2 min-h-11 rounded-xl bg-[#F97316] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600 lg:col-span-1"
                  >
                    {t("search")}
                  </button>
                </div>
              </div>
              <div className="mt-3 flex w-full min-w-0 max-w-full gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
                {[
                  ["Kitchen Internships", "kitchen_operations"],
                  ["Hotel Internships", "hotel_operations"],
                  ["Bakery Internships", "bakery_pastry"],
                  ["F&B Internships", "fb_service"],
                ].map(([label, department]) => (
                  <Link
                    key={department}
                    href={localeHref(buildInternshipFilterPath({
                      departments: [department],
                    }))}
                    className="inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-orange-100 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-orange-50 hover:text-[#F97316] sm:text-sm"
                  >
                    {translateOpportunityText(label, language)}
                  </Link>
                ))}
              </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl min-w-0 gap-5 px-4 py-3 sm:px-6 sm:py-7 lg:grid-cols-[310px_minmax(0,1fr)] lg:gap-6 lg:px-8 lg:py-8">
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-5">
            <InternshipFilterSidebar
              filters={filters}
              onChange={applyFilters}
              onClear={() => clearFilters(true)}
            />
            <div className="rounded-[28px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-5 shadow-sm">
              <GraduationCap size={24} className="text-[#F97316]" />
              <h3 className="mt-4 heading-font text-lg font-bold text-[#1F2937]">
                {t("improveSelectionChances")}
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {t("completeProfileResumeBeforeApplying")}
              </p>
              <Link
                href={localeHref("/candidate/profile")}
                className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white"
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
                    ? t("loadingInternships")
                    : t("internshipsLoaded", { count: `${internships.length}${hasMore ? "+" : ""}` })}
                </h2>
              </div>
              <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:justify-end sm:gap-3">
                <SaveSearchButton
                  name={landingTitle || (keyword.trim() ? `${keyword.trim()} ${t("internships")}` : t("latestInternshipsSearch"))}
                  className="col-span-2 sm:col-span-1"
                />
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm font-semibold text-[#F97316] lg:hidden"
                >
                  <Filter size={17} />
                  {t("filters")}
                  {activeCount > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#F97316] px-1 text-[10px] text-white">
                      {activeCount}
                    </span>
                  )}
                </button>
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    updateUrl(filters, keyword, event.target.value);
                  }}
                  aria-label={t("sortLatest")}
                  className="min-h-11 min-w-0 max-w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-2.5 py-2 text-sm text-gray-600 outline-none sm:px-4"
                >
                  <option value="latest">{t("latestShort")}</option>
                  <option value="salary_high_to_low">{t("highestStipend")}</option>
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
                title={t("loadingInternships")}
                description={t("findingMatchingInternships")}
                className="hidden rounded-3xl border border-orange-100 bg-white shadow-sm lg:block"
              />
            </>
          )}

          {!loading && error && (
            <StateMessage
              type="error"
              title={t("internshipsLoadError")}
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

          {!loading && !error && !internships.length && (
            <StateMessage
              type="empty"
              title={t("noInternshipsMatch")}
              description={t("broaderInternshipSearch")}
              className="rounded-2xl border border-orange-100 bg-white px-4 py-6 shadow-sm sm:py-8"
              action={activeCount > 0 ? (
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

          {!loading && !error && internships.map((internship) => (
            <Link
              key={internship.id}
              href={localeHref(`/internships/${internship.slug}`)}
              className="group block rounded-2xl border border-orange-100 bg-white p-4 shadow-sm transition-all hover:border-orange-200 hover:shadow-[0_14px_35px_rgba(249,115,22,0.1)] sm:rounded-[26px] sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-orange-100 bg-orange-50 sm:h-16 sm:w-16 sm:rounded-2xl">
                    <CompanyLogo src={internship.logo} name={internship.company} sizes="64px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="mb-1.5 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700 sm:mb-2 sm:px-2.5 sm:py-1 sm:text-[11px]">
                      {t("internship")}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <h3 className="heading-font line-clamp-2 text-base font-bold text-[#1F2937] group-hover:text-[#F97316] sm:text-xl">
                        {translateOpportunityText(internship.title, language)}
                      </h3>
                      {internship.certificateProvided && (
                        <span className="hidden rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 sm:inline-flex">
                          {t("certificate")}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-gray-600">
                      {internship.company}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500 sm:mt-3 sm:gap-4 sm:text-sm">
                      <span className="hidden items-center gap-1 sm:inline-flex">
                        <MapPin size={15} />
                        {translateOpportunityText(internship.location, language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={15} />
                        {translateOpportunityText(internship.duration || "Flexible duration", language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={15} />
                        {translateOpportunityText(internship.posted, language)}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-[#1F2937] sm:mt-4 sm:text-base">
                      {translateOpportunityText(internship.salary, language)}
                    </p>
                    <div className="mt-4 hidden flex-wrap gap-2 sm:flex">
                      {internship.tags?.map((tag) => (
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
                  <InternshipCardActions internship={internship} />
                </div>
              </div>
            </Link>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-xl border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
              >
                {loadingMore ? t("loading") : t("loadMoreInternships")}
              </button>
            </div>
          )}
        </div>
      </section>

      <InternshipMobileFilterDrawer
        open={mobileOpen}
        filters={filters}
        onClose={() => setMobileOpen(false)}
        onClear={clearFilters}
        onApply={(next) => {
          applyFilters(next);
          setMobileOpen(false);
        }}
      />
      <nav aria-label="Popular internship searches" className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8"><h2 className="text-sm font-black text-slate-800">Popular internship searches</h2><div className="mt-3 flex flex-wrap gap-2">{discoveryLinks.map(([label, href]) => <Link key={href} href={localeHref(href)} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-orange-300 hover:text-orange-700">{label}</Link>)}</div></nav>
    </main>
  );
}
