import {
  ChefHat,
  BriefcaseBusiness,
  UsersRound,
  ShieldCheck,
  Target,
  Sparkles,
  Building2,
  MapPin,
  Utensils,
  Coffee,
  CakeSlice,
  Hotel,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

export default function AboutUsPage() {
  const stats = [
    { icon: UsersRound, value: "Profiles", label: "Candidate tools" },
    { icon: Building2, value: "Hiring", label: "Employer tools" },
    { icon: BriefcaseBusiness, value: "Roles", label: "Hospitality focus" },
    { icon: MapPin, value: "India", label: "Focused Hiring" },
  ];

  const values = [
    {
      icon: ChefHat,
      title: "Hospitality Focused",
      desc: "Made specifically for chefs, cooks, bakers, hotel staff, restaurants, cafes and cloud kitchens.",
    },
    {
      icon: ShieldCheck,
      title: "Trusted Opportunities",
      desc: "We help candidates discover genuine openings from reliable hospitality employers.",
    },
    {
      icon: Target,
      title: "Simple Hiring",
      desc: "Our goal is to make hiring faster, cleaner and easier for both candidates and employers.",
    },
  ];

  const categories = [
    { icon: ChefHat, title: "Chef Jobs" },
    { icon: Utensils, title: "Cook Jobs" },
    { icon: CakeSlice, title: "Bakery Jobs" },
    { icon: Hotel, title: "Hotel Jobs" },
    { icon: Coffee, title: "Cafe Jobs" },
    { icon: Building2, title: "Restaurant Jobs" },
  ];

  return (
    <main className="body-font bg-white text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
              <Sparkles size={14} />
              About KitchenJobs.in
            </span>
            
            
            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              India’s focused career platform for{" "}
              <span className="text-[#F97316]">
                hospitality professionals.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              KitchenJobs.in connects chefs, cooks, bakers, hotel staff,
              restaurant teams and hospitality employers through a clean,
              modern and trusted hiring experience.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Browse Jobs <ArrowRight size={16} />
              </Link>

              <Link
                href="/recruiter/jobs/new"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                Post a Job
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="grid gap-4 sm:grid-cols-2">
               {stats.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="group relative overflow-hidden rounded-3xl border border-orange-100 bg-white
                     p-6 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.14)]"
                  >
                    <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r
                     from-orange-400 to-orange-500" />

                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]
                     transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                      <Icon size={21} />
                    </div>

                    <h3 className="heading-font mt-5 text-3xl font-extrabold">
                      {item.value}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">{item.label}</p>
                  </div>
                );
              })} 

              
            </div>
          </div>
        </div>
      </section>

      {/* Vision */}
      <section className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-5xl rounded-[2rem] border border-orange-100 bg-gradient-to-br from-[#FFF7ED] to-white p-8 text-center shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-12">
          <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
            Our Vision
          </span>

          <h2 className="heading-font mx-auto mt-6 max-w-3xl text-3xl font-extrabold tracking-tight md:text-4xl">
            A better hiring experience for the people who run kitchens, hotels
            and restaurants.
          </h2>

          <p className="mx-auto mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            Hospitality hiring needs speed, trust and skill-based matching.
            KitchenJobs is designed to make this process simple for candidates
            and employers without unnecessary clutter.
          </p>
        </div>
      </section>

      {/* What We Do */}
      <section className="bg-[#FFFBF7] py-20">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="max-w-2xl">
            <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#F97316] shadow-sm">
              What We Do
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">
              We bring hospitality jobs and talent into one simple platform.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {values.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group rounded-3xl border border-orange-100 bg-white p-8 shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                    <Icon size={23} />
                  </div>

                  <h3 className="heading-font mt-6 text-xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
        <div className="text-center">
          <span className="rounded-full bg-orange-50 px-4 py-2 text-xs font-semibold text-[#F97316]">
            Industries We Serve
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">
            Built only for hospitality careers
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group flex items-center gap-4 rounded-3xl border border-orange-100 bg-white p-5 shadow-[0_10px_35px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                  <Icon size={21} />
                </div>

                <h3 className="heading-font font-bold">{item.title}</h3>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mission */}
      <section className="bg-[#FFFBF7] py-20">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)] transition-all duration-300 hover:-translate-y-2">
            <Target className="text-[#F97316]" size={36} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              Our Mission
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              To help hospitality professionals find the right opportunity
              faster and help employers hire reliable talent without complicated
              hiring tools.
            </p>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-gradient-to-br from-[#FFF7ED] to-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]">
            <h2 className="heading-font text-3xl font-extrabold">
              Why KitchenJobs exists
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-600">
              Chefs, cooks, bakers, service staff and hotel professionals need a
              platform made for their industry. KitchenJobs is not a general job
              board. It is focused on hospitality careers, practical hiring and
              real growth.
            </p>
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
        <div className="text-center">
          <span className="rounded-full bg-orange-50 px-4 py-2 text-xs font-semibold text-[#F97316]">
            Our Journey
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">
            Built step by step for hospitality hiring
          </h2>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            ["2026", "KitchenJobs Started"],
            ["Phase 1", "Candidate Platform"],
            ["Phase 2", "Employer Hiring Tools"],
          ].map(([year, title]) => (
            <div
              key={title}
              className="group rounded-3xl border border-orange-100 bg-white p-7 shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white shadow-lg shadow-orange-200">
                {year === "2026" ? "01" : year === "Phase 1" ? "02" : "03"}
              </div>

              <p className="mt-5 text-sm font-bold text-[#F97316]">{year}</p>

              <h3 className="heading-font mt-2 text-xl font-bold">{title}</h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {year === "2026"
                  ? "Started with a clear mission to simplify hiring in the hospitality industry."
                  : year === "Phase 1"
                  ? "Job search, profile, resume, applications and saved jobs for candidates."
                  : "Recruiter dashboard, job posting, candidate search and application management."}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)] transition-all duration-300 hover:scale-[1.01]">
          <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-semibold">
            Join KitchenJobs
          </span>

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Ready to grow your hospitality career?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Whether you are searching for your next role or hiring trusted
            hospitality talent, KitchenJobs is made for you.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/jobs"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Find Jobs
            </Link>

            <Link
              href="/register"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
