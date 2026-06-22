import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  ChefHat,
  ClipboardCheck,
  Clock,
  HelpCircle,
  MessageCircle,
  Search,
  Sparkles,
  Target,
  UserCheck,
  UsersRound,
  XCircle,
} from "lucide-react";

export default function InterviewTipsPage() {
  const interviewTypes = [
    {
      icon: ChefHat,
      title: "Chef Interviews",
      desc: "Prepare for questions on cuisine knowledge, kitchen leadership, menu planning and food safety.",
    },
    {
      icon: BriefcaseBusiness,
      title: "Cook Interviews",
      desc: "Learn how to explain station handling, preparation speed, hygiene practices and shift experience.",
    },
    {
      icon: UserCheck,
      title: "Hotel Staff Interviews",
      desc: "Practice questions for service, housekeeping, front office, operations and customer handling roles.",
    },
    {
      icon: UsersRound,
      title: "Recruiter Round",
      desc: "Understand how to answer salary, availability, notice period and location preference questions.",
    },
  ];

  const questions = [
    [
      "Tell me about yourself.",
      "Give a short answer covering your role, total experience, main skills and the type of kitchen or hotel where you have worked.",
    ],
    [
      "What cuisines or sections do you handle?",
      "Mention your strongest cuisine, station or department clearly, such as Indian, Chinese, bakery, tandoor, continental or housekeeping.",
    ],
    [
      "How do you handle pressure during busy hours?",
      "Explain your time management, teamwork, preparation planning and ability to stay calm during rush periods.",
    ],
    [
      "What salary are you expecting?",
      "Give a realistic range based on your experience, current salary, city, role and responsibilities.",
    ],
  ];

  const checklist = [
    "Research the company before interview",
    "Keep your resume updated and ready",
    "Reach 10–15 minutes before time",
    "Dress clean and professionally",
    "Speak clearly about your experience",
    "Be honest about skills and salary",
    "Keep documents and certificates ready",
    "Follow up politely after interview",
  ];

  const mistakes = [
    "Giving fake experience details",
    "Not knowing your own resume",
    "Talking negatively about previous employer",
    "Being unclear about salary expectation",
    "Ignoring hygiene and grooming",
    "Arriving late without informing",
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
              Interview Preparation
            </span>

            <h1 className="heading-font mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Crack your next hospitality{" "}
              <span className="text-[#F97316]">interview.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-600 md:text-base">
              Prepare for chef, cook, bakery, hotel staff, cafe and restaurant
              interviews with practical questions, answers, grooming tips and
              professional guidance.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_45px_rgba(249,115,22,0.28)] transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Find Interview Calls <ArrowRight size={16} />
              </Link>

              <Link
                href="/resume-tips"
                className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:text-[#F97316] hover:shadow-lg"
              >
                Improve Resume
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-orange-100 bg-white/90 p-5 shadow-[0_30px_90px_rgba(249,115,22,0.14)] backdrop-blur">
            <div className="rounded-3xl bg-[#FFFBF7] p-6">
              <MessageCircle className="text-[#F97316]" size={38} />

              <h2 className="heading-font mt-5 text-2xl font-extrabold">
                Interview score basics
              </h2>

              <div className="mt-6 space-y-4">
                {[
                  ["Confidence", "Speak clearly and stay calm"],
                  ["Experience", "Explain your actual work properly"],
                  ["Skills", "Mention your strongest role-based skills"],
                  ["Grooming", "Look clean and professional"],
                ].map(([title, desc]) => (
                  <div key={title} className="rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-gray-800">{title}</p>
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
              placeholder="Search interview questions, answers and preparation tips..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
        </div>
      </section>

      {/* Interview Categories */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Interview Categories
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            Prepare role-wise for better results
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {interviewTypes.map((item) => {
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

      {/* Questions */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[0.9fr_1.1fr] md:items-start lg:px-8">
          <div className="rounded-[2rem] bg-[#111827] p-8 text-white shadow-[0_30px_80px_rgba(17,24,39,0.18)]">
            <HelpCircle className="text-[#F97316]" size={38} />

            <h2 className="heading-font mt-6 text-3xl font-extrabold">
              Common interview questions
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-300">
              Most hospitality interviews focus on your experience, skills,
              availability, salary expectation, hygiene knowledge and ability to
              work under pressure.
            </p>

            <Link
              href="/blog/top-interview-questions-for-cooks"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              Read Full Guide <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid gap-5">
            {questions.map(([question, answer], index) => (
              <div
                key={question}
                className="rounded-3xl border border-orange-100 bg-white p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold text-white">
                    {index + 1}
                  </div>

                  <div>
                    <h3 className="heading-font text-xl font-bold">
                      {question}
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-gray-600">
                      {answer}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
            Interview Process
          </span>

          <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
            How to prepare before the interview
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-4">
          {[
            ["01", "Review job role", "Understand job duties, salary, shift, location and company details."],
            ["02", "Prepare answers", "Practice your experience, skills, salary and joining availability answers."],
            ["03", "Carry documents", "Keep resume, ID proof, certificates and experience letters ready."],
            ["04", "Follow up", "Send a polite message or call after interview if needed."],
          ].map(([num, title, desc]) => (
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

      {/* Checklist + Mistakes */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-2 lg:px-8">
          <div className="rounded-[2rem] border border-orange-100 bg-white p-8 shadow-[0_20px_60px_rgba(249,115,22,0.08)]">
            <ClipboardCheck className="text-[#F97316]" size={34} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Interview checklist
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
              Mistakes to avoid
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

      {/* Quick Tips */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
                Quick Tips
              </span>

              <h2 className="heading-font mt-5 text-3xl font-extrabold">
                Professional interview habits
              </h2>
            </div>

            <Clock className="text-[#F97316]" size={36} />
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "Keep answers short and practical",
              "Mention real kitchen responsibilities",
              "Ask about shift timing and duties",
              "Share your joining availability clearly",
              "Keep phone active after interview",
              "Update your profile after every interview",
            ].map((item) => (
              <div
                key={item}
                className="group flex items-center gap-3 rounded-2xl border border-orange-100 bg-[#FFFBF7] px-5 py-4 text-sm font-semibold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
                  ✓
                </span>
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Target className="mx-auto text-white" size={38} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            Ready for your next interview call?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Apply to chef, cook, bakery, hotel and restaurant jobs and prepare
            professionally for every interview.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/jobs"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Find Jobs
            </Link>

            <Link
              href="/resume-tips"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              Improve Resume
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}