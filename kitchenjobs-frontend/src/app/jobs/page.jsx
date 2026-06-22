"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  Clock3,
  Filter,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { useJobActions } from "@/hooks/useJobActions";
import {
  buildJobFilterPath,
  parseJobFilterPath,
} from "@/lib/jobFilterUrl";

const fallbackJobs = [
  {
    title: "Sous Chef",
    company: "Taj Hotels",
    location: "Delhi",
    salary: "₹35k - ₹50k/month",
    experience: "2-4 years",
    type: "Full Time",
    posted: "2 days ago",
    rating: "4.2",
    reviews: "8.5k reviews",
    logo: "/images/dashboard/company-logo1.svg",
    tags: ["Luxury Hotel", "Fine Dining", "Immediate Joining"],
  },
  {
    title: "Commis Chef",
    company: "The Grand Kitchen",
    location: "Gurugram",
    salary: "₹18k - ₹25k/month",
    experience: "0-2 years",
    type: "Full Time",
    posted: "1 day ago",
    rating: "4.1",
    reviews: "2.4k reviews",
    logo: "/images/dashboard/company-logo1.svg",
    tags: ["Kitchen Operations", "Freshers", "Training Provided"],
  },
  {
    title: "Bakery Assistant",
    company: "Fresh Oven Cafe",
    location: "Noida",
    salary: "₹12k - ₹18k/month",
    experience: "Fresher",
    type: "Full Time",
    posted: "3 days ago",
    rating: "3.9",
    reviews: "980 reviews",
    logo: "/images/dashboard/company-logo1.svg",
    tags: ["Bakery", "Cafe", "Morning Shift"],
  },
  {
    title: "Tandoor Chef",
    company: "Royal Spice Kitchen",
    location: "Delhi",
    salary: "₹25k - ₹38k/month",
    experience: "1-3 years",
    type: "Full Time",
    posted: "Today",
    rating: "4.0",
    reviews: "1.1k reviews",
    logo: "/images/dashboard/company-logo1.svg",
    tags: ["Indian Cuisine", "Tandoor", "Urgent Hiring"],
  },
];

const filters = [
  {
    title: "Job Type",
    items: ["Full Time", "Part Time", "Contract", "Internship"],
  },
  {
    title: "Experience",
    items: ["Fresher", "1-2 Years", "3-5 Years", "5+ Years"],
  },
  {
    title: "Monthly Salary",
    items: ["₹10k+", "₹20k+", "₹30k+", "₹50k+"],
  },
  {
    title: "Location",
    items: ["Delhi", "Gurugram", "Noida", "Mumbai", "Bengaluru", "Goa"],
  },
  {
    title: "Hospitality Category",
    items: ["Chef", "Bakery", "Kitchen Staff", "Hotel", "Restaurant", "Barista"],
  },
];

const filterMappings = {
  "Full Time": ["jobType", "full_time"],
  "Part Time": ["jobType", "part_time"],
  Contract: ["jobType", "contract"],
  Internship: ["jobType", "internship"],
  Fresher: ["experience", "fresher"],
  "1-2 Years": ["experienceRange", "1-2"],
  "3-5 Years": ["experienceRange", "3-5"],
  "5+ Years": ["experienceRange", "5+"],
  "₹10k+": ["salaryMin", "10000"],
  "₹20k+": ["salaryMin", "20000"],
  "₹30k+": ["salaryMin", "30000"],
  "₹50k+": ["salaryMin", "50000"],
  Delhi: ["location", "Delhi"],
  Gurugram: ["location", "Gurugram"],
  Noida: ["location", "Noida"],
  Mumbai: ["location", "Mumbai"],
  Bengaluru: ["location", "Bengaluru"],
  Goa: ["location", "Goa"],
  Chef: ["category", "chef"],
  Bakery: ["category", "bakery"],
  "Kitchen Staff": ["category", "kitchen_staff"],
  Hotel: ["category", "hotel"],
  Restaurant: ["category", "restaurant"],
  Barista: ["category", "barista"],
};

const searchKeys = [
  "keyword",
  "location",
  "experience",
  "experienceMin",
  "experienceMax",
  "jobType",
  "category",
  "workMode",
  "salaryMin",
  "sort",
];

const getUrlState = () => {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const prettyFilters = parseJobFilterPath(window.location.pathname);
  const queryFilters = Object.fromEntries(
    searchKeys
      .filter((key) => params.get(key))
      .map((key) => [key, params.get(key)])
  );
  const filters =
    Object.keys(prettyFilters).length > 0 ? prettyFilters : queryFilters;
  const activeFilters = [];

  Object.entries(filterMappings).forEach(([label, [key, value]]) => {
    if (key === "experienceRange") {
      const min = filters.experienceMin;
      const max = filters.experienceMax;
      if (
        (value === "1-2" && min === "1" && max === "2") ||
        (value === "3-5" && min === "3" && max === "5") ||
        (value === "5+" && min === "5" && !max)
      ) {
        activeFilters.push(label);
      }
      return;
    }

    if (filters[key] === value) activeFilters.push(label);
  });

  const experience =
    filters.experience === "fresher"
      ? "Fresher"
      : filters.experienceMin === "1" &&
        filters.experienceMax === "2"
      ? "1-2 Years"
      : filters.experienceMin === "3" &&
        filters.experienceMax === "5"
      ? "3-5 Years"
      : "";

  return {
    activeFilters,
    experience,
    keyword: filters.keyword || "",
    location: filters.location || "",
    search: Object.fromEntries(
      searchKeys
        .filter((key) => key !== "sort" && filters[key])
        .map((key) => [key, filters[key]])
    ),
    sort: filters.sort || "latest",
  };
};

function SaveJobButton({ job }) {
  const { saved, busy, toggleSaved } = useJobActions(job.id);

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleSaved();
      }}
      disabled={busy === "save"}
      className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] transition hover:bg-orange-50"
      aria-label={saved ? "Remove saved job" : "Save job"}
    >
      <Bookmark size={18} className={saved ? "fill-current" : ""} />
    </button>
  );
}

export default function JobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [experience, setExperience] = useState("");
  const [sort, setSort] = useState("latest");
  const [activeFilters, setActiveFilters] = useState([]);
  const [search, setSearch] = useState({});

  const updateShareableUrl = (nextSearch, nextFilters, nextSort = sort) => {
    const filtersForUrl = { ...nextSearch };

    nextFilters.forEach((filter) => {
      const mapping = filterMappings[filter];
      if (!mapping) return;
      const [key, value] = mapping;

      if (key === "experienceRange") {
        const [min, max] = value.split("-");
        delete filtersForUrl.experience;
        filtersForUrl.experienceMin = min;
        if (max) filtersForUrl.experienceMax = max;
        else delete filtersForUrl.experienceMax;
        return;
      }

      filtersForUrl[key] = value;
    });

    if (nextSort && nextSort !== "latest") filtersForUrl.sort = nextSort;
    else delete filtersForUrl.sort;

    const hasFilters = Object.values(filtersForUrl).some(Boolean);
    router.replace(
      hasFilters ? buildJobFilterPath(filtersForUrl) : "/jobs",
      { scroll: false }
    );
  };

  useEffect(() => {
    const urlState = getUrlState();
    if (!urlState) return;

    const timer = setTimeout(() => {
      setKeyword(urlState.keyword);
      setLocation(urlState.location);
      setExperience(urlState.experience);
      setSort(urlState.sort);
      setActiveFilters(urlState.activeFilters);
      setSearch(urlState.search);
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const query = new URLSearchParams({ limit: "20", sort });
    Object.entries(search).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });

    activeFilters.forEach((filter) => {
      const mapping = filterMappings[filter];
      if (!mapping) return;
      const [key, value] = mapping;
      if (key === "experienceRange") {
        const [min, max] = value.split("-");
        query.delete("experience");
        query.set("experienceMin", min);
        if (max) query.set("experienceMax", max);
        else query.delete("experienceMax");
        return;
      }
      query.set(key, value);
    });

    let mounted = true;
    apiFetch(`/jobs?${query.toString()}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Unable to load jobs.");
        return result;
      })
      .then((result) => {
        if (!mounted) return;
        setJobs(result.data?.jobs || []);
        setTotalJobs(result.data?.pagination?.total || 0);
      })
      .catch((requestError) => {
        if (!mounted) return;
        setError(requestError.message);
        setJobs(fallbackJobs);
        setTotalJobs(fallbackJobs.length);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [activeFilters, search, sort]);

  const handleSearch = () => {
    const nextSearch = { keyword, location };
    if (experience === "Fresher") nextSearch.experience = "fresher";
    if (experience === "1-2 Years") {
      nextSearch.experienceMin = "1";
      nextSearch.experienceMax = "2";
    }
    if (experience === "3-5 Years") {
      nextSearch.experienceMin = "3";
      nextSearch.experienceMax = "5";
    }
    setSearch(nextSearch);
    updateShareableUrl(nextSearch, activeFilters);
  };

  const toggleFilter = (item) => {
    setActiveFilters((current) => {
      const nextFilters = current.includes(item)
        ? current.filter((filter) => filter !== item)
        : [...current, item];
      updateShareableUrl(search, nextFilters);
      return nextFilters;
    });
  };

  const clearFilters = () => {
    setActiveFilters([]);
    setKeyword("");
    setLocation("");
    setExperience("");
    setSearch({});
    router.replace("/jobs", { scroll: false });
  };

  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      {/* Search Hero */}
      <section className="border-b border-orange-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[34px] border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50 p-6 shadow-sm lg:p-8">
            <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />

            <div className="relative z-10">
              <div className="inline-flex body-font items-center gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
                <Sparkles size={15} />
                Hospitality Job Search
              </div>

              <h1 className="mt-4 heading-font text-3xl font-bold tracking-tight text-[#1F2937] lg:text-4xl">
                Find the right kitchen & hospitality job
              </h1>

              <p className="mt-2 max-w-2xl text-sm body-font leading-6 text-gray-500">
                Search chef, hotel, restaurant, bakery, cafe and cloud kitchen
                jobs from trusted employers.
              </p>

              <div className="mt-7 rounded-[24px] border border-orange-100 bg-white p-3 shadow-[0_18px_45px_rgba(249,115,22,0.08)]">
                <div className="grid gap-3 lg:grid-cols-[1fr_220px_180px_130px]">
                  <div className="flex items-center rounded-2xl bg-[#FFFCFA] px-4 py-3">
                    <Search size={18} className="mr-3 text-gray-400" />
                    <input
                      type="text"
                      value={keyword}
                      onChange={(event) => setKeyword(event.target.value)}
                      placeholder="Job title, company or keyword"
                      className="w-full bg-transparent body-font text-sm outline-none placeholder:text-gray-400"
                    />
                  </div>

                  <div className="flex items-center rounded-2xl bg-[#FFFCFA] px-4 py-3">
                    <MapPin size={18} className="mr-3 text-gray-400" />
                    <select
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      className="w-full bg-transparent body-font text-sm text-gray-600 outline-none"
                    >
                      <option value="">All Locations</option>
                      <option>Delhi</option>
                      <option>Mumbai</option>
                      <option>Bengaluru</option>
                      <option>Gurugram</option>
                      <option>Noida</option>
                    </select>
                  </div>

                  <div className="flex items-center rounded-2xl bg-[#FFFCFA] px-4 py-3">
                    <BriefcaseBusiness size={18} className="mr-3 text-gray-400" />
                    <select
                      value={experience}
                      onChange={(event) => setExperience(event.target.value)}
                      className="w-full bg-transparent body-font text-sm text-gray-600 outline-none"
                    >
                      <option value="">Experience</option>
                      <option>Fresher</option>
                      <option>1-2 Years</option>
                      <option>3-5 Years</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleSearch}
                    className="rounded-2xl heading-font bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
                  >
                    Search
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  ["Chef Jobs", "chef"],
                  ["Hotel Jobs", "hotel"],
                  ["Restaurant Jobs", "restaurant"],
                  ["Bakery Jobs", "bakery"],
                ].map(([item, category]) => (
                    <Link
                      key={item}
                      href={`/jobs/${category}-jobs`}
                      className="rounded-full border body-font border-orange-100 bg-white px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
                    >
                      {item}
                    </Link>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[300px_1fr] lg:px-8">
        {/* Filters */}
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-5">
            <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="heading-font text-lg font-bold text-[#1F2937]">
                    Filters
                  </h2>
                  <p className="mt-1 text-xs body-font text-gray-500">
                    Refine your job search
                  </p>
                </div>

                <SlidersHorizontal size={19} className="text-[#F97316]" />
              </div>

              <div className="mb-5 flex flex-wrap gap-2">
                {activeFilters.map((filter) => (
                  <button
                    type="button"
                    onClick={() => toggleFilter(filter)}
                    key={filter}
                    className="inline-flex body-font items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#F97316]"
                  >
                    {filter}
                    <X size={13} />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={clearFilters}
                className="mb-5 w-full heading-font rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
              >
                Clear All Filters
              </button>

              <div className="divide-y divide-orange-100">
                {filters.map((filter) => (
                  <div key={filter.title} className="py-5 first:pt-0 last:pb-0">
                    <button className="mb-4 flex w-full items-center justify-between text-left">
                      <span className="text-sm heading-font font-bold text-[#1F2937]">
                        {filter.title}
                      </span>
                      <ChevronDown size={16} className="text-gray-400" />
                    </button>

                    <div className="space-y-3">
                      {filter.items.map((item) => (
                        <label
                          key={item}
                          className="flex cursor-pointer body-font items-center justify-between gap-3 text-sm text-gray-600"
                        >
                          <span className="flex items-center  gap-2">
                            <input
                              type="checkbox"
                              checked={activeFilters.includes(item)}
                              onChange={() => toggleFilter(item)}
                              className="h-4 w-4 rounded border-orange-200 accent-[#F97316]"
                            />
                            {item}
                          </span>

                          <span className="text-xs  text-gray-400">
                            {totalJobs}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-5 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#F97316] shadow-sm">
                <Building2 size={22} />
              </div>

              <h3 className="mt-4 heading-font text-lg font-bold text-[#1F2937]">
                Get noticed faster
              </h3>

              <p className="mt-2 text-sm leading-6 body-font text-gray-500">
                Complete your profile and upload your resume to appear higher in
                recruiter searches.
              </p>

              <Link
                href="/candidate/profile"
                className="mt-5 inline-flex w-full items-center  heading-font justify-center rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
              >
                Complete Profile
              </Link>
            </div>
          </div>
        </aside>

        {/* Jobs */}
        <div className="space-y-5">
          {/* Mobile Filter + Count */}
          <div className="rounded-[26px] border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                  Recommended jobs
                </h2>
                <p className="mt-1 text-sm body-font text-gray-500">
                  {loading
                    ? "Loading jobs..."
                    : `Showing ${jobs.length} of ${totalJobs || jobs.length} jobs matching your search`}
                </p>
              </div>

              <div className="flex gap-3">
                <button className="inline-flex  heading-font items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] lg:hidden">
                  <Filter size={17} />
                  Filters
                </button>

                <select
                  value={sort}
                  onChange={(event) => {
                    const nextSort = event.target.value;
                    setSort(nextSort);
                    updateShareableUrl(search, activeFilters, nextSort);
                  }}
                  className="rounded-xl  body-font border border-orange-100 bg-[#FFFCFA] px-4 py-2.5 text-sm text-gray-600 outline-none"
                >
                  <option value="latest">Sort by: Latest</option>
                  <option value="salary_high_to_low">Salary High to Low</option>
                  <option value="most_relevant">Most Relevant</option>
                </select>
              </div>
            </div>
          </div>

          {/* Job Cards */}
          {error && (
            <div className="rounded-[26px] border border-red-100 bg-red-50 p-5 text-sm text-red-600">
              {error}
            </div>
          )}

          {!loading && !error && jobs.length === 0 && (
            <div className="rounded-[30px] border border-orange-100 bg-white p-8 text-center text-sm text-gray-500">
              No jobs match your search.
            </div>
          )}

          {jobs.map((job) => (
            <Link
              key={job.id || `${job.title}-${job.company}`}
              href={`/jobs/${job.slug}`}
              className="group block rounded-[30px] border border-orange-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_20px_55px_rgba(249,115,22,0.12)]"
            >
              <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={job.logo}
                      alt={job.company}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="heading-font text-xl font-bold text-[#1F2937] group-hover:text-[#F97316]">
                        {job.title}
                      </h3>

                      <span className="rounded-full body-font bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316]">
                        {job.type}
                      </span>
                    </div>

                    <p className="mt-1 text-sm font-medium body-font  text-gray-600">
                      {job.company}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <span className="inline-flex body-font items-center gap-1">
                        <MapPin size={15} />
                        {job.location}
                      </span>

                      <span className="inline-flex body-font items-center gap-1">
                        <BriefcaseBusiness size={15} />
                        {job.experience}
                      </span>

                      <span className="inline-flex body-font items-center gap-1">
                        <Clock3 size={15} />
                        {job.posted}
                      </span>

                      <span className="inline-flex body-font items-center gap-1">
                        <Star
                          size={15}
                          className="fill-[#F97316] text-[#F97316]"
                        />
                        {job.rating} • {job.reviews}
                      </span>
                    </div>

                    <p className="mt-4 text-base body-font font-bold text-[#1F2937]">
                      {job.salary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {job.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[#F6FBFF] body-font px-3 py-1.5 text-xs font-semibold text-gray-500"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 xl:flex-col xl:items-end">
                  {job.id ? <SaveJobButton job={job} /> : (
                    <button className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] transition hover:bg-orange-50">
                      <Bookmark size={18} />
                    </button>
                  )}

                  <span className="inline-flex h-11 heading-font items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition group-hover:bg-orange-600">
                    Apply Now
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
