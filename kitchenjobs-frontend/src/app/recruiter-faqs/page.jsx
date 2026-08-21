import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ClipboardCheck,
  HelpCircle,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Target,
  UsersRound,
} from "lucide-react";

export default function RecruiterFAQsPage() {
  const faqs = [
    {
      question: "How can I post a job on KitchenJobs.in?",
      answer:
        "You can create a recruiter account, complete your company details and post jobs with role, salary, location, shift timing, experience and required skills.",
    },
    {
      question: "What type of hiring is KitchenJobs built for?",
      answer:
        "KitchenJobs is focused on kitchen-related work at every level, including chefs, cooks, bakers, supervisors, food preparation, packing, helpers and cleaners.",
    },
    {
      question: "Can I search candidate profiles?",
      answer:
        "Candidate search will be available based on your recruiter plan. You can filter candidates by role, city, skills, experience and salary expectation.",
    },
    {
      question: "How does company verification work?",
      answer:
        "Recruiters may need to provide basic company details and documents. Verification helps candidates trust your job postings and employer profile.",
    },
    {
      question: "Can I manage applications from dashboard?",
      answer:
        "Yes. Recruiters can view applicants, shortlist candidates, update application status and manage hiring activity from the recruiter dashboard.",
    },
    {
      question: "Are job posts reviewed before publishing?",
      answer:
        "Some job posts may be reviewed to ensure they are genuine, clear and suitable for the hospitality industry.",
    },
    {
      question: "Can I hire for multiple locations?",
      answer:
        "Yes. You can post jobs for different cities, branches, outlets, hotels, restaurants or cloud kitchen locations.",
    },
    {
      question: "What kind of roles can I hire for?",
      answer:
        "You can hire chefs, cooks, bakers, supervisors, production staff, local food makers, cutters, packing staff, kitchen helpers, cleaners and dishwashers.",
    },
  ];

  const categories = [
    {
      icon: BriefcaseBusiness,
      title: "Job Posting",
      desc: "Questions about posting, editing and managing job listings.",
    },
    {
      icon: UsersRound,
      title: "Candidate Search",
      desc: "Learn how recruiters can find and shortlist candidates.",
    },
    {
      icon: ShieldCheck,
      title: "Verification",
      desc: "Company verification, document checks and trust signals.",
    },
    {
      icon: ClipboardCheck,
      title: "Applications",
      desc: "Manage applicants, shortlists and interview pipeline.",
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
              Recruiter FAQs
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Answers for hospitality{" "}
              <span className="text-[#F97316]">recruiters.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              Find answers about job posting, candidate search, recruiter
              verification, hiring plans, applications and employer dashboard
              features on KitchenJobs.in.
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
                Contact Support
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#111827] p-7 text-white">
              <HelpCircle className="text-[#F97316]" size={42} />

              <h2 className="heading-font mt-6 text-2xl font-extrabold">
                Hiring support made simple
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-300">
                Get clarity on how KitchenJobs helps hotels, restaurants, cafes
                and cloud kitchens hire faster with focused hospitality tools.
              </p>

              <div className="mt-6 space-y-3">
                {["Post jobs", "Shortlist candidates", "Verify company"].map(
                  (item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold"
                    >
                      <BadgeCheck size={17} className="text-[#F97316]" />
                      {item}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="grid gap-5 md:grid-cols-4">
          {categories.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group rounded-3xl border border-orange-100 bg-white p-6 shadow-[0_10px_40px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                  <Icon size={23} />
                </div>

                <h3 className="heading-font mt-5 text-xl font-bold">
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

      <section className="mx-auto max-w-5xl px-5 pb-16 lg:px-8">
        <div className="text-center">
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Common Questions
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-10 space-y-4">
          {faqs.map((item, index) => (
            <details
              key={item.question}
              className="group rounded-3xl border border-orange-100 bg-white p-6 shadow-[0_10px_35px_rgba(249,115,22,0.05)] transition-all duration-300 open:border-orange-200 open:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              open={index === 0}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5">
                <h3 className="heading-font text-lg font-bold text-[#111827]">
                  {item.question}
                </h3>

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[#F97316] transition-all duration-300 group-open:rotate-180 group-open:bg-[#F97316] group-open:text-white">
                  <ChevronDown size={18} />
                </span>
              </summary>

              <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-600">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <Building2 className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              Need help with hiring?
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              Our team can help you understand job posting, employer plans,
              candidate search and dashboard features.
            </p>

            <Link
              href="/contact"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              Contact Support <ArrowRight size={16} />
            </Link>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <MessageCircle className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              Want to speak with sales?
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-600">
              For bulk hiring, enterprise plans or multiple-location hiring,
              you can connect with our recruiter support team.
            </p>

            <Link
              href="/hiring-solutions"
              className="mt-7 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-100"
            >
              View Hiring Solutions <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Ready to hire hospitality talent?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Create your recruiter account, post jobs and start receiving
            applications from hospitality candidates.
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
              Ask Question
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
