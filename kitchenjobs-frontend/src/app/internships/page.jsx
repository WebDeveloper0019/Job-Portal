"use client";

import Image from "next/image";
import Link from "next/link";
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
    params.get("prettyPath") || pathname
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

const buildQuery = (filters, keyword, sort, cursor = "") => {
  const query = new URLSearchParams({
    jobType: "internship",
    limit: "20",
    sort,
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
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const search = value.trim().toLowerCase();
  const suggestions = options
    .filter(
      (option) =>
        (showOnFocus || search) &&
        option.label.toLowerCase().includes(search)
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
              {option.label}
            </button>
          ))}
          {!suggestions.length && search && (
            <p className="px-3 py-3 text-center text-xs text-gray-400">
              No results found
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function InternshipCardActions({ internship }) {
  const {
    authPrompt,
    busy,
    dismissAuthPrompt,
    saved,
    toggleSaved,
  } = useJobActions(internship.id, {
    callbackUrl: `/internships/${internship.slug}`,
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
        aria-label={saved ? "Remove saved internship" : "Save internship"}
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
      active ? buildInternshipFilterPath(values) : "/internships",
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
      router.replace("/internships", { scroll: false });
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
      apiFetch(`/jobs?${buildQuery(filters, keyword, sort)}`, {
        cache: "default",
        signal: controller.signal,
      })
        .then(async (response) => {
          const result = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(result.message || "Unable to load internships.");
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
              "Unable to load internships. Please try again."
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
  }, [filters, keyword, ready, requestKey, sort]);

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const response = await apiFetch(
        `/jobs?${buildQuery(filters, keyword, sort, nextCursor)}`,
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
          "Unable to load more internships. Please try again."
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
    <main className="min-h-screen overflow-x-hidden bg-[#F6FBFF]">
      <section className="border-b border-orange-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="relative overflow-visible rounded-[34px] border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50 p-6 shadow-sm lg:p-8">
            <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
                <Sparkles size={15} />
                Hospitality Internship Search
              </div>
              <h1 className="mt-4 heading-font text-3xl font-bold tracking-tight text-[#1F2937] lg:text-4xl">
                Launch your hospitality career
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                Discover paid, mentor-led kitchen, cloud kitchen, bakery, QSR and restaurant
                internships from trusted hospitality employers.
              </p>
              <div className="mt-7 rounded-[24px] border border-orange-100 bg-white p-3 shadow-[0_18px_45px_rgba(249,115,22,0.08)]">
                <div className="grid gap-3 lg:grid-cols-[1fr_220px_180px_130px]">
                  <Autocomplete
                    icon={Search}
                    value={keyword}
                    onChange={setKeyword}
                    options={INTERNSHIP_PROFILE_OPTIONS}
                    placeholder="Internship profile or keyword"
                  />
                  <Autocomplete
                    icon={MapPin}
                    value={heroLocation}
                    onChange={setHeroLocation}
                    options={LOCATION_OPTIONS}
                    placeholder="Search location"
                  />
                  <Autocomplete
                    icon={CalendarDays}
                    value={heroDuration}
                    onChange={setHeroDuration}
                    options={INTERNSHIP_DURATION_OPTIONS}
                    placeholder="Duration"
                    showOnFocus
                    useLabel
                  />
                  <button
                    type="button"
                    onClick={runSearch}
                    className="rounded-2xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
                  >
                    Search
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
                    href={buildInternshipFilterPath({
                      departments: [department],
                    })}
                    className="rounded-full border border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-orange-50 hover:text-[#F97316]"
                  >
                    {label}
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
                Improve your selection chances
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                Complete your candidate profile and upload a current resume
                before applying.
              </p>
              <Link
                href="/candidate/profile"
                className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white"
              >
                Complete Profile
              </Link>
            </div>
          </div>
        </aside>

        <div className="space-y-5">
          <div className="rounded-[26px] border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                  Recommended internships
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {loading
                    ? "Loading internships..."
                    : `${internships.length}${hasMore ? "+" : ""} internships loaded`}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-semibold text-[#F97316] lg:hidden"
                >
                  <Filter size={17} />
                  Filters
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
                  className="rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 py-2.5 text-sm text-gray-600 outline-none"
                >
                  <option value="latest">Sort by: Latest</option>
                  <option value="salary_high_to_low">Highest Stipend</option>
                  <option value="most_relevant">Most Relevant</option>
                </select>
              </div>
            </div>
          </div>

          {loading && (
            <StateMessage
              type="loading"
              title="Loading internships"
              description="Finding current hospitality internships from verified employers."
            />
          )}

          {!loading && error && (
            <StateMessage
              type="error"
              title="Internships could not be loaded"
              description={error}
              action={
                <button
                  type="button"
                  onClick={() => setRequestKey((current) => current + 1)}
                  className="kj-button-primary"
                >
                  Try again
                </button>
              }
            />
          )}

          {!loading && !error && !internships.length && (
            <StateMessage
              type="empty"
              title="No internships match your search"
              description="Try removing a few filters or searching for broader categories like kitchen cleaning, dishwashing, bakery, stewarding, QSR or hotel."
              action={
                <button
                  type="button"
                  onClick={() => clearFilters(true)}
                  className="kj-button-secondary"
                >
                  Clear filters
                </button>
              }
            />
          )}

          {!loading && !error && internships.map((internship) => (
            <Link
              key={internship.id}
              href={`/internships/${internship.slug}`}
              className="group block rounded-[30px] border border-orange-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_20px_55px_rgba(249,115,22,0.12)]"
            >
              <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={internship.logo}
                      alt={internship.company}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="heading-font text-xl font-bold text-[#1F2937] group-hover:text-[#F97316]">
                        {internship.title}
                      </h3>
                      {internship.certificateProvided && (
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                          Certificate
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-gray-600">
                      {internship.company}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={15} />
                        {internship.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={15} />
                        {internship.duration || "Flexible duration"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={15} />
                        {internship.posted}
                      </span>
                    </div>
                    <p className="mt-4 font-bold text-[#1F2937]">
                      {internship.salary}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {internship.tags?.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[#F6FBFF] px-3 py-1.5 text-xs font-semibold text-gray-500"
                        >
                          {tag}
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
                {loadingMore ? "Loading..." : "Load More Internships"}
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
