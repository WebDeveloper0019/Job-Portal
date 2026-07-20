import {
  BriefcaseBusiness,
  MapPin,
  Users,
  Building2,
  Info,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

export default function SiteMap() {
  const sitemapGroups = [
    {
      icon: BriefcaseBusiness,
      title: "Jobs by Category",
      links: [
        ["Chef Jobs", "/jobs/chef-jobs"],
        ["Cook Jobs", "/jobs/cook-jobs"],
        ["Bakery Jobs", "/jobs/bakery-jobs"],
        ["Hotel Jobs", "/jobs/hotel-jobs"],
        ["Cafe Jobs", "/jobs/cafe-jobs"],
        ["Restaurant Jobs", "/jobs/restaurant-jobs"],
      ],
    },
    {
      icon: MapPin,
      title: "Jobs by Location",
      links: [
        ["Jobs in Delhi", "/jobs/all-jobs/in-delhi"],
        ["Jobs in Mumbai", "/jobs/all-jobs/in-mumbai"],
        ["Jobs in Bangalore", "/jobs/all-jobs/in-bangalore"],
        ["Jobs in Hyderabad", "/jobs/all-jobs/in-hyderabad"],
        ["Jobs in Chennai", "/jobs/all-jobs/in-chennai"],
        ["Jobs in Pune", "/jobs/all-jobs/in-pune"],
      ],
    },
    {
      icon: Users,
      title: "For Job Seekers",
      links: [
        ["Login", "/login"],
        ["Register / Sign Up", "/register"],
        ["Find Jobs", "/jobs"],
        ["Create Resume", "/candidate/resume"],
        ["Saved Jobs", "/candidate/saved-jobs"],
      ],
    },
    {
      icon: Building2,
      title: "For Employers",
      links: [
        ["Employer Login", "/recruiter"],
        ["Post a Job", "/recruiter/jobs/new"],
        ["Recruiter Dashboard", "/recruiter/dashboard"],
        ["Candidate Search", "/recruiter/candidates"],
      ],
    },
    {
      icon: Info,
      title: "Company Information",
      links: [
        ["About Us", "/about"],
        ["Contact Us", "/contact"],
        ["Privacy Policy", "/privacy-policy"],
        ["Terms & Conditions", "/terms-conditions"],
        ["Cancellation & Refund Policy", "/cancellation-refund-policy"],
      ],
    },
    {
      icon: HelpCircle,
      title: "Help & Support",
      links: [
        ["Fraud Alert", "/fraud-alert"],
        ["Help Center", "/help-center"],
        ["Support", "/contact"],
      ],
    },
    {
      icon: ShieldCheck,
      title: "Legal & Policies",
      links: [
        ["Privacy Policy", "/privacy-policy"],
        ["Terms & Conditions", "/terms-conditions"],
        ["Cancellation & Refund Policy", "/cancellation-refund-policy"],
        ["Cookie Policy", "/cookie-policy"],
      ],
    },
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <ShieldCheck size={16} />
            Website Navigation
          </span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            Sitemap
          </h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            Quickly explore important pages, job categories, employer tools,
            candidate features and policy pages available on KitchenJobs.in.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sitemapGroups.map((group) => {
              const Icon = group.icon;

              return (
                <div
                  key={group.title}
                  className="group rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:bg-white hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                      <Icon size={22} />
                    </div>

                    <h2 className="heading-font text-xl font-bold">
                      {group.title}
                    </h2>
                  </div>

                  <div className="mt-6 space-y-3">
                    {group.links.map(([label, href]) => (
                      <a
                        key={label}
                        href={href}
                        className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm font-medium text-gray-600 transition-all duration-300 hover:translate-x-1 hover:bg-orange-50 hover:text-[#F97316]"
                      >
                        <span className="flex items-center gap-2">
                          <ChevronRight size={15} className="text-[#F97316]" />
                          {label}
                        </span>

                        <ExternalLink
                          size={14}
                          className="opacity-0 transition-all duration-300 group-hover:opacity-100"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-10 rounded-[2rem] bg-[#111827] p-8 text-white transition-all duration-300 hover:-translate-y-1">
            <h2 className="heading-font text-2xl font-extrabold">
              Looking for hospitality jobs?
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-300">
              Start exploring chef, cook, hotel, cafe, bakery and restaurant
              jobs across India.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                Browse Jobs
              </Link>

              <a
                href="/register"
                className="rounded-full border border-white/20 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
              >
                Create Account
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
