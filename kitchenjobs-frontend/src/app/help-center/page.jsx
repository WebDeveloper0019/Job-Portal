import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  Headphones,
  HelpCircle,
  Lock,
  Mail,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  UserCircle,
  WalletCards,
} from "lucide-react";

export default function HelpCenterPage() {
  const categories = [
    {
      icon: UserCircle,
      title: "Candidate Help",
      desc: "Profile, resume, applications, saved jobs and account support.",
      links: ["Create profile", "Upload resume", "Apply for jobs"],
    },
    {
      icon: Building2,
      title: "Recruiter Help",
      desc: "Job posting, applicants, company verification and hiring dashboard.",
      links: ["Post a job", "View applicants", "Verify company"],
    },
    {
      icon: WalletCards,
      title: "Plans & Payments",
      desc: "Subscriptions, invoices, billing, upgrades and failed payments.",
      links: ["Payment failed", "Download invoice", "Upgrade plan"],
    },
    {
      icon: Lock,
      title: "Login & Security",
      desc: "Password reset, OTP, email verification and account protection.",
      links: ["Reset password", "OTP issue", "Secure account"],
    },
  ];

  const popularArticles = [
    [
      "How do I create my candidate profile?",
      "Register as a candidate, add personal details, work experience, skills, preferred city and upload your resume.",
    ],
    [
      "How do I apply for jobs?",
      "Open any job listing, review the details and click apply. You can track your applications from your candidate dashboard.",
    ],
    [
      "How can recruiters post a job?",
      "Recruiters can create an account, complete company details and post jobs from the recruiter dashboard.",
    ],
    [
      "How does company verification work?",
      "Recruiters may need to submit business details or documents to improve trust and visibility on the platform.",
    ],
    [
      "What should I do if payment fails?",
      "Check your payment method and try again. If the amount is deducted, contact support with your transaction details.",
    ],
  ];

  const supportCards = [
    {
      icon: Mail,
      title: "Email Support",
      desc: "Send your issue to our support team and we will respond as soon as possible.",
      action: "support@kitchenjobs.in",
      href: "mailto:support@kitchenjobs.in",
    },
    {
      icon: MessageCircle,
      title: "Contact Form",
      desc: "Use our contact page for account, recruiter, billing or general platform queries.",
      action: "Open Contact Page",
      href: "/contact",
    },
    {
      icon: BriefcaseBusiness,
      title: "Recruiter Support",
      desc: "Need help with hiring plans, job posting or enterprise recruitment?",
      action: "Contact Sales",
      href: "/contact-sales",
    },
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 text-center lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <Sparkles size={16} />
            Help Center
          </span>

          <h1 className="heading-font mx-auto mt-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            How can we help you today?
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-gray-600 md:text-base">
            Find quick answers about candidate profiles, job applications,
            recruiter hiring, payments, login issues and KitchenJobs platform
            support.
          </p>

          <div className="mx-auto mt-9 max-w-3xl rounded-[2rem] border border-orange-100 bg-white p-4 shadow-[0_25px_70px_rgba(249,115,22,0.1)]">
            <div className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4 text-left">
              <Search size={22} className="text-[#F97316]" />

              <input
                type="text"
                placeholder="Search help articles, login issues, payments, job posting..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
              />

              <button className="hidden rounded-full bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white transition-all duration-300 hover:bg-orange-600 md:inline-flex">
                Search
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Help Categories */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
              Browse Topics
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              Choose a help category
            </h2>
          </div>

          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-5 py-3 text-sm font-bold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316] hover:shadow-lg"
          >
            Need Support <ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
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

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {item.desc}
                </p>

                <div className="mt-5 space-y-2">
                  {item.links.map((link) => (
                    <div
                      key={link}
                      className="flex items-center gap-2 text-sm font-semibold text-gray-600"
                    >
                      <BadgeCheck size={16} className="text-[#F97316]" />
                      {link}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular Articles */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-5xl px-5 lg:px-8">
          <div className="text-center">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              Popular Articles
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              Frequently searched help topics
            </h2>
          </div>

          <div className="mt-10 space-y-4">
            {popularArticles.map(([question, answer], index) => (
              <details
                key={question}
                className="group rounded-3xl border border-orange-100 bg-white p-6 shadow-[0_10px_35px_rgba(249,115,22,0.05)] transition-all duration-300 open:border-orange-200 open:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                open={index === 0}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5">
                  <h3 className="heading-font text-lg font-bold text-[#111827]">
                    {question}
                  </h3>

                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[#F97316] transition-all duration-300 group-open:rotate-180 group-open:bg-[#F97316] group-open:text-white">
                    <ChevronDown size={18} />
                  </span>
                </summary>

                <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-600">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: ClipboardCheck,
              title: "Candidate Resources",
              desc: "Resume tips, interview tips and career guides for hospitality candidates.",
              href: "/career-guide",
            },
            {
              icon: Building2,
              title: "Employer Resources",
              desc: "Hiring solutions, employer guide and recruiter FAQs for hospitality businesses.",
              href: "/employer-guide",
            },
            {
              icon: ShieldCheck,
              title: "Policies & Safety",
              desc: "Read privacy policy, terms, cookies and platform safety information.",
              href: "/privacy-policy",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-[2rem] border border-orange-100 bg-white p-7 shadow-[0_20px_60px_rgba(249,115,22,0.08)] transition-all duration-300 hover:-translate-y-3 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <Icon className="text-[#F97316]" size={36} />

                <h3 className="heading-font mt-5 text-2xl font-extrabold">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {item.desc}
                </p>

                <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#F97316]">
                  Explore <ArrowRight size={15} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Support Cards */}
      <section className="bg-[#FFF7ED] py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="text-center">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              Contact Support
            </span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              Still need help?
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {supportCards.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group rounded-[2rem] border border-orange-100 bg-white p-7 text-center transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                    <Icon size={25} />
                  </div>

                  <h3 className="heading-font mt-6 text-xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.desc}
                  </p>

                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#F97316]">
                    {item.action}
                    <ArrowRight size={15} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 px-6 py-14 text-center text-white shadow-[0_30px_90px_rgba(249,115,22,0.28)]">
          <Headphones className="mx-auto text-white" size={40} />

          <h2 className="heading-font mt-6 text-3xl font-extrabold md:text-4xl">
            KitchenJobs support is here to help.
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            Whether you are a candidate, recruiter or employer, our help center
            is designed to guide you through common questions and platform
            support.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/contact"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Contact Support
            </Link>

            <Link
              href="/recruiter-faqs"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              Recruiter FAQs
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}