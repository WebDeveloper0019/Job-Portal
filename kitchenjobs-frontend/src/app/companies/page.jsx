import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChefHat,
  Clock,
  Coffee,
  Hotel,
  MapPin,
  Search,
  Sparkles,
  Star,
  UsersRound,
  Utensils,
} from "lucide-react";

export default function CompaniesPage() {
  const companies = [
    {
      name: "Royal Spice Hotels",
      type: "Hotel Chain",
      location: "Delhi NCR",
      jobs: "24 Open Jobs",
      rating: "4.8",
      hiringFor: ["Chef", "Cook", "Steward"],
    },
    {
      name: "Urban Tandoor Kitchen",
      type: "Restaurant",
      location: "Mumbai",
      jobs: "18 Open Jobs",
      rating: "4.6",
      hiringFor: ["Indian Cook", "Tandoor Chef", "Helper"],
    },
    {
      name: "FreshBake Cafe",
      type: "Cafe & Bakery",
      location: "Pune",
      jobs: "12 Open Jobs",
      rating: "4.7",
      hiringFor: ["Baker", "Barista", "Cafe Staff"],
    },
    {
      name: "CloudMeal Kitchens",
      type: "Cloud Kitchen",
      location: "Bangalore",
      jobs: "31 Open Jobs",
      rating: "4.5",
      hiringFor: ["Commis Chef", "Kitchen Staff", "Packing Staff"],
    },
    {
      name: "Grand Heritage Resort",
      type: "Resort",
      location: "Jaipur",
      jobs: "15 Open Jobs",
      rating: "4.9",
      hiringFor: ["Housekeeping", "F&B Staff", "Chef"],
    },
    {
      name: "Cuppa House",
      type: "Cafe",
      location: "Hyderabad",
      jobs: "9 Open Jobs",
      rating: "4.4",
      hiringFor: ["Barista", "Cafe Manager", "Service Staff"],
    },
  ];

  const categories = [
    { icon: Hotel, title: "Hotels", count: "450+ companies" },
    { icon: Utensils, title: "Restaurants", count: "800+ companies" },
    { icon: Coffee, title: "Cafes", count: "300+ companies" },
    { icon: ChefHat, title: "Cloud Kitchens", count: "250+ companies" },
  ];

  const stats = [
    ["2K+", "Hiring companies"],
    ["10K+", "Active jobs"],
    ["100+", "Cities covered"],
    ["50K+", "Candidates"],
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              <Sparkles size={16} />
              Top Hospitality Companies
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Discover companies hiring{" "}
              <span className="text-[#F97316]">hospitality talent.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              Explore hotels, restaurants, cafes, cloud kitchens and resorts
              hiring chefs, cooks, bakers, service staff and hospitality
              professionals across India.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Browse Jobs <ArrowRight size={16} />
              </Link>

              <Link
                href="/recruiters"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                Hire Talent
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#111827] p-7 text-white">
              <Building2 className="text-[#F97316]" size={42} />

              <h2 className="heading-font mt-6 text-2xl font-extrabold">
                Verified hospitality employers
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-300">
                Find trusted companies hiring for kitchen, hotel, restaurant,
                cafe, bakery and cloud kitchen roles.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {["Hotels", "Cafes", "Restaurants", "Cloud Kitchens"].map(
                  (item) => (
                    <div
                      key={item}
                      className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold"
                    >
                      {item}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="mx-auto max-w-6xl px-5 pt-12 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-4 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="flex flex-1 items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4">
              <Search size={20} className="text-[#F97316]" />
              <input
                type="text"
                placeholder="Search company, hotel, cafe or restaurant..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
              />
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4 md:w-72">
              <MapPin size={20} className="text-[#F97316]" />
              <input
                type="text"
                placeholder="Location"
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
              />
            </div>

            <button className="rounded-2xl bg-[#F97316] px-6 py-4 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600">
              Search
            </button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="grid gap-5 md:grid-cols-4">
          {stats.map(([value, label]) => (
            <div
              key={label}
              className="rounded-3xl border border-orange-100 bg-white p-6 text-center shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
            >
              <h3 className="heading-font text-3xl font-extrabold text-[#F97316]">
                {value}
              </h3>
              <p className="mt-2 text-sm text-gray-500">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Company Categories
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            Explore companies by industry type
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-4">
          {categories.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                  <Icon size={24} />
                </div>

                <h3 className="heading-font mt-6 text-xl font-bold">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm text-gray-500">{item.count}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Companies */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
                Featured Companies
              </span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
                Companies actively hiring now
              </h2>
            </div>

            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              View All Jobs <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {companies.map((company) => (
              <div
                key={company.name}
                className="group rounded-[2rem] border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-orange-200 text-xl font-extrabold text-[#F97316]">
                    {company.name.charAt(0)}
                  </div>

                  <div className="flex-1">
                    <h3 className="heading-font text-xl font-bold">
                      {company.name}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {company.type}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#F97316]">
                    <Star size={13} fill="currentColor" />
                    {company.rating}
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={16} className="text-[#F97316]" />
                    {company.location}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <BriefcaseBusiness size={16} className="text-[#F97316]" />
                    {company.jobs}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <UsersRound size={16} className="text-[#F97316]" />
                    Hiring for hospitality roles
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {company.hiringFor.map((role) => (
                    <span
                      key={role}
                      className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316]"
                    >
                      {role}
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-green-600">
                    <BadgeCheck size={17} />
                    Verified
                  </div>

                  <Link
                    href="/jobs"
                    className="inline-flex items-center gap-1 text-sm font-bold text-[#F97316]"
                  >
                    View Jobs <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hiring Process */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:items-center">
            <div>
              <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
                Employer Hiring
              </span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold">
                Why companies hire through KitchenJobs
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-600">
                KitchenJobs helps hospitality businesses find relevant talent
                faster with focused categories, city-based search and
                hospitality-first profiles.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {[
                ["Verified Profiles", "Find candidates with relevant hospitality experience."],
                ["Fast Hiring", "Post jobs and receive applications quickly."],
                ["Role Matching", "Connect with chefs, cooks, bakers and hotel staff."],
                ["India Focused", "Hire across major hospitality cities in India."],
              ].map(([title, desc]) => (
                <div
                  key={title}
                  className="rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <h3 className="heading-font text-xl font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-7 text-gray-600">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Building2 className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Are you hiring hospitality talent?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Post jobs and connect with chefs, cooks, bakers, hotel staff and
            restaurant professionals across India.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/recruiters"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Hire Talent
            </Link>

            <Link
              href="/jobs"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              Browse Jobs
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}