import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChefHat,
  ClipboardCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UsersRound,
  XCircle,
} from "lucide-react";

export default function EmployerGuidePage() {
  const challenges = [
    {
      title: "High Staff Turnover",
      desc: "Hospitality businesses often face frequent staff movement and replacement hiring.",
    },
    {
      title: "Skill Verification",
      desc: "Finding candidates with the right kitchen and operational skills can be difficult.",
    },
    {
      title: "Urgent Hiring Needs",
      desc: "Hotels and restaurants often need staff quickly to avoid operational disruptions.",
    },
    {
      title: "Location Constraints",
      desc: "Many employers require candidates from specific cities or nearby locations.",
    },
  ];

  const hiringSteps = [
    [
      "01",
      "Create detailed job posts",
      "Include salary, shift timing, role responsibilities and growth opportunities.",
    ],
    [
      "02",
      "Screen relevant profiles",
      "Review experience, skills, location preference and work history.",
    ],
    [
      "03",
      "Conduct structured interviews",
      "Ask practical questions based on real hospitality responsibilities.",
    ],
    [
      "04",
      "Hire and onboard quickly",
      "Reduce vacancy time and improve employee retention.",
    ],
  ];

  const mistakes = [
    "Posting incomplete job descriptions",
    "Not mentioning salary range",
    "Slow candidate communication",
    "Unclear interview process",
    "Ignoring culture fit",
    "Hiring without skill verification",
  ];

  const checklist = [
    "Clear job title",
    "Accurate salary information",
    "Role responsibilities",
    "Shift details",
    "Experience requirements",
    "Location details",
    "Interview process defined",
    "Fast follow-up process",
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
              Employer Guide
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              A complete guide to hiring
              <span className="text-[#F97316]"> hospitality talent.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              Learn how hotels, restaurants, cafes, bakeries and cloud kitchens
              can attract, evaluate and hire better hospitality professionals
              while reducing hiring time and improving retention.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/recruiters"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Start Hiring
                <ArrowRight size={16} />
              </Link>

              <Link
                href="/hiring-solutions"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316]"
              >
                Hiring Solutions
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_30px_90px_rgba(249,115,22,0.12)]">
            <Building2 className="text-[#F97316]" size={42} />

            <h2 className="heading-font mt-6 text-2xl font-extrabold">
              Built for hospitality employers
            </h2>

            <div className="mt-6 space-y-3">
              {[
                "Hotels",
                "Restaurants",
                "Cloud Kitchens",
                "Cafes",
                "Bakery Chains",
                "Hospitality Groups",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-orange-50 px-4 py-3 text-sm font-semibold text-gray-700"
                >
                  <BadgeCheck size={17} className="text-[#F97316]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Hiring Challenges */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Hiring Challenges
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            Common hospitality recruitment problems
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {challenges.map((item) => (
            <div
              key={item.title}
              className="rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-3 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
            >
              <TrendingUp className="text-[#F97316]" size={28} />

              <h3 className="heading-font mt-5 text-xl font-bold">
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Hiring Process */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="text-center">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              Hiring Framework
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              A simple hospitality hiring process
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {hiringSteps.map(([num, title, desc]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-3 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white">
                  {num}
                </div>

                <h3 className="heading-font mt-5 text-xl font-bold">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Checklist + Mistakes */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <ClipboardCheck className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Hiring checklist
            </h2>

            <div className="mt-6 space-y-3">
              {checklist.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-semibold"
                >
                  <CheckCircle2 size={18} className="text-[#F97316]" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <XCircle className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Hiring mistakes to avoid
            </h2>

            <div className="mt-6 space-y-3">
              {mistakes.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-3 text-sm font-semibold"
                >
                  <XCircle size={18} className="text-[#F97316]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Tips */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="rounded-[2rem] border border-orange-100 bg-white p-10 shadow-[0_25px_70px_rgba(249,115,22,0.08)]">
            <ShieldCheck className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              Expert hiring tips
            </h2>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {[
                "Write detailed job descriptions.",
                "Respond to applicants quickly.",
                "Use structured interview questions.",
                "Verify candidate experience.",
                "Offer clear salary information.",
                "Build a positive employer brand.",
              ].map((tip) => (
                <div
                  key={tip}
                  className="rounded-2xl bg-[#FFFBF7] p-5 text-sm font-semibold text-gray-700"
                >
                  {tip}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={40} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Ready to hire hospitality professionals?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Post jobs, discover qualified candidates and build stronger
            hospitality teams with KitchenJobs.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/recruiters"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Start Hiring
            </Link>

            <Link
              href="/contact-sales"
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