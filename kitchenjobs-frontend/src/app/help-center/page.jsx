import { getTranslations } from "next-intl/server";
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

export default async function HelpCenterPage() {
  const t = await getTranslations("publicPages");
  const categories = [
    {
      icon: UserCircle,
      title: t("help_center_181c3910ed"),
      desc: t("help_center_4fdd92897d"),
      links: [t("help_center_61d30d997d"), t("help_center_67df01e232"), t("help_center_e5b2f0da28")],
    },
    {
      icon: Building2,
      title: t("help_center_3a714196e0"),
      desc: t("help_center_90d6c16bbd"),
      links: [t("help_center_e81247e0e2"), t("help_center_b6891071d6"), t("help_center_32ec04aa71")],
    },
    {
      icon: WalletCards,
      title: t("help_center_8699bf1f24"),
      desc: t("help_center_f90e75b7b8"),
      links: [t("help_center_17aadc092f"), t("help_center_4f67fd09c3"), t("help_center_39b7ec1e84")],
    },
    {
      icon: Lock,
      title: t("help_center_8b26a8d1cd"),
      desc: t("help_center_9438354552"),
      links: [t("help_center_e0edfeb3a7"), t("help_center_47ef51eb46"), t("help_center_4b1d0adb11")],
    },
  ];

  const popularArticles = [
    [
      t("help_center_288443230e"),
      t("help_center_52f6d6f2d0"),
    ],
    [
      t("help_center_ceb4c8487b"),
      t("help_center_6a6a52da66"),
    ],
    [
      t("help_center_f097d078ae"),
      t("help_center_95ffc2e64a"),
    ],
    [
      t("help_center_428e4d4087"),
      t("help_center_cb2e66d216"),
    ],
    [
      t("help_center_d34c5bdb22"),
      t("help_center_10ab3eaefd"),
    ],
  ];

  const supportCards = [
    {
      icon: Mail,
      title: t("help_center_79bed99f1f"),
      desc: t("help_center_6ea287ee60"),
      action: "support@kitchenjobs.in",
      href: "mailto:support@kitchenjobs.in",
    },
    {
      icon: MessageCircle,
      title: t("help_center_5641d7b645"),
      desc: t("help_center_30a1c9faf8"),
      action: "Open Contact Page",
      href: "/contact",
    },
    {
      icon: BriefcaseBusiness,
      title: t("help_center_01c61c8006"),
      desc: t("help_center_d244c7d019"),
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
            {t("help_center_a78cebc442")}</span>

          <h1 className="heading-font mx-auto mt-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {t("help_center_597e4efe88")}</h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-gray-600 md:text-base">
            {t("help_center_be9667edac")}</p>

          <div className="mx-auto mt-9 max-w-3xl rounded-[2rem] border border-orange-100 bg-white p-4 shadow-[0_25px_70px_rgba(249,115,22,0.1)]">
            <div className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4 text-left">
              <Search size={22} className="text-[#F97316]" />

              <input
                type="text"
                placeholder={t("help_center_c3706c23f7")}
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
              />

              <button className="hidden rounded-full bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white transition-all duration-300 hover:bg-orange-600 md:inline-flex">
                {t("help_center_49c266baaa")}</button>
            </div>
          </div>
        </div>
      </section>

      {/* Help Categories */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]">
              {t("help_center_58b290ad1b")}</span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              {t("help_center_3b7126d885")}</h2>
          </div>

          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-5 py-3 text-sm font-bold text-gray-800 transition-all duration-300 hover:-translate-y-1 hover:text-[#F97316] hover:shadow-lg"
          >
            {t("help_center_39186f2593")}<ArrowRight size={16} />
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
              {t("help_center_c97df80066")}</span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              {t("help_center_12ce56b201")}</h2>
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
              title: t("help_center_6dff7450d2"),
              desc: t("help_center_b70c63f95a"),
              href: "/career-guide",
            },
            {
              icon: Building2,
              title: t("help_center_84a0956900"),
              desc: t("help_center_ae89943f6c"),
              href: "/employer-guide",
            },
            {
              icon: ShieldCheck,
              title: t("help_center_14250d088a"),
              desc: t("help_center_a70dc8acb8"),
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
                  {t("help_center_3b73900b8d")}<ArrowRight size={15} />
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
              {t("help_center_f8d47b82e2")}</span>

            <h2 className="heading-font mt-5 text-3xl font-extrabold md:text-4xl">
              {t("help_center_5ff7d19e75")}</h2>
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
            {t("help_center_a8bc062785")}</h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-orange-50">
            {t("help_center_e2f1d6680b")}</p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/contact"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#F97316] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {t("help_center_f8d47b82e2")}</Link>

            <Link
              href="/recruiter-faqs"
              className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
            >
              {t("help_center_381e78abb1")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}