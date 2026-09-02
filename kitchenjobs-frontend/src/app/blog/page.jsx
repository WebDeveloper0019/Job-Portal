"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  Search,
  Sparkles,
} from "lucide-react";
import { getBlogsForLocale } from "../../data/blogs";
import { useLanguage } from "@/i18n/useLanguage";

export default function BlogPage() {
  const { language, localeHref, t } = useLanguage();
  const blogs = getBlogsForLocale(language);
  const featuredBlog = blogs[0];
  const categories = [
    t("all"), t("resumeTips"), t("interviewGuide"), t("careerAdvice"),
    t("bakeryJobs"), t("chefJobs"), t("hiringTips"),
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <Sparkles size={16} />
            {t("kitchenJobsBlog")}
          </span>

          <div className="mt-6 grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-end">
            <div>
              <h1 className="heading-font text-4xl font-extrabold tracking-tight md:text-5xl">
                {t("blogHeroTitle")}
              </h1>

              <p className="mt-5 max-w-2xl text-sm leading-7 text-gray-600 md:text-base">
                {t("blogHeroDescription")}
              </p>
            </div>

            <div className="rounded-3xl border border-orange-100 bg-white p-3 shadow-[0_20px_60px_rgba(249,115,22,0.1)]">
              <div className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4">
                <Search size={20} className="text-[#F97316]" />
                <input
                  type="text"
                  placeholder={t("searchArticles")}
                  className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="flex gap-3 overflow-x-auto pb-2">
          {categories.map((item) => (
            <button
              key={item}
              className="whitespace-nowrap rounded-full border border-orange-100 bg-white px-5 py-2 text-sm font-semibold text-gray-600 transition-all duration-300 hover:border-[#F97316] hover:bg-orange-50 hover:text-[#F97316]"
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <Link
            href={localeHref(`/blog/${featuredBlog.slug}`)}
            className="group overflow-hidden rounded-[2rem] border border-orange-100 bg-white shadow-[0_25px_70px_rgba(249,115,22,0.08)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_35px_90px_rgba(249,115,22,0.14)]"
          >
            <div className="relative h-72 overflow-hidden bg-orange-50">
              <Image
                src={featuredBlog.image}
                alt={featuredBlog.title}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover transition-all duration-500 group-hover:scale-105"
                priority
              />
            </div>

            <div className="p-7">
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#F97316]">
                {t("featuredArticle")}
              </span>

              <h2 className="heading-font mt-4 text-3xl font-extrabold leading-tight">
                {featuredBlog.title}
              </h2>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {featuredBlog.excerpt}
              </p>

              <div className="mt-5 flex flex-wrap gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <CalendarDays size={14} /> {featuredBlog.date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={14} /> {featuredBlog.readTime}
                </span>
              </div>

              <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#F97316]">
                {t("readArticle")} <ArrowRight size={16} />
              </span>
            </div>
          </Link>

          <div className="grid gap-5">
            {blogs.slice(1, 4).map((blog) => (
              <Link
                key={blog.slug}
                href={localeHref(`/blog/${blog.slug}`)}
                className="group grid gap-4 rounded-3xl border border-orange-100 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_25px_60px_rgba(249,115,22,0.12)] sm:grid-cols-[150px_1fr]"
              >
                <div className="relative h-36 overflow-hidden rounded-2xl bg-orange-50">
                  <Image
                    src={blog.image}
                    alt={blog.title}
                    fill
                    sizes="150px"
                    className="object-cover transition-all duration-500 group-hover:scale-105"
                  />
                </div>

                <div>
                  <span className="text-xs font-bold text-[#F97316]">
                    {blog.category}
                  </span>

                  <h3 className="heading-font mt-2 text-lg font-bold leading-snug">
                    {blog.title}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-600">
                    {blog.excerpt}
                  </p>

                  <p className="mt-3 text-xs text-gray-500">
                    {blog.date} • {blog.readTime}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-16">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-[#F97316]">
                {t("latestArticles")}
              </span>
              <h2 className="heading-font mt-2 text-3xl font-extrabold">
                {t("exploreCareerGuides")}
              </h2>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {blogs.map((blog) => (
              <Link
                key={blog.slug}
                href={localeHref(`/blog/${blog.slug}`)}
                className="group overflow-hidden rounded-[2rem] border border-orange-100 bg-white transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="relative h-52 overflow-hidden bg-orange-50">
                  <Image
                    src={blog.image}
                    alt={blog.title}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-all duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="p-6">
                  <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#F97316]">
                    {blog.category}
                  </span>

                  <h3 className="heading-font mt-4 text-xl font-bold leading-snug">
                    {blog.title}
                  </h3>

                  <p className="mt-3 line-clamp-3 text-sm leading-7 text-gray-600">
                    {blog.excerpt}
                  </p>

                  <div className="mt-5 flex items-center justify-between text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Clock size={14} /> {blog.readTime}
                    </span>

                    <span className="flex items-center gap-1 font-bold text-[#F97316]">
                      {t("read")} <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-16 rounded-[2rem] bg-[#111827] p-8 text-white md:p-10">
          <BookOpen className="text-[#F97316]" size={36} />

          <h2 className="heading-font mt-5 text-3xl font-extrabold">
            {t("wantBetterCareerTips")}
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-300">
            {t("careerTipsDescription")}
          </p>

          <Link
            href={localeHref("/jobs")}
            className="mt-6 inline-flex rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600"
          >
            {t("browseJobs")}
          </Link>
        </div>
      </section>
    </main>
  );
}
