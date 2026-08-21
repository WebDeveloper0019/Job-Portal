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
  Sparkles,
} from "lucide-react";
import InternshipFilterSidebar from "@/components/internships/InternshipFilterSidebar";
import InternshipMobileFilterDrawer from "@/components/internships/InternshipMobileFilterDrawer";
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
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { stripExperienceLocale } from "@/lib/candidateLocale";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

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
}) {
  const { t, language } = useCandidateLanguage();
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
    <div ref={root} className="relative min-w-0">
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
  const { t, localeHref } = useCandidateLanguage();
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

export default function InternshipsPage() {
  const { t, language, localeHref } = useCandidateLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [filters, setFilters] = useState(cloneDefaults);
  const [keyword, setKeyword] = useState("");
  const [heroLocation, setHeroLocation] = useState("");
  const [heroDuration, setHeroDuration] = useState("");
  const [sort, setSort] = useState("latest");
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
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

  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      <section className="border-b border-orange-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[34px] border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50 p-6 shadow-sm lg:p-8">
            <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
                <Sparkles size={15} />
                {t("internshipSearch")}
              </div>
              <h1 className="mt-4 heading-font text-3xl font-bold tracking-tight text-[#1F2937] lg:text-4xl">
                {t("findRightInternship")}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                {t("internshipsHeroDescription")}
              </p>
              <div className="mt-7 rounded-[24px] border border-orange-100 bg-white p-3 shadow-[0_18px_45px_rgba(249,115,22,0.08)]">
                <div className="grid gap-3 lg:grid-cols-[1fr_220px_180px_130px]">
                  <Autocomplete
                    icon={Search}
                    value={keyword}
                    onChange={setKeyword}
                    options={INTERNSHIP_PROFILE_OPTIONS}
                    placeholder={t("internshipProfileKeyword")}
                  />
                  <Autocomplete
                    icon={MapPin}
                    value={heroLocation}
                    onChange={setHeroLocation}
                    options={LOCATION_OPTIONS}
                    placeholder={t("searchLocation")}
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
                    className="rounded-2xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
                  >
                    {t("search")}
                  </button>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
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
                    className="rounded-full border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-orange-50 hover:text-[#F97316]"
                  >
                    {translateOpportunityText(label, language)}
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

        <div className="min-w-0 space-y-5">
          <div className="rounded-[26px] border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                  {t("recommendedInternships")}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {loading
                    ? t("loadingInternships")
                    : t("internshipsLoaded", { count: `${internships.length}${hasMore ? "+" : ""}` })}
                </p>
              </div>
              <div className="flex min-w-0 flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-semibold text-[#F97316] lg:hidden"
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
                  className="min-w-0 max-w-full flex-1 rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 py-2.5 text-sm text-gray-600 outline-none sm:flex-none"
                >
                  <option value="latest">{t("sortLatest")}</option>
                  <option value="salary_high_to_low">{t("highestStipend")}</option>
                  <option value="most_relevant">{t("mostRelevant")}</option>
                </select>
              </div>
            </div>
          </div>

          {loading && (
            <StateMessage
              type="loading"
              title={t("loadingInternships")}
              description={t("findingMatchingInternships")}
            />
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

          {!loading && !error && internships.map((internship) => (
            <Link
              key={internship.id}
              href={localeHref(`/internships/${internship.slug}`)}
              className="group block rounded-[30px] border border-orange-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_20px_55px_rgba(249,115,22,0.12)]"
            >
              <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <CompanyLogo src={internship.logo} name={internship.company} sizes="64px" />
                  </div>
                  <div>
                    <span className="mb-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-700">
                      {t("internship")}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="heading-font text-xl font-bold text-[#1F2937] group-hover:text-[#F97316]">
                        {translateOpportunityText(internship.title, language)}
                      </h3>
                      {internship.certificateProvided && (
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                          {t("certificate")}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-gray-600">
                      {internship.company}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1">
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
                    <p className="mt-4 font-bold text-[#1F2937]">
                      {translateOpportunityText(internship.salary, language)}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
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
                <div className="flex shrink-0 items-center gap-3 xl:items-end">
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
    </main>
  );
}
