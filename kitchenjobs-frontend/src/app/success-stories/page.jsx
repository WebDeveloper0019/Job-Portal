import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChefHat,
  Clock,
  MapPin,
  Quote,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  UsersRound,
} from "lucide-react";

export default function SuccessStoriesPage() {
  const stories = [
    {
      name: "Rahul Sharma",
      role: "Commis Chef",
      company: "Premium Restaurant, Delhi",
      location: "Delhi",
      salary: "₹22,000/month",
      time: "Hired in 7 days",
      story:
        "Rahul created his profile, updated his kitchen experience and applied to verified chef jobs. Within a week, he received interview calls and joined a restaurant in Delhi.",
    },
    {
      name: "Priya Verma",
      role: "Bakery Assistant",
      company: "Cafe & Bakery, Pune",
      location: "Pune",
      salary: "₹18,000/month",
      time: "Hired in 10 days",
      story:
        "Priya highlighted her baking skills, cake decoration experience and training details. Her profile helped recruiters understand her strengths quickly.",
    },
    {
      name: "Amit Khan",
      role: "Indian Cook",
      company: "Cloud Kitchen, Mumbai",
      location: "Mumbai",
      salary: "₹28,000/month",
      time: "Hired in 5 days",
      story:
        "Amit applied to location-based cook jobs and received faster responses from employers looking for experienced Indian cuisine cooks.",
    },
  ];

  const stats = [
    ["50K+", "Hospitality candidates"],
    ["2K+", "Recruiters & employers"],
    ["100+", "Cities covered"],
    ["7 Days", "Average fast hiring"],
  ];

  const steps = [
    ["01", "Create profile", "Candidates add skills, experience, salary expectation and preferred work location."],
    ["02", "Apply to jobs", "They apply to relevant chef, cook, bakery, hotel and restaurant openings."],
    ["03", "Get interview calls", "Recruiters shortlist profiles and connect with candidates directly."],
    ["04", "Start new role", "Candidates join verified hospitality employers and grow their careers."],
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
              Success Stories
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Real career growth from{" "}
              <span className="text-[#F97316]">hospitality hiring.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              Discover how chefs, cooks, bakers, hotel staff and restaurant
              professionals find better opportunities through KitchenJobs.in.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Find Jobs <ArrowRight size={16} />
              </Link>

              <Link
                href="/register"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                Share Your Story
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#111827] p-7 text-white">
              <Quote className="text-[#F97316]" size={42} />

              <h2 className="heading-font mt-6 text-2xl font-extrabold">
                “KitchenJobs helped me get relevant interview calls faster.”
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-300">
                Candidates can build focused hospitality profiles and connect
                with employers hiring for real kitchen, hotel and restaurant
                roles.
              </p>

              <div className="mt-6 flex items-center gap-1 text-[#F97316]">
                {[1, 2, 3, 4, 5].map((item) => (
                  <Star key={item} size={18} fill="currentColor" />
                ))}
              </div>
            </div>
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

      {/* Stories */}
      <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
              Candidate Stories
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              People growing with KitchenJobs
            </h2>
          </div>

          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
          >
            View Jobs <ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {stories.map((story) => (
            <div
              key={story.name}
              className="group rounded-[2rem] border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-lg font-extrabold text-[#F97316]">
                  {story.name.charAt(0)}
                </div>

                <div>
                  <h3 className="heading-font text-xl font-bold">
                    {story.name}
                  </h3>
                  <p className="text-sm text-gray-500">{story.role}</p>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Building2 size={16} className="text-[#F97316]" />
                  {story.company}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin size={16} className="text-[#F97316]" />
                  {story.location}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <BriefcaseBusiness size={16} className="text-[#F97316]" />
                  {story.salary}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock size={16} className="text-[#F97316]" />
                  {story.time}
                </div>
              </div>

              <p className="mt-6 text-sm leading-7 text-gray-600">
                {story.story}
              </p>

              <div className="mt-6 flex items-center gap-2 rounded-2xl bg-orange-50 px-4 py-3 text-sm font-bold text-[#F97316]">
                <BadgeCheck size={18} />
                Successfully placed
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:items-center">
            <div>
              <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
                Journey
              </span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
                From profile to placement
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-600 md:text-base">
                KitchenJobs keeps the hiring journey simple for hospitality
                professionals and employers.
              </p>
            </div>

            <div className="grid gap-5">
              {steps.map(([num, title, desc]) => (
                <div
                  key={title}
                  className="group flex gap-5 rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white shadow-lg shadow-orange-200">
                    {num}
                  </div>

                  <div>
                    <h3 className="heading-font text-xl font-bold">{title}</h3>
                    <p className="mt-2 text-sm leading-7 text-gray-600">
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Employer Story */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <ChefHat className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              For candidates
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              Build a strong profile, showcase your skills and apply to jobs
              that match your experience, city preference and salary goals.
            </p>

            <Link
              href="/register"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              Create Profile <ArrowRight size={16} />
            </Link>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <UsersRound className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              For employers
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-600">
              Post hospitality jobs, find verified candidates and manage hiring
              faster with a platform made for hotels, restaurants, cafes and
              cloud kitchens.
            </p>

            <Link
              href="/recruiters"
              className="mt-7 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-100"
            >
              Hire Talent <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Your success story can start today.
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Create your profile, apply to verified hospitality jobs and take
            the next step in your career.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Create Account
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