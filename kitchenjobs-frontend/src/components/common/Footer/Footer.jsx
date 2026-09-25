"use client";

import Image from "next/image";
import Link from "next/link";
import { Mail, ShieldCheck } from "lucide-react";
import NewsletterSignup from "./NewsletterSignup";
import PlatformSocialLinks from "@/components/common/PlatformSocialLinks";
import { useLanguage } from "@/i18n/useLanguage";

const footerGroups = [
  {
    title: "For Candidates",
    titleKey: "forCandidates",
    links: [
      { label: "Browse Jobs", labelKey: "browseJobs", href: "/jobs" },
      { label: "Browse Internships", labelKey: "internships", href: "/internships" },
      { label: "Create Candidate Account", labelKey: "registerCandidate", href: "/register" },
      { label: "Candidate Login", labelKey: "login", href: "/login" },
      { label: "Companies", labelKey: "companies", href: "/companies" },
    ],
  },
  {
    title: "For Employers",
    titleKey: "forEmployers",
    links: [
      { label: "Start Hiring", labelKey: "startHiring", href: "/recruiter" },
      { label: "Create Recruiter Account", labelKey: "createRecruiterAccount", href: "/recruiter/register" },
      { label: "Hiring Solutions", labelKey: "hiringSolutions", href: "/hiring-solutions" },
      { label: "Contact Sales", labelKey: "contactSales", href: "/contact-sales" },
      { label: "Employer Guide", labelKey: "employerGuide", href: "/employer-guide" },
      { label: "Recruiter FAQs", labelKey: "recruiterFaqs", href: "/recruiter-faqs" },
    ],
  },
  {
    title: "Career Resources",
    titleKey: "careerResources",
    links: [
      { label: "Career Guide", labelKey: "careerAdvice", href: "/career-guide" },
      { label: "Resume Tips", labelKey: "buildYourResume", href: "/resume-tips" },
      { label: "Interview Tips", labelKey: "interviewPreparation", href: "/interview-tips" },
      { label: "Hospitality Blog", labelKey: "hospitalityBlog", href: "/blog" },
      { label: "Help Center", labelKey: "helpCenter", href: "/help-center" },
      { label: "Fraud Alert", labelKey: "fraudAlert", href: "/fraud-alert" },
    ],
  },
  {
    title: "KitchenJobs",
    links: [
      { label: "About Us", labelKey: "aboutUs", href: "/about" },
      { label: "Platform Guide", labelKey: "platformGuide", href: "/success-stories" },
      { label: "Contact Us", labelKey: "contactUs", href: "/contact" },
      { label: "Support", labelKey: "support", href: "mailto:support@kitchenjobs.in", external: true },
      { label: "Sales", labelKey: "sales", href: "mailto:sales@kitchenjobs.in", external: true },
    ],
  },
];

const linkClass =
  "block text-sm text-gray-400 transition hover:text-orange-400 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400";

export default function Footer() {
  const { localeHref, t } = useLanguage();
  const linkLabel = (link) => link.labelKey ? t(link.labelKey) : link.label;
  const groupTitle = (group) => group.titleKey ? t(group.titleKey) : group.title;
  return (
    <footer className="bg-[#111827] pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-white md:pb-0">
      <div className="mx-auto max-w-[1400px] px-4 md:px-6 lg:px-8">
        <div className="hidden gap-10 py-14 md:grid md:grid-cols-2 lg:grid-cols-[1.35fr_repeat(4,1fr)] lg:py-16">
          <div>
            <Link
              href={localeHref("/")}
              className="inline-flex rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              aria-label="KitchenJobs home"
            >
              <Image
                src="/images/logo/kitchenjobs.svg"
                alt="KitchenJobs.in"
                width={80}
                height={80}
                className="h-20 w-20 rounded-xl bg-white/95 object-contain px-3 py-2"
              />
            </Link>

           

            <div className="mt-6 space-y-3">
              <a
                href="mailto:support@kitchenjobs.in"
                className="inline-flex items-center gap-2 text-sm font-semibold text-gray-300 transition hover:text-orange-400"
              >
                <Mail size={16} />
                support@kitchenjobs.in
              </a>
              <Link
                href={localeHref("/fraud-alert")}
                className="flex w-fit items-center gap-2 text-sm font-semibold text-gray-300 transition hover:text-orange-400"
              >
                <ShieldCheck size={16} />
                {t("safetyWarning")}
              </Link>
            </div>
            <PlatformSocialLinks tone="dark" className="mt-6" />
          </div>

          {footerGroups.map((group) => (
            <nav key={group.title} aria-label={groupTitle(group)}>
              <h2 className="heading-font mb-5 font-semibold text-white">
                {groupTitle(group)}
              </h2>
              <ul className="space-y-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a href={link.href} className={linkClass}>
                        {linkLabel(link)}
                      </a>
                    ) : (
                      <Link href={localeHref(link.href)} className={linkClass}>
                        {linkLabel(link)}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="py-6 md:hidden">
          <div className="flex min-w-0 items-center justify-between gap-3 pb-5"><Link href={localeHref("/")} aria-label="KitchenJobs home" className="shrink-0"><Image src="/images/logo/kitchenjobs.svg" alt="KitchenJobs.in" width={52} height={52} className="h-13 w-13 rounded-xl bg-white object-contain p-1" /></Link><a href="mailto:support@kitchenjobs.in" className="min-w-0 truncate text-sm font-semibold text-slate-300">support@kitchenjobs.in</a></div>
          <PlatformSocialLinks tone="dark" className="pb-5" />
          <div className="divide-y divide-white/10 border-y border-white/10">{footerGroups.map((group) => <details key={group.title} className="group"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold marker:content-none">{groupTitle(group)}<span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center text-xl text-orange-400 transition group-open:rotate-45">+</span></summary><ul className="space-y-3 pb-5">{group.links.map((link) => <li key={link.label}>{link.external ? <a href={link.href} className={linkClass}>{linkLabel(link)}</a> : <Link href={localeHref(link.href)} className={linkClass}>{linkLabel(link)}</Link>}</li>)}</ul></details>)}</div>
        </div>

        <div className="hidden md:block"><NewsletterSignup /></div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 py-6 md:flex-row">
          <p className="text-sm text-gray-500">
            © {new Date().getFullYear()} KitchenJobs.in. {t("allRightsReserved")}
          </p>

          <nav
            aria-label={t("legalLinks")}
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-gray-400"
          >
            <Link href={localeHref("/privacy-policy")} className="hover:text-orange-400">
              {t("privacyPolicy")}
            </Link>
            <Link href={localeHref("/terms-conditions")} className="hover:text-orange-400">
              {t("termsConditions")}
            </Link>
            <Link
              href={localeHref("/cancellation-refund-policy")}
              className="hover:text-orange-400"
            >
              {t("cancellationRefundPolicy")}
            </Link>
            <Link href={localeHref("/cookie-policy")} className="hover:text-orange-400">
              {t("cookiePolicy")}
            </Link>
            <Link href={localeHref("/sitemap")} className="hover:text-orange-400">
              {t("sitemap")}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}


