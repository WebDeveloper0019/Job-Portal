"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock, ExternalLink, Loader2, Share2, User } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import MarkdownArticle, { getArticleHeadings } from "@/components/blog/MarkdownArticle";

export default function SingleBlogPage({ params, initialData = null }) {
  const { slug } = use(params);
  const { language, localeHref, t, formatDate } = useLanguage();
  const [data, setData] = useState(initialData);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch(`/blogs/${encodeURIComponent(slug)}?language=${encodeURIComponent(language)}`)
      .then((response) => readApiJson(response, t("blogLoadError")))
      .then((result) => { if (active) { setData(result.data); setError(""); } })
      .catch((requestError) => { if (active) setError(requestError.message || t("blogLoadError")); });
    return () => { active = false; };
  }, [slug, language, t]);

  const headings = useMemo(() => getArticleHeadings(data?.post?.content), [data?.post?.content]);
  const share = async () => {
    const details = { title: data?.post?.title || document.title, url: window.location.href };
    if (navigator.share) await navigator.share(details).catch(() => {});
    else await navigator.clipboard?.writeText(details.url).catch(() => {});
  };

  if (!data && !error) return <main className="grid min-h-[60vh] place-items-center"><Loader2 className="animate-spin text-orange-500" size={34} /></main>;
  if (error) return <main className="mx-auto max-w-4xl px-5 py-20"><div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-red-700">{error}</div><Link href={localeHref("/blog")} className="mt-5 inline-flex font-bold text-orange-600">{t("backToBlog")}</Link></main>;

  const { post, related = [] } = data;
  const editorial = post.editorial || {};
  const readTime = t("minuteRead", { count: Number(post.readTimeMinutes || 1) });
  return <main className="body-font bg-[#FFFBF7] text-[#111827]">
    <section className="relative overflow-hidden bg-[#FFF7ED]"><div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" /><div className="relative mx-auto max-w-5xl px-5 py-16 lg:px-8"><Link href={localeHref("/blog")} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-orange-600"><ArrowLeft size={16} />{t("backToBlog")}</Link><div className="mt-8"><span className="inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-100 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-orange-700"><BookOpen size={14} />{post.categoryLabel}</span><h1 className="heading-font mt-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">{post.title}</h1><p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">{post.excerpt}</p><div className="mt-7 flex flex-wrap gap-5 text-sm text-gray-500"><span className="flex items-center gap-2"><User size={16} className="text-orange-600" />{post.author}</span><span className="flex items-center gap-2"><CalendarDays size={16} className="text-orange-600" />{formatDate(post.publishedAt)}</span><span className="flex items-center gap-2"><Clock size={16} className="text-orange-600" />{readTime}</span></div></div></div></section>
    <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8"><div className="overflow-hidden rounded-[2rem] border border-orange-100 bg-white shadow-sm">{post.coverImage?.url ? <div className="relative aspect-video overflow-hidden bg-orange-50"><Image src={post.coverImage.url} alt={post.coverImage.alt || post.title} fill sizes="(min-width: 1024px) 1152px, 100vw" className="object-cover" priority /></div> : null}<div className="grid gap-10 p-6 md:p-10 lg:grid-cols-[1fr_280px]"><article className="space-y-9">{post.summary ? <div className="rounded-3xl border border-orange-100 bg-orange-50/60 p-6"><h2 className="heading-font text-xl font-bold">{t("articleSummary")}</h2><p className="mt-3 text-sm leading-8 text-gray-700">{post.summary}</p></div> : null}{editorial.authorName ? <section className="rounded-3xl border border-emerald-100 bg-emerald-50/50 p-6"><div className="flex gap-3"><CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={22} /><div><h2 className="font-black text-gray-900">{t("editorialResponsibility")}</h2><p className="mt-2 text-sm leading-7 text-gray-700"><strong>{t("writtenBy")}:</strong> {editorial.authorName}</p>{editorial.authorBio ? <p className="mt-1 text-sm leading-7 text-gray-600">{editorial.authorBio}</p> : null}{editorial.reviewerName ? <p className="mt-2 text-sm text-gray-700"><strong>{t("reviewedBy")}:</strong> {editorial.reviewerName}{editorial.reviewedAt ? ` · ${formatDate(editorial.reviewedAt)}` : ""}</p> : null}</div></div></section> : null}<MarkdownArticle content={post.content} />{post.faqs?.length ? <section className="rounded-3xl border border-orange-100 bg-orange-50/40 p-6"><h2 className="heading-font text-2xl font-bold">{t("blogFaqTitle")}</h2><div className="mt-5 space-y-4">{post.faqs.map((faq) => <details key={faq.question} className="rounded-2xl border border-orange-100 bg-white p-5"><summary className="cursor-pointer font-bold text-gray-900">{faq.question}</summary><p className="mt-3 whitespace-pre-line text-sm leading-7 text-gray-600">{faq.answer}</p></details>)}</div></section> : null}{post.finalThought ? <div className="rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6"><h2 className="heading-font text-xl font-bold">{t("finalThought")}</h2><p className="mt-3 text-sm leading-8 text-gray-600">{post.finalThought}</p></div> : null}{editorial.sources?.length ? <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6"><h2 className="heading-font text-xl font-bold">{t("sourcesReferences")}</h2><ul className="mt-4 space-y-3">{editorial.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 text-sm font-semibold text-orange-700 hover:underline">{source.title}<ExternalLink size={14} className="mt-1 shrink-0" /></a></li>)}</ul>{editorial.correctionNote ? <p className="mt-5 border-t border-slate-200 pt-4 text-sm leading-7 text-gray-600"><strong>{t("correctionNote")}:</strong> {editorial.correctionNote}</p> : null}</section> : null}</article><aside>{headings.length ? <div className="sticky top-28 rounded-3xl border border-orange-100 bg-[#FFFBF7] p-6"><BookOpen className="text-orange-600" size={28} /><h2 className="heading-font mt-4 text-xl font-bold">{t("inThisArticle")}</h2><ul className="mt-4 space-y-3 text-sm text-gray-600">{headings.map((heading) => <li key={heading} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />{heading}</li>)}</ul><button type="button" onClick={share} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-bold text-white"><Share2 size={16} />{t("shareArticle")}</button></div> : null}</aside></div></div>
      {related.length ? <div className="mt-16"><span className="text-sm font-bold text-orange-600">{t("relatedArticles")}</span><h2 className="heading-font mt-2 text-3xl font-extrabold">{t("keepReading")}</h2><div className="mt-8 grid gap-6 md:grid-cols-3">{related.map((item) => <Link key={item.id} href={localeHref(`/blog/${item.slug}`)} className="group overflow-hidden rounded-[2rem] border border-orange-100 bg-white">{item.coverImage?.url ? <div className="relative h-44 overflow-hidden bg-orange-50"><Image src={item.coverImage.url} alt={item.coverImage.alt || item.title} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition duration-300 group-hover:scale-105" /></div> : null}<div className="p-5"><span className="text-xs font-bold text-orange-600">{item.categoryLabel}</span><h3 className="heading-font mt-2 text-lg font-bold leading-snug">{item.title}</h3><span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-orange-600">{t("readMore")}<ArrowRight size={14} /></span></div></Link>)}</div></div> : null}
    </section>
  </main>;
}
