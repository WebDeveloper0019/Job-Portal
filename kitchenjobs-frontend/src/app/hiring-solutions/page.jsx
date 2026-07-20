import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChefHat,
  ClipboardCheck,
  Clock,
  FileCheck,
  Filter,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UsersRound,
  Zap,
} from "lucide-react";

export default function HiringSolutionsPage() {
  const solutions = [
    {
      icon: BriefcaseBusiness,
      title: "Job Posting",
      desc: "Post chef, cook, bakery, hotel, restaurant and cafe jobs with role-based details.",
    },
    {
      icon: Search,
      title: "Candidate Search",
      desc: "Find hospitality candidates by role, city, skills, experience and salary expectation.",
    },
    {
      icon: Filter,
      title: "Smart Shortlisting",
      desc: "Filter applications faster and focus only on relevant hospitality talent.",
    },
    {
      icon: ShieldCheck,
      title: "Verified Hiring",
      desc: "Build trust with company verification, recruiter profile and genuine job postings.",
    },
  ];

  const benefits = [
    ["Hospitality Focused", "Hire from a platform made specifically for chefs, cooks, bakers, hotels, cafes and restaurants."],
    ["Faster Applications", "Reach active candidates looking for kitchen, service and hotel roles across India."],
    ["Better Matching", "Shortlist candidates based on practical skills, location preference and experience."],
    ["Employer Dashboard", "Manage job posts, applications, candidate profiles and hiring status from one place."],
  ];

  const steps = [
    ["01", "Create recruiter account", "Register your company and complete basic employer details."],
    ["02", "Post your job", "Add role, salary, location, shift timing, experience and required skills."],
    ["03", "Review candidates", "Receive applications and shortlist profiles that match your hiring needs."],
    ["04", "Hire faster", "Contact candidates, schedule interviews and close positions quickly."],
  ];

  const plans = [
    {
      name: "Starter Hiring",
      desc: "For small restaurants, cafes and single-location kitchens.",
      features: ["Basic job posting", "Candidate applications", "Employer profile", "Email support"],
    },
    {
      name: "Growth Hiring",
      desc: "For hotels, cloud kitchens and growing restaurant chains.",
      features: ["Multiple job posts", "Candidate search", "Featured jobs", "Application management"],
    },
    {
      name: "Enterprise Hiring",
      desc: "For large hospitality brands and multi-location hiring teams.",
      features: ["Bulk hiring support", "Priority visibility", "Team access", "Dedicated support"],
    },
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              <Sparkles size={16} />
              Hiring Solutions
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Hire reliable hospitality talent{" "}
              <span className="text-[#F97316]">faster.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              KitchenJobs helps hotels, restaurants, cafes, cloud kitchens and
              hospitality businesses find chefs, cooks, bakers, service staff
              and kitchen teams with a focused hiring platform.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/recruiter"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Start Hiring <ArrowRight size={16} />
              </Link>

              <Link
                href="/contact"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                Talk to Sales
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#111827] p-7 text-white">
              <UsersRound className="text-[#F97316]" size={42} />

              <h2 className="heading-font mt-6 text-2xl font-extrabold">
                Built for hospitality hiring teams
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-300">
                From single restaurant hiring to multi-city hotel recruitment,
                manage your hiring pipeline with clarity and speed.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {["Chefs", "Cooks", "Bakers", "Hotel Staff"].map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="grid gap-5 md:grid-cols-4">
          {[
            ["Post", "Hospitality jobs"],
            ["Search", "Candidate profiles"],
            ["Track", "Applications"],
            ["Manage", "Hiring workflows"],
          ].map(([value, label]) => (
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

      <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Solutions
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            Everything employers need to hire better
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {solutions.map((item) => {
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

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[0.9fr_1.1fr] md:items-center lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <Zap className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              Why KitchenJobs for hiring?
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              General job portals are too broad. KitchenJobs is focused only on
              hospitality, so employers can reach relevant candidates faster and
              reduce hiring noise.
            </p>

            <Link
              href="/recruiter/jobs/new"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              Post a Job <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid gap-5">
            {benefits.map(([title, desc]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              >
                <h3 className="heading-font text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Hiring Process
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            Simple process from posting to hiring
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-4">
          {steps.map(([num, title, desc]) => (
            <div
              key={title}
              className="group rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white shadow-lg shadow-orange-200">
                {num}
              </div>

              <h3 className="heading-font mt-5 text-xl font-bold">{title}</h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="text-center">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              Hiring Plans
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              Flexible hiring options for every business
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className="group rounded-[2rem] border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <h3 className="heading-font text-2xl font-extrabold">
                  {plan.name}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {plan.desc}
                </p>

                <div className="mt-6 space-y-3">
                  {plan.features.map((feature) => (
                    <div
                      key={feature}
                      className="flex items-center gap-3 text-sm font-semibold text-gray-700"
                    >
                      <BadgeCheck size={18} className="text-[#F97316]" />
                      {feature}
                    </div>
                  ))}
                </div>

                <Link
                  href="/contact"
                  className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-5 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-100"
                >
                  Get Started <ArrowRight size={16} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: ChefHat,
              title: "Kitchen Roles",
              text: "Hire chefs, commis chefs, cooks, helpers and kitchen supervisors.",
            },
            {
              icon: Building2,
              title: "Hospitality Teams",
              text: "Find hotel staff, housekeeping, front office and service candidates.",
            },
            {
              icon: FileCheck,
              title: "Verified Companies",
              text: "Build trust with candidates through complete company details.",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="rounded-[2rem] border border-orange-100 bg-white p-7 shadow-[0_20px_60px_rgba(249,115,22,0.08)] transition-all duration-300 hover:-translate-y-3 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <Icon className="text-[#F97316]" size={36} />

                <h3 className="heading-font mt-5 text-2xl font-extrabold">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {item.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Ready to hire hospitality talent?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Post jobs, shortlist relevant candidates and build your kitchen,
            hotel or restaurant team faster with KitchenJobs.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/recruiter"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Start Hiring
            </Link>

            <Link
              href="/contact"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
