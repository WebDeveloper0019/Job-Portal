import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  ChefHat,
  ClipboardCheck,
  GraduationCap,
  MapPin,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  UsersRound,
} from "lucide-react";

export default function CareerGuidePage() {
  const guides = [
    {
      icon: ChefHat,
      title: "Chef Career Path",
      desc: "Understand how to grow from commis chef to executive chef with the right skills and experience.",
    },
    {
      icon: ClipboardCheck,
      title: "Resume Preparation",
      desc: "Create a clean hospitality resume that highlights kitchen skills, work experience and achievements.",
    },
    {
      icon: UsersRound,
      title: "Interview Preparation",
      desc: "Prepare for common hotel, restaurant and cloud kitchen interview questions.",
    },
    {
      icon: TrendingUp,
      title: "Salary Growth",
      desc: "Learn how skills, cuisine knowledge, city and experience affect your hospitality salary.",
    },
  ];

  const steps = [
    ["01", "Choose your role", "Select chef, cook, baker, steward, service staff, housekeeping or hotel operations based on your interest."],
    ["02", "Build your profile", "Add skills, experience, preferred city, expected salary and availability."],
    ["03", "Apply smartly", "Apply only to relevant jobs that match your experience, location and salary expectations."],
    ["04", "Grow your career", "Keep improving your skills, communication, hygiene knowledge and team management."],
  ];

  const categories = [
    "Chef Jobs",
    "Cook Jobs",
    "Bakery Jobs",
    "Hotel Jobs",
    "Cafe Jobs",
    "Restaurant Jobs",
    "Cloud Kitchen Jobs",
    "Housekeeping Jobs",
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
              KitchenJobs Career Guide
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Build a better career in{" "}
              <span className="text-[#F97316]">hospitality.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              Explore practical guidance for chefs, cooks, bakers, hotel staff
              and restaurant professionals. Learn how to prepare your resume,
              crack interviews and grow faster in the hospitality industry.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Browse Jobs <ArrowRight size={16} />
              </Link>

              <Link
                href="/blog"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                Read Articles
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#FFFBF7] p-6">
              <BookOpen className="text-[#F97316]" size={38} />

              <h2 className="heading-font mt-5 text-2xl font-extrabold">
                Career checklist
              </h2>

              <div className="mt-6 space-y-4">
                {[
                  "Create a professional profile",
                  "Upload updated resume",
                  "Add skill-based keywords",
                  "Apply to relevant jobs",
                  "Prepare for interviews",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-gray-700"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
                      ✓
                    </span>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-5 md:grid-cols-4">
          {[
            ["Resume", "Practical guidance"],
            ["Interview", "Preparation tips"],
            ["Skills", "Role guidance"],
            ["Anytime", "Online access"],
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

        <div className="mt-16">
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Career Topics
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            Everything you need to grow professionally
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {guides.map((item) => {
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
        </div>
      </section>

      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:items-center">
            <div>
              <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
                Step by Step
              </span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
                How to move forward in your career
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-600 md:text-base">
                A clear career plan helps you apply better, prepare better and
                grow faster in hospitality roles.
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

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
                Popular Searches
              </span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold">
                Explore hospitality career options
              </h2>
            </div>

            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              View Jobs <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((item) => (
              <Link
                key={item}
                href="/jobs"
                className="group flex items-center justify-between rounded-2xl border border-orange-100 bg-[#FFFBF7] px-5 py-4 text-sm font-semibold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
              >
                <span className="flex items-center gap-2">
                  <BriefcaseBusiness size={16} className="text-[#F97316]" />
                  {item}
                </span>
                <ArrowRight
                  size={15}
                  className="opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Ready to find your next hospitality role?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Create your profile, improve your resume and apply to chef, cook,
            bakery, hotel and restaurant jobs across India.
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
