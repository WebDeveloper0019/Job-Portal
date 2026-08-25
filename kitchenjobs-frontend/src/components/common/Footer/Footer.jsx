import Image from "next/image";
import Link from "next/link";
import { Mail, ShieldCheck } from "lucide-react";
import NewsletterSignup from "./NewsletterSignup";

const footerGroups = [
  {
    title: "For Candidates",
    links: [
      { label: "Browse Jobs", href: "/jobs" },
      { label: "Browse Internships", href: "/internships" },
      { label: "Create Candidate Account", href: "/register" },
      { label: "Candidate Login", href: "/login" },
      { label: "Companies", href: "/companies" },
    ],
  },
  {
    title: "For Employers",
    links: [
      { label: "Start Hiring", href: "/recruiter" },
      { label: "Create Recruiter Account", href: "/recruiter/register" },
      { label: "Hiring Solutions", href: "/hiring-solutions" },
      { label: "Contact Sales", href: "/contact-sales" },
      { label: "Employer Guide", href: "/employer-guide" },
      { label: "Recruiter FAQs", href: "/recruiter-faqs" },
    ],
  },
  {
    title: "Career Resources",
    links: [
      { label: "Career Guide", href: "/career-guide" },
      { label: "Resume Tips", href: "/resume-tips" },
      { label: "Interview Tips", href: "/interview-tips" },
      { label: "Hospitality Blog", href: "/blog" },
      { label: "Help Center", href: "/help-center" },
      { label: "Fraud Alert", href: "/fraud-alert" },
    ],
  },
  {
    title: "KitchenJobs",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Platform Guide", href: "/success-stories" },
      { label: "Contact Us", href: "/contact" },
      { label: "Support", href: "mailto:support@kitchenjobs.in", external: true },
      { label: "Sales", href: "mailto:sales@kitchenjobs.in", external: true },
    ],
  },
];

const linkClass =
  "block text-sm text-gray-400 transition hover:text-orange-400 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400";

export default function Footer() {
  return (
    <footer className="bg-[#111827] pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-white md:pb-0">
      <div className="mx-auto max-w-[1400px] px-4 md:px-6 lg:px-8">
        <div className="hidden gap-10 py-14 md:grid md:grid-cols-2 lg:grid-cols-[1.35fr_repeat(4,1fr)] lg:py-16">
          <div>
            <Link
              href="/"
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
                href="/fraud-alert"
                className="flex w-fit items-center gap-2 text-sm font-semibold text-gray-300 transition hover:text-orange-400"
              >
                <ShieldCheck size={16} />
                Job-safety and fraud guidance
              </Link>
            </div>
          </div>

          {footerGroups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="heading-font mb-5 font-semibold text-white">
                {group.title}
              </h2>
              <ul className="space-y-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a href={link.href} className={linkClass}>
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="py-6 md:hidden">
          <div className="flex min-w-0 items-center justify-between gap-3 pb-5"><Link href="/" aria-label="KitchenJobs home" className="shrink-0"><Image src="/images/logo/kitchenjobs.svg" alt="KitchenJobs.in" width={52} height={52} className="h-13 w-13 rounded-xl bg-white object-contain p-1" /></Link><a href="mailto:support@kitchenjobs.in" className="min-w-0 truncate text-sm font-semibold text-slate-300">support@kitchenjobs.in</a></div>
          <div className="divide-y divide-white/10 border-y border-white/10">{footerGroups.map((group) => <details key={group.title} className="group"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold marker:content-none">{group.title}<span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center text-xl text-orange-400 transition group-open:rotate-45">+</span></summary><ul className="space-y-3 pb-5">{group.links.map((link) => <li key={link.label}>{link.external ? <a href={link.href} className={linkClass}>{link.label}</a> : <Link href={link.href} className={linkClass}>{link.label}</Link>}</li>)}</ul></details>)}</div>
        </div>

        <div className="hidden md:block"><NewsletterSignup /></div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 py-6 md:flex-row">
          <p className="text-sm text-gray-500">
            © {new Date().getFullYear()} KitchenJobs.in. All rights reserved.
          </p>

          <nav
            aria-label="Legal links"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-gray-400"
          >
            <Link href="/privacy-policy" className="hover:text-orange-400">
              Privacy Policy
            </Link>
            <Link href="/terms-conditions" className="hover:text-orange-400">
              Terms &amp; Conditions
            </Link>
            <Link
              href="/cancellation-refund-policy"
              className="hover:text-orange-400"
            >
              Cancellation &amp; Refund Policy
            </Link>
            <Link href="/cookie-policy" className="hover:text-orange-400">
              Cookie Policy
            </Link>
            <Link href="/sitemap" className="hover:text-orange-400">
              Sitemap
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}


