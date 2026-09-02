"use client";

import Link from "next/link";
import Image from "next/image";
import { getBlogsForLocale } from "@/data/blogs";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  User,
  Share2,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { notFound } from "next/navigation";
import { use } from "react";
import { useLanguage } from "@/i18n/useLanguage";

export default function SingleBlogPage({ params }) {
  const { language, localeHref, t } = useLanguage();
  const blogs = getBlogsForLocale(language);
  const { slug } = use(params);

  const blog = blogs.find((item) => item.slug === slug);

  if (!blog) {
    notFound();
  }

  const relatedBlogs = blogs
    .filter((item) => item.slug !== blog.slug)
    .slice(0, 3);

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-5xl px-5 py-16 lg:px-8">
          <Link
            href={localeHref("/blog")}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm transition-all duration-300 hover:-translate-x-1"
          >
            <ArrowLeft size={16} />
            {t("backToBlog")}
          </Link>

          <div className="mt-8">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-bold text-[#F97316] shadow-sm">
              {blog.category}
            </span>

            <h1 className="heading-font mt-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {blog.title}
            </h1>

            <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
              {blog.excerpt}
            </p>

            <div className="mt-7 flex flex-wrap gap-5 text-sm text-gray-500">
              <span className="flex items-center gap-2">
                <User size={16} className="text-[#F97316]" />
                {blog.author}
              </span>

              <span className="flex items-center gap-2">
                <CalendarDays size={16} className="text-[#F97316]" />
                {blog.date}
              </span>

              <span className="flex items-center gap-2">
                <Clock size={16} className="text-[#F97316]" />
                {blog.readTime}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="overflow-hidden rounded-[2rem] border border-orange-100 bg-white shadow-[0_25px_70px_rgba(249,115,22,0.08)]">
          <div className="relative h-[280px] bg-orange-50 md:h-[430px]">
            <Image
              src={blog.image}
              alt={blog.title}
              fill
              sizes="(min-width: 1024px) 1152px, 100vw"
              className="object-cover"
              priority
            />
          </div>

          <div className="grid gap-10 p-6 md:p-10 lg:grid-cols-[1fr_280px]">
            <article className="space-y-9">
              {blog.content.map((section) => (
                <div key={section.heading}>
                  <h2 className="heading-font text-2xl font-extrabold">
                    {section.heading}
                  </h2>

                  <p className="mt-4 text-sm leading-8 text-gray-600 md:text-base">
                    {section.text}
                  </p>
                </div>
              ))}

              <div className="rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6">
                <h3 className="heading-font text-xl font-bold">
                  {t("finalThought")}
                </h3>

                <p className="mt-3 text-sm leading-8 text-gray-600">
                  {t("blogFinalThought")}
                </p>
              </div>
            </article>

            <aside className="space-y-5">
              <div className="sticky top-28 rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6">
                <BookOpen className="text-[#F97316]" size={28} />

                <h3 className="heading-font mt-4 text-xl font-bold">
                  {t("articleSummary")}
                </h3>

                <ul className="mt-4 space-y-3 text-sm text-gray-600">
                  {blog.content.map((section) => (
                    <li key={section.heading} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                      {section.heading}
                    </li>
                  ))}
                </ul>

                <button className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#F97316] px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-orange-600">
                  <Share2 size={16} />
                  {t("shareArticle")}
                </button>
              </div>
            </aside>
          </div>
        </div>

        <div className="mt-16">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-[#F97316]">
                {t("relatedArticles")}
              </span>
              <h2 className="heading-font mt-2 text-3xl font-extrabold">
                {t("keepReading")}
              </h2>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {relatedBlogs.map((item) => (
              <Link
                key={item.slug}
                href={localeHref(`/blog/${item.slug}`)}
                className="group overflow-hidden rounded-[2rem] border border-orange-100 bg-white transition-all duration-300 hover:-translate-y-3 hover:border-orange-200 hover:shadow-[0_30px_80px_rgba(249,115,22,0.14)]"
              >
                <div className="relative h-44 overflow-hidden bg-orange-50">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-all duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="p-5">
                  <span className="text-xs font-bold text-[#F97316]">
                    {item.category}
                  </span>

                  <h3 className="heading-font mt-2 text-lg font-bold leading-snug">
                    {item.title}
                  </h3>

                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#F97316]">
                    {t("readMore")} <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
