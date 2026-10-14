/* eslint-disable @next/next/no-img-element -- article images use validated public R2 URLs */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock3, Headphones } from "lucide-react";
import { serverApiFetch } from "@/lib/serverApi";
import MarkdownArticle from "@/components/blog/MarkdownArticle";
import HelpArticleFeedback from "@/components/support/HelpArticleFeedback";

const loadArticle = async (slug) => {
  const response = await serverApiFetch(`/help-articles/${encodeURIComponent(slug)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Help article service unavailable.");
  const result = await response.json();
  return result.data?.article || null;
};

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await loadArticle(slug).catch(() => null);
  if (!article) return { title: "Help article" };
  return {
    title: article.seo?.title || article.title,
    description: article.seo?.description || article.summary,
    keywords: article.seo?.keywords?.length ? article.seo.keywords : article.keywords,
    alternates: article.seo?.canonicalUrl ? { canonical: article.seo.canonicalUrl } : undefined,
    robots: { index: article.seo?.robotsIndex !== false, follow: article.seo?.robotsFollow !== false },
    openGraph: { title: article.seo?.title || article.title, description: article.seo?.description || article.summary, images: article.coverImage?.url ? [{ url: article.coverImage.url, alt: article.coverImage.alt || article.title }] : undefined },
  };
}

export default async function HelpArticlePage({ params }) {
  const { slug } = await params;
  const article = await loadArticle(slug);
  if (!article) notFound();
  return <main className="min-h-[70vh] bg-[#FFFBF7] px-5 py-12">
    <article className="mx-auto max-w-4xl rounded-[2rem] border border-orange-100 bg-white p-7 shadow-sm sm:p-12">
      <Link href="/help-center" className="inline-flex items-center gap-2 text-sm font-bold text-orange-600"><ArrowLeft size={16} /> Back to Help Centre</Link>
            {article.coverImage?.url ? <div className="mt-8 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50"><img src={article.coverImage.url} alt={article.coverImage.alt || article.title} className="max-h-[440px] w-full object-contain" /></div> : null}
      <span className="mt-8 block text-xs font-bold uppercase tracking-[.18em] text-orange-600">{article.category.replaceAll("_", " ")}</span>
      <h1 className="heading-font mt-3 text-3xl font-extrabold leading-tight sm:text-5xl">{article.title}</h1>
      <p className="mt-5 text-lg leading-8 text-slate-600">{article.summary}</p>
      <div className="mt-5 flex items-center gap-2 text-xs text-slate-500"><Clock3 size={14} /> Reviewed {new Date(article.lastReviewedAt || article.updatedAt).toLocaleDateString()}</div>
      <div className="mt-9 border-t border-slate-100 pt-8"><MarkdownArticle content={article.content} /></div>
      {article.faqs?.length ? <section className="mt-10 border-t border-slate-100 pt-8"><h2 className="text-2xl font-extrabold">Frequently asked questions</h2><div className="mt-5 space-y-3">{article.faqs.map((faq, index) => <details key={`${faq.question}-${index}`} className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer font-bold">{faq.question}</summary><p className="mt-3 text-sm leading-7 text-slate-600">{faq.answer}</p></details>)}</div></section> : null}
      {article.relatedArticles?.length ? <section className="mt-10 border-t border-slate-100 pt-8"><h2 className="text-xl font-extrabold">Related help</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{article.relatedArticles.map((item) => <Link key={item._id} href={`/help-center/${item.slug}`} className="flex items-center justify-between gap-3 rounded-xl border border-orange-100 p-4 font-bold hover:bg-orange-50">{item.title}<ArrowRight size={15} className="shrink-0 text-orange-500" /></Link>)}</div></section> : null}
      <HelpArticleFeedback slug={article.slug} />
      <div className="mt-10 rounded-2xl bg-orange-50 p-6"><Headphones className="text-orange-600" /><h2 className="mt-3 font-extrabold">This article did not solve the problem?</h2><p className="mt-1 text-sm text-slate-600">Create a private request and continue directly with the KitchenJobs support team.</p><Link href={`/support/new?subject=${encodeURIComponent(`Help with: ${article.title}`.slice(0, 180))}`} className="mt-4 inline-flex rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white">None of these helped — create a ticket</Link></div>
    </article>
  </main>;
}
