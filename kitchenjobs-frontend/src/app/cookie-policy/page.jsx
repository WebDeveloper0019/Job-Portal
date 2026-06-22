import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Cookie,
  FileText,
  Lock,
  Mail,
  Settings,
  ShieldCheck,
  Sparkles,
  ToggleLeft,
  UserCheck,
} from "lucide-react";

export default function CookiesPage() {
  const cookieTypes = [
    {
      icon: Lock,
      title: "Essential Cookies",
      desc: "Required for login, security, session management and basic website functionality.",
    },
    {
      icon: BarChart3,
      title: "Analytics Cookies",
      desc: "Help us understand how visitors use KitchenJobs.in so we can improve performance.",
    },
    {
      icon: Settings,
      title: "Preference Cookies",
      desc: "Remember user choices such as location preference, saved filters and browsing settings.",
    },
    {
      icon: UserCheck,
      title: "Personalization Cookies",
      desc: "Support better job recommendations, relevant content and improved user experience.",
    },
  ];

  const sections = [
    [
      "What Are Cookies?",
      "Cookies are small text files stored on your device when you visit a website. They help websites remember information about your visit and improve your browsing experience.",
    ],
    [
      "Why We Use Cookies",
      "KitchenJobs.in may use cookies to keep users signed in, improve website performance, remember preferences, analyze traffic and provide a better job search experience.",
    ],
    [
      "Third-Party Cookies",
      "We may use trusted third-party tools for analytics, security, performance monitoring or communication. These tools may place cookies according to their own policies.",
    ],
    [
      "Managing Cookies",
      "You can manage or disable cookies through your browser settings. However, disabling essential cookies may affect login, account access and some platform features.",
    ],
    [
      "Updates To This Policy",
      "KitchenJobs.in may update this Cookie Policy from time to time. Any changes will be posted on this page with the latest review date.",
    ],
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <Sparkles size={16} />
            Cookie Policy
          </span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            Cookie Policy
          </h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            This Cookie Policy explains how KitchenJobs.in uses cookies and
            similar technologies to improve security, performance,
            personalization and your overall browsing experience.
          </p>

          <p className="mt-4 text-sm font-semibold text-[#F97316]">
            Last Reviewed Date: 15/11/2025
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="space-y-6 text-sm leading-8 text-gray-600 md:text-base">
            <p>
              KitchenJobs.in uses cookies to provide a safer, faster and more
              personalized experience for candidates, recruiters and visitors.
              By continuing to use our website, you agree to the use of cookies
              as described in this policy.
            </p>

            <p>
              Cookies help us remember your preferences, improve job search,
              protect accounts and understand how users interact with our
              platform.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {cookieTypes.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group rounded-3xl border border-orange-100 bg-white p-7 transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition-all duration-300 group-hover:bg-[#F97316] group-hover:text-white">
                    <Icon size={22} />
                  </div>

                  <h2 className="heading-font mt-5 text-xl font-bold">
                    {item.title}
                  </h2>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 space-y-8">
            {sections.map(([title, text]) => (
              <div
                key={title}
                className="rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(249,115,22,0.1)]"
              >
                <h3 className="heading-font text-xl font-bold text-[#111827]">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {text}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-3xl border border-orange-200 bg-orange-50 p-6">
            <div className="flex items-start gap-4">
              <ToggleLeft className="mt-1 text-[#F97316]" size={26} />

              <div>
                <h3 className="heading-font text-lg font-bold">
                  Cookie Control
                </h3>

                <p className="mt-2 text-sm leading-7 text-gray-600">
                  You can control cookies through your browser settings. Some
                  features such as account login, saved jobs and recruiter
                  dashboard access may not work properly if essential cookies
                  are disabled.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 rounded-[2rem] bg-[#111827] p-8 text-white">
            <Mail className="text-[#F97316]" size={32} />

            <h2 className="heading-font mt-5 text-2xl font-extrabold">
              Contact Us
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-300">
              If you have any questions about this Cookie Policy, please
              contact the KitchenJobs.in support team.
            </p>

            <a
              href="mailto:support@kitchenjobs.in"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
            >
              support@kitchenjobs.in
              <ArrowRight size={15} />
            </a>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/privacy-policy"
              className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-5 py-3 text-sm font-bold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316] hover:shadow-lg"
            >
              <ShieldCheck size={16} />
              Privacy Policy
            </Link>

            <Link
              href="/terms-conditions"
              className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-5 py-3 text-sm font-bold text-gray-700 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316] hover:shadow-lg"
            >
              <FileText size={16} />
              Terms & Conditions
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}