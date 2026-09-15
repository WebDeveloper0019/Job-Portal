import { getTranslations } from "next-intl/server";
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

export default async function SiteMap() {
  const t = await getTranslations("publicPages");
  const sitemapGroups = [
    {
      icon: BriefcaseBusiness,
      title: t("sitemap_8e2cd6e318"),
      links: [
        [t("sitemap_8bf7d9132c"), "/jobs/chef-jobs"],
        [t("sitemap_de5bc9d39d"), "/jobs/cook-jobs"],
        [t("sitemap_51a28eb05d"), "/jobs/bakery-jobs"],
        [t("sitemap_c4c93a6924"), "/jobs/hotel-jobs"],
        [t("sitemap_f5937572d7"), "/jobs/cafe-jobs"],
        [t("sitemap_378035a359"), "/jobs/restaurant-jobs"],
      ],
    },
    {
      icon: MapPin,
      title: t("sitemap_1beb473248"),
      links: [
        [t("sitemap_63726007dd"), "/jobs/all-jobs/in-delhi"],
        [t("sitemap_e5176338e6"), "/jobs/all-jobs/in-mumbai"],
        [t("sitemap_8bccfbce3a"), "/jobs/all-jobs/in-bangalore"],
        [t("sitemap_6d52ea41d3"), "/jobs/all-jobs/in-hyderabad"],
        [t("sitemap_d6c02411ac"), "/jobs/all-jobs/in-chennai"],
        [t("sitemap_558ffb48dd"), "/jobs/all-jobs/in-pune"],
      ],
    },
    {
      icon: Users,
      title: t("sitemap_1dd6e6b1ee"),
      links: [
        [t("sitemap_9d6322c1f4"), "/login"],
        [t("sitemap_bba54ee336"), "/register"],
        [t("sitemap_545d4c22f7"), "/jobs"],
        [t("sitemap_2ed68e6882"), "/candidate/resume"],
        [t("sitemap_6d722b3471"), "/candidate/saved-jobs"],
      ],
    },
    {
      icon: Building2,
      title: t("sitemap_d6e081cda7"),
      links: [
        [t("sitemap_408d2eea7a"), "/recruiter"],
        [t("sitemap_7b7729f15e"), "/recruiter/jobs/new"],
        [t("sitemap_0c8d8c92ac"), "/recruiter/dashboard"],
      ],
    },
    {
      icon: Info,
      title: t("sitemap_c1327eec10"),
      links: [
        [t("sitemap_5d8c71abc5"), "/about"],
        [t("sitemap_98b67063cf"), "/contact"],
        [t("sitemap_506ff39462"), "/privacy-policy"],
        [t("sitemap_173f5f9f26"), "/terms-conditions"],
        [t("sitemap_d5a3fb28c9"), "/cancellation-refund-policy"],
      ],
    },
    {
      icon: HelpCircle,
      title: t("sitemap_1f8ecc2426"),
      links: [
        [t("sitemap_8803a3291c"), "/fraud-alert"],
        [t("sitemap_a78cebc442"), "/help-center"],
        [t("sitemap_be91940b79"), "/contact"],
      ],
    },
    {
      icon: ShieldCheck,
      title: t("sitemap_524992b943"),
      links: [
        [t("sitemap_506ff39462"), "/privacy-policy"],
        [t("sitemap_173f5f9f26"), "/terms-conditions"],
        [t("sitemap_d5a3fb28c9"), "/cancellation-refund-policy"],
        [t("sitemap_ee290b3ddb"), "/cookie-policy"],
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
            {t("sitemap_097b2a0a86")}</span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            {t("sitemap_4db550cd98")}</h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            {t("sitemap_ce9e0fe1da")}</p>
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
              {t("sitemap_c6992424f1")}</h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-300">
              {t("sitemap_a15fdf2d88")}</p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
              >
                {t("sitemap_3be0e96e4d")}</Link>

              <Link
                href="/register"
                className="rounded-full border border-white/20 px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
              >
                {t("sitemap_0dffe234b4")}</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
