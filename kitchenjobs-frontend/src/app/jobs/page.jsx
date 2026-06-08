import Image from "next/image";
import Link from "next/link";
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

const jobs = [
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

const activeFilters = ["Delhi NCR", "Full Time", "Chef"];

export default function JobsPage() {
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
                      placeholder="Job title, company or keyword"
                      className="w-full bg-transparent body-font text-sm outline-none placeholder:text-gray-400"
                    />
                  </div>

                  <div className="flex items-center rounded-2xl bg-[#FFFCFA] px-4 py-3">
                    <MapPin size={18} className="mr-3 text-gray-400" />
                    <select className="w-full bg-transparent body-font text-sm text-gray-600 outline-none">
                      <option>All Locations</option>
                      <option>Delhi NCR</option>
                      <option>Mumbai</option>
                      <option>Bengaluru</option>
                    </select>
                  </div>

                  <div className="flex items-center rounded-2xl bg-[#FFFCFA] px-4 py-3">
                    <BriefcaseBusiness size={18} className="mr-3 text-gray-400" />
                    <select className="w-full bg-transparent body-font text-sm text-gray-600 outline-none">
                      <option>Experience</option>
                      <option>Fresher</option>
                      <option>1-2 Years</option>
                      <option>3-5 Years</option>
                    </select>
                  </div>

                  <button className="rounded-2xl heading-font bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600">
                    Search
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {["Chef Jobs", "Hotel Jobs", "Restaurant Jobs", "Bakery Jobs"].map(
                  (item) => (
                    <Link
                      key={item}
                      href="/jobs"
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
                  <span
                    key={filter}
                    className="inline-flex body-font items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#F97316]"
                  >
                    {filter}
                    <X size={13} />
                  </span>
                ))}
              </div>

              <button className="mb-5 w-full heading-font rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50">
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
                              className="h-4 w-4 rounded border-orange-200 accent-[#F97316]"
                            />
                            {item}
                          </span>

                          <span className="text-xs  text-gray-400">
                            {Math.floor(Math.random() * 40) + 8}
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
                  Showing {jobs.length} jobs matching your search
                </p>
              </div>

              <div className="flex gap-3">
                <button className="inline-flex  heading-font items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] lg:hidden">
                  <Filter size={17} />
                  Filters
                </button>

                <select className="rounded-xl  body-font border border-orange-100 bg-[#FFFCFA] px-4 py-2.5 text-sm text-gray-600 outline-none">
                  <option>Sort by: Latest</option>
                  <option>Salary High to Low</option>
                  <option>Most Relevant</option>
                </select>
              </div>
            </div>
          </div>

          {/* Job Cards */}
          {jobs.map((job) => (
            <Link
              key={`${job.title}-${job.company}`}
              href="/jobs/sous-chef"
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
                  <button className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] transition hover:bg-orange-50">
                    <Bookmark size={18} />
                  </button>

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