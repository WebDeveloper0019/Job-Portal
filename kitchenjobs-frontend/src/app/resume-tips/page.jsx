import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  ChefHat,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Search,
  Sparkles,
  Target,
  UserCheck,
  XCircle,
} from "lucide-react";

export default function ResumeTipsPage() {
  const resumeTypes = [
    {
      icon: ChefHat,
      title: "Chef Resume",
      desc: "Highlight cuisine knowledge, kitchen leadership, menu planning and food safety skills.",
    },
    {
      icon: BriefcaseBusiness,
      title: "Cook Resume",
      desc: "Show daily preparation work, station handling, hygiene standards and kitchen speed.",
    },
    {
      icon: FileText,
      title: "Bakery Resume",
      desc: "Mention baking skills, measurements, cake decoration, pastry knowledge and production work.",
    },
    {
      icon: UserCheck,
      title: "Hotel Staff Resume",
      desc: "Add customer service, operations, housekeeping, front office and communication skills.",
    },
  ];

  const checklist = [
    "Add your latest contact details",
    "Write a short professional summary",
    "Mention total experience clearly",
    "Add hotel, restaurant or kitchen skills",
    "Use simple and readable formatting",
    "Keep resume within 1–2 pages",
    "Add achievements with numbers where possible",
    "Proofread before applying",
  ];

  const mistakes = [
    "Using a very long resume",
    "Adding fake experience",
    "Not mentioning kitchen skills",
    "Using unclear job titles",
    "Ignoring spelling mistakes",
    "Uploading blurry resume files",
  ];

  const articles = [
    {
      title: "How To Write A Professional Chef Resume",
      category: "Chef Resume",
      readTime: "6 min read",
      desc: "A complete guide to writing a chef resume for hotels, restaurants and cloud kitchens.",
    },
    {
      title: "Cook Resume Format For Restaurant Jobs",
      category: "Cook Resume",
      readTime: "5 min read",
      desc: "Learn what to include in your cook resume to get better interview calls.",
    },
    {
      title: "Best Skills To Add In Hospitality Resume",
      category: "Resume Skills",
      readTime: "4 min read",
      desc: "Add the right hospitality skills to make your profile stronger.",
    },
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
              Resume Writing Tips
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Create a resume that gets{" "}
              <span className="text-[#F97316]">shortlisted faster.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              Learn how to write a professional hospitality resume for chef,
              cook, bakery, hotel, cafe and restaurant jobs. Use simple formats,
              strong skills and clear experience details.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Create Resume <ArrowRight size={16} />
              </Link>

              <Link
                href="/jobs"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                Browse Jobs
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#FFFBF7] p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                <FileText size={28} />
              </div>

              <h2 className="heading-font mt-5 text-2xl font-extrabold">
                Resume score basics
              </h2>

              <div className="mt-6 space-y-4">
                {[
                  ["Skills", "Add job-related keywords"],
                  ["Experience", "Keep it clear and recent"],
                  ["Format", "Use clean readable layout"],
                  ["Contact", "Keep phone and email updated"],
                ].map(([title, desc]) => (
                  <div
                    key={title}
                    className="rounded-2xl bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-gray-800">
                        {title}
                      </p>
                      <BadgeCheck size={18} className="text-[#F97316]" />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="mx-auto max-w-6xl px-5 pt-12 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-4 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
          <div className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4">
            <Search size={20} className="text-[#F97316]" />
            <input
              type="text"
              placeholder="Search resume tips, formats and examples..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
        </div>
      </section>

      {/* Resume Types */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Resume Categories
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            Resume tips for hospitality roles
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {resumeTypes.map((item) => {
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

      {/* Featured Guide */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[0.9fr_1.1fr] md:items-center lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <ClipboardCheck className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              What makes a good hospitality resume?
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              A good resume should clearly show your role, total experience,
              kitchen skills, work location, previous employers and practical
              strengths. Recruiters should understand your profile in less than
              one minute.
            </p>

            <Link
              href="/blog/how-to-write-chef-resume"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              Read Full Guide <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid gap-5">
            {[
              ["Professional Summary", "Write 2–3 lines about your role, experience and strongest skills."],
              ["Work Experience", "Mention company name, job title, duration and main responsibilities."],
              ["Skills Section", "Add role-based skills like food preparation, hygiene, menu planning and inventory."],
              ["Education & Training", "Add hotel management course, culinary training or certifications if available."],
            ].map(([title, desc]) => (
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

      {/* Latest Articles */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
              Latest Guides
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold">
              Resume articles for job seekers
            </h2>
          </div>

          <Link
            href="/blog"
            className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-5 py-3 text-sm font-bold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316] hover:shadow-lg"
          >
            View Blog <ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {articles.map((item) => (
            <div
              key={item.title}
              className="group rounded-[2rem] border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#F97316]">
                {item.category}
              </span>

              <h3 className="heading-font mt-4 text-xl font-bold leading-snug">
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {item.desc}
              </p>

              <div className="mt-5 flex items-center justify-between">
                <span className="text-xs text-gray-500">{item.readTime}</span>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#F97316]">
                  Read <ArrowRight size={14} />
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Checklist + Mistakes */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <GraduationCap className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Resume checklist
            </h2>

            <div className="mt-6 space-y-3">
              {checklist.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-semibold text-gray-700"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
                    ✓
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <XCircle className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Resume mistakes to avoid
            </h2>

            <div className="mt-6 space-y-3">
              {mistakes.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-semibold text-gray-700"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
                    !
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Ready to build your professional resume?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Create a clean profile, add your skills and apply to hospitality
            jobs with confidence.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Create Resume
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