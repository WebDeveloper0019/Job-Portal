import Image from "next/image";
import Link from "next/link";
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronDown,
  Clock3,
  Filter,
  GraduationCap,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from "lucide-react";

const internships = [
  {
    title: "Kitchen Intern",
    company: "Taj Hotels",
    location: "Delhi",
    stipend: "₹10k/month",
    duration: "3 Months",
    type: "Internship",
    posted: "2 days ago",
    rating: "4.2",
    reviews: "8.5k reviews",
    logo: "/images/dashboard/company-logo1.svg",
    tags: ["Hotel Kitchen", "Training", "Certificate"],
  },
  {
    title: "Food Production Intern",
    company: "The Grand Kitchen",
    location: "Gurugram",
    stipend: "₹8k - ₹12k/month",
    duration: "6 Months",
    type: "Internship",
    posted: "1 day ago",
    rating: "4.1",
    reviews: "2.4k reviews",
    logo: "/images/dashboard/company-logo1.svg",
    tags: ["Food Production", "Freshers", "Chef Training"],
  },
  {
    title: "Bakery Intern",
    company: "Fresh Oven Cafe",
    location: "Noida",
    stipend: "₹7k/month",
    duration: "3 Months",
    type: "Internship",
    posted: "3 days ago",
    rating: "3.9",
    reviews: "980 reviews",
    logo: "/images/dashboard/company-logo1.svg",
    tags: ["Bakery", "Pastry", "Morning Shift"],
  },
  {
    title: "Restaurant Operations Intern",
    company: "Royal Spice Kitchen",
    location: "Delhi",
    stipend: "₹9k/month",
    duration: "4 Months",
    type: "Internship",
    posted: "Today",
    rating: "4.0",
    reviews: "1.1k reviews",
    logo: "/images/dashboard/company-logo1.svg",
    tags: ["Operations", "Guest Handling", "Training Provided"],
  },
];

const filters = [
  {
    title: "Internship Type",
    items: [
      { label: "Full Time", count: 42 },
      { label: "Part Time", count: 18 },
      { label: "Work From Home", count: 12 },
      { label: "On-site", count: 56 },
    ],
  },
  {
    title: "Duration",
    items: [
      { label: "1 Month", count: 9 },
      { label: "2-3 Months", count: 31 },
      { label: "4-6 Months", count: 27 },
      { label: "6+ Months", count: 11 },
    ],
  },
  {
    title: "Monthly Stipend",
    items: [
      { label: "₹5k+", count: 45 },
      { label: "₹10k+", count: 26 },
      { label: "₹15k+", count: 13 },
      { label: "₹20k+", count: 7 },
    ],
  },
  {
    title: "Location",
    items: [
      { label: "Delhi", count: 24 },
      { label: "Gurugram", count: 18 },
      { label: "Noida", count: 16 },
      { label: "Mumbai", count: 14 },
      { label: "Bengaluru", count: 19 },
      { label: "Goa", count: 8 },
    ],
  },
  {
    title: "Category",
    items: [
      { label: "Kitchen Intern", count: 34 },
      { label: "Bakery Intern", count: 17 },
      { label: "Hotel Management", count: 22 },
      { label: "Restaurant Operations", count: 15 },
      { label: "Food Production", count: 26 },
    ],
  },
];

const activeFilters = ["Delhi NCR", "On-site", "Kitchen Intern"];

export default function InternshipsPage() {
  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      {/* Search Hero */}
      <section className="border-b border-orange-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[34px] border border-orange-100 bg-gradient-to-br from-white via-white to-orange-50 p-6 shadow-sm lg:p-8">
            <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />

            <div className="relative z-10">
              <div className="inline-flex items-center body-font gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
                <Sparkles size={15} />
                Hospitality Internship Search
              </div>

              <h1 className="mt-4 heading-font text-3xl font-bold tracking-tight text-[#1F2937] lg:text-4xl">
                Find hospitality internships
              </h1>

              <p className="mt-2 max-w-2xl body-font text-sm leading-6 text-gray-500">
                Explore kitchen, bakery, food production, hotel management and
                restaurant operations internships from trusted employers.
              </p>

              <div className="mt-7 rounded-[24px] border border-orange-100 bg-white p-3 shadow-[0_18px_45px_rgba(249,115,22,0.08)]">
                <div className="grid gap-3 lg:grid-cols-[1fr_220px_180px_130px]">
                  <div className="flex items-center rounded-2xl bg-[#FFFCFA] px-4 py-3">
                    <Search size={18} className="mr-3 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Internship title, company or keyword"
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
                    <CalendarDays size={18} className="mr-3 text-gray-400" />
                    <select className="w-full bg-transparent body-font text-sm text-gray-600 outline-none">
                      <option>Duration</option>
                      <option>1 Month</option>
                      <option>2-3 Months</option>
                      <option>4-6 Months</option>
                    </select>
                  </div>

                  <button className="rounded-2xl heading-font bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600">
                    Search
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  "Kitchen Internships",
                  "Hotel Internships",
                  "Bakery Internships",
                  "Food Production",
                ].map((item) => (
                  <Link
                    key={item}
                    href="/internships"
                    className="rounded-full border border-orange-100 body-font bg-white px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
                  >
                    {item}
                  </Link>
                ))}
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
                  <p className="mt-1 body-font body-font text-xs text-gray-500">
                    Refine internship results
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
                          key={item.label}
                          className="flex cursor-pointer body-font items-center justify-between gap-3 text-sm text-gray-600"
                        >
                          <span className="flex items-center  gap-2">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-orange-200 accent-[#F97316]"
                            />
                            {item.label}
                          </span>

                          <span className="text-xs  text-gray-400">
                            {item.count}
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
                <GraduationCap size={22} />
              </div>

              <h3 className="mt-4 heading-font text-lg font-bold text-[#1F2937]">
                Build your hospitality career
              </h3>

              <p className="mt-2 text-sm body-font leading-6 text-gray-500">
                Add your skills and resume to improve your chances of getting
                selected for internships.
              </p>

              <Link
                href="/candidate/profile"
                className="mt-5 inline-flex w-full heading-font items-center justify-center rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
              >
                Complete Profile
              </Link>
            </div>
          </div>
        </aside>

        {/* Internship Listings */}
        <div className="space-y-5">
          <div className="rounded-[26px] border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                  Recommended internships
                </h2>
                <p className="mt-1 text-sm body-font text-gray-500">
                  Showing {internships.length} internships matching your search
                </p>
              </div>

              <div className="flex gap-3">
                <button className="inline-flex heading-font items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#F97316] lg:hidden">
                  <Filter size={17} />
                  Filters
                </button>

                <select className="rounded-xl border body-font border-orange-100 bg-[#FFFCFA] px-4 py-2.5 text-sm text-gray-600 outline-none">
                  <option>Sort by: Latest</option>
                  <option>Highest Stipend</option>
                  <option>Most Relevant</option>
                </select>
              </div>
            </div>
          </div>

          {internships.map((item) => (
            <Link
              key={`${item.title}-${item.company}`}
              href="/internships/kitchen-intern"
              className="group block rounded-[30px] border border-orange-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_20px_55px_rgba(249,115,22,0.12)]"
            >
              <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={item.logo}
                      alt={item.company}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="heading-font text-xl font-bold text-[#1F2937] group-hover:text-[#F97316]">
                        {item.title}
                      </h3>

                      <span className="rounded-full body-font bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316]">
                        {item.type}
                      </span>
                    </div>

                    <p className="mt-1 text-sm font-medium body-font text-gray-600">
                      {item.company}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <span className="inline-flex body-font items-center gap-1">
                        <MapPin size={15} />
                        {item.location}
                      </span>

                      <span className="inline-flex body-font items-center gap-1">
                        <CalendarDays size={15} />
                        {item.duration}
                      </span>

                      <span className="inline-flex body-font items-center gap-1">
                        <Clock3 size={15} />
                        {item.posted}
                      </span>

                      <span className="inline-flex body-font items-center gap-1">
                        <Star
                          size={15}
                          className="fill-[#F97316] text-[#F97316]"
                        />
                        {item.rating} • {item.reviews}
                      </span>
                    </div>

                    <p className="mt-4 text-base body-font font-bold text-[#1F2937]">
                      {item.stipend}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full body-font bg-[#F6FBFF] px-3 py-1.5 text-xs font-semibold text-gray-500"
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

                  <span className="inline-flex heading-font h-11 items-center justify-center rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition group-hover:bg-orange-600">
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