"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, CalendarDays, Clock, Loader2, Search, Sparkles } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

export default function BlogPage({ initialData = null }) {
  const { language, localeHref, t, formatDate } = useLanguage();
  const [posts, setPosts] = useState(initialData?.posts || []);
  const [categories, setCategories] = useState(initialData?.categories || []);
  const [keyword, setKeyword] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const query = new URLSearchParams({ limit: "30", language });
        if (keyword.trim()) query.set("keyword", keyword.trim());
        if (selectedCategory) query.set("category", selectedCategory);
        const response = await apiFetch(`/blogs?${query}`);
        const result = await readApiJson(response, t("blogLoadError"));
        if (active) {
          setPosts(result.data?.posts || []);
          setCategories(result.data?.categories || []);
          setError("");
        }
      } catch (requestError) {
        if (active) setError(requestError.message || t("blogLoadError"));
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [keyword, selectedCategory, language, t]);

  const featuredBlog = useMemo(() => posts.find((post) => post.isFeatured) || posts[0], [posts]);
  const sidePosts = posts.filter((post) => post.id !== featuredBlog?.id).slice(0, 3);
  const dateFor = (post) => post.publishedAt ? formatDate(post.publishedAt) : "";
  const readTimeFor = (post) => t("minuteRead", { count: Number(post.readTimeMinutes || 1) });

  return <main className="body-font bg-[#FFFBF7] text-[#111827]">
    <section className="relative overflow-hidden bg-[#FFF7ED]"><div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" /><div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" /><div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8"><span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm"><Sparkles size={16} />{t("kitchenJobsBlog")}</span><div className="mt-6 grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-end"><div><h1 className="heading-font text-4xl font-extrabold tracking-tight md:text-5xl">{t("blogHeroTitle")}</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-gray-600 md:text-base">{t("blogHeroDescription")}</p></div><label className="rounded-3xl border border-orange-100 bg-white p-3 shadow-[0_20px_60px_rgba(249,115,22,0.1)]"><span className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4"><Search size={20} className="text-[#F97316]" /><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder={t("searchArticles")} className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400" /></span></label></div></div></section>
    <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
      <div className="flex gap-3 overflow-x-auto pb-2"><button onClick={() => setSelectedCategory("")} className={`whitespace-nowrap rounded-full border px-5 py-2 text-sm font-semibold ${!selectedCategory ? "border-orange-500 bg-orange-50 text-orange-600" : "border-orange-100 bg-white text-gray-600"}`}>{t("all")}</button>{categories.map((category) => <button key={category.slug} onClick={() => setSelectedCategory(category.slug)} className={`whitespace-nowrap rounded-full border px-5 py-2 text-sm font-semibold ${selectedCategory === category.slug ? "border-orange-500 bg-orange-50 text-orange-600" : "border-orange-100 bg-white text-gray-600"}`}>{category.name}</button>)}</div>
      {loading ? <div className="grid min-h-64 place-items-center text-sm font-semibold text-gray-500"><span className="flex items-center gap-2"><Loader2 className="animate-spin text-orange-500" />{t("loadingArticles")}</span></div> : null}
      {error ? <div className="mt-8 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm font-semibold text-red-700">{error}</div> : null}
      {!loading && !error && !posts.length ? <div className="mt-8 rounded-2xl border border-dashed border-orange-200 bg-white p-12 text-center text-gray-500">{t("noArticlesPublished")}</div> : null}
      {!loading && !error && featuredBlog ? <>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]"><BlogFeature post={featuredBlog} localeHref={localeHref} t={t} date={dateFor(featuredBlog)} readTime={readTimeFor(featuredBlog)} /><div className="grid gap-5">{sidePosts.map((post) => <BlogSideCard key={post.id} post={post} localeHref={localeHref} date={dateFor(post)} readTime={readTimeFor(post)} />)}</div></div>
        <div className="mt-16"><span className="text-sm font-bold text-[#F97316]">{t("latestArticles")}</span><h2 className="heading-font mt-2 text-3xl font-extrabold">{t("exploreCareerGuides")}</h2><div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{posts.map((post) => <BlogCard key={post.id} post={post} localeHref={localeHref} t={t} readTime={readTimeFor(post)} />)}</div></div>
      </> : null}
      <div className="mt-16 rounded-[2rem] bg-[#111827] p-8 text-white md:p-10"><BookOpen className="text-[#F97316]" size={36} /><h2 className="heading-font mt-5 text-3xl font-extrabold">{t("wantBetterCareerTips")}</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-gray-300">{t("careerTipsDescription")}</p><Link href={localeHref("/jobs")} className="mt-6 inline-flex rounded-full bg-[#F97316] px-6 py-3 text-sm font-bold text-white">{t("browseJobs")}</Link></div>
    </section>
  </main>;
}

function Cover({ post, sizes, priority = false }) { return post.coverImage?.url ? <Image src={post.coverImage.url} alt={post.coverImage.alt || post.title} fill sizes={sizes} priority={priority} className="object-cover transition duration-300 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-orange-300"><BookOpen size={42} /></div>; }
function BlogFeature({ post, localeHref, t, date, readTime }) { return <Link href={localeHref(`/blog/${post.slug}`)} className="group overflow-hidden rounded-[2rem] border border-orange-100 bg-white shadow-sm"><div className="relative h-72 overflow-hidden bg-orange-50"><Cover post={post} sizes="(min-width: 1024px) 50vw, 100vw" priority /></div><div className="p-7"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">{t("featuredArticle")}</span><h2 className="heading-font mt-4 text-3xl font-extrabold leading-tight">{post.title}</h2><p className="mt-3 text-sm leading-7 text-gray-600">{post.excerpt}</p><div className="mt-5 flex gap-4 text-xs text-gray-500"><span className="flex items-center gap-1"><CalendarDays size={14} />{date}</span><span className="flex items-center gap-1"><Clock size={14} />{readTime}</span></div><span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-orange-600">{t("readArticle")}<ArrowRight size={16} /></span></div></Link>; }
function BlogSideCard({ post, localeHref, date, readTime }) { return <Link href={localeHref(`/blog/${post.slug}`)} className="group grid gap-4 rounded-3xl border border-orange-100 bg-white p-4 sm:grid-cols-[150px_1fr]"><div className="relative h-36 overflow-hidden rounded-2xl bg-orange-50"><Cover post={post} sizes="150px" /></div><div><span className="text-xs font-bold text-orange-600">{post.categoryLabel}</span><h3 className="heading-font mt-2 text-lg font-bold leading-snug">{post.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-600">{post.excerpt}</p><p className="mt-3 text-xs text-gray-500">{date} • {readTime}</p></div></Link>; }
function BlogCard({ post, localeHref, t, readTime }) { return <Link href={localeHref(`/blog/${post.slug}`)} className="group overflow-hidden rounded-[2rem] border border-orange-100 bg-white"><div className="relative h-52 overflow-hidden bg-orange-50"><Cover post={post} sizes="(min-width: 1024px) 33vw, 100vw" /></div><div className="p-6"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">{post.categoryLabel}</span><h3 className="heading-font mt-4 text-xl font-bold leading-snug">{post.title}</h3><p className="mt-3 line-clamp-3 text-sm leading-7 text-gray-600">{post.excerpt}</p><div className="mt-5 flex items-center justify-between text-xs text-gray-500"><span className="flex items-center gap-1"><Clock size={14} />{readTime}</span><span className="flex items-center gap-1 font-bold text-orange-600">{t("read")}<ArrowRight size={14} /></span></div></div></Link>; }
