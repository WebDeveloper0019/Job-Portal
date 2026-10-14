"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BookOpen, Edit3, Eye, LoaderCircle, Plus, Search } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

export default function AdminHelpArticlesPage() {
  const [articles, setArticles] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const response = await apiFetch("/admin/support/articles");
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Unable to load help articles.");
        if (active) { setArticles(result.data?.articles || []); setError(""); }
      } catch (loadError) { if (active) setError(loadError.message); }
      finally { if (active) setLoading(false); }
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  const visible = useMemo(() => articles.filter((article) => {
    if (status !== "all" && article.status !== status) return false;
    const value = `${article.title} ${article.summary} ${(article.keywords || []).join(" ")}`.toLowerCase();
    return !query.trim() || value.includes(query.trim().toLowerCase());
  }), [articles, query, status]);

  const counts = Object.fromEntries(["draft", "published", "archived"].map((item) => [item, articles.filter((article) => article.status === item).length]));
  return <div className="space-y-5 text-[13px]">
    <header className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm md:flex-row md:items-center"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">Support content</p><h1 className="mt-1 text-2xl font-black">Help article library</h1><p className="mt-1.5 text-sm text-gray-500">Create, review and update the answers shown in Help Centre search.</p></div><Link href="/kj-ops-console/support/articles/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-black text-white"><Plus size={17} /> New article</Link></header>
    {error ? <div className="rounded-xl border border-red-100 bg-red-50 p-4 font-bold text-red-700">{error}</div> : null}
    <div className="grid gap-4 sm:grid-cols-3">{[{ key: "published", label: "Published" }, { key: "draft", label: "Drafts" }, { key: "archived", label: "Archived" }].map((item) => <div key={item.key} className="rounded-2xl border bg-white p-5 shadow-sm"><p className="text-xs font-bold text-gray-500">{item.label}</p><p className="mt-2 text-3xl font-black">{counts[item.key] || 0}</p></div>)}</div>
    <section className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex flex-col justify-between gap-3 md:flex-row"><div><h2 className="font-black">Knowledge base</h2><p className="mt-1 text-xs text-gray-500">{visible.length} of {articles.length} articles</p></div><div className="flex gap-2"><label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search articles" className="rounded-xl border py-2.5 pl-9 pr-3 text-xs outline-none focus:border-orange-400" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border px-3 text-xs font-bold"><option value="all">All status</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select></div></div>
      {loading ? <div className="flex justify-center py-16"><LoaderCircle className="animate-spin text-orange-500" /></div> : <div className="mt-5 divide-y">{visible.map((article) => <article key={article._id} className="flex flex-col justify-between gap-4 py-5 lg:flex-row lg:items-center"><div className="flex min-w-0 gap-3"><span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><BookOpen size={18} /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-black">{article.title}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${article.status === "published" ? "bg-green-50 text-green-700" : article.status === "archived" ? "bg-gray-100 text-gray-600" : "bg-amber-50 text-amber-700"}`}>{article.status}</span></div><p className="mt-1 line-clamp-1 text-xs text-gray-500">{article.summary}</p><p className="mt-2 text-[11px] capitalize text-gray-400">{article.category.replaceAll("_", " ")} · {article.audience} · Version {article.version || 1} · Helpful {article.helpfulYes || 0} · Not helpful {article.helpfulNo || 0} · Updated {new Date(article.updatedAt).toLocaleDateString("en-IN")}</p></div></div><div className="flex shrink-0 gap-2"><Link href={`/help-center/${article.slug}`} target="_blank" className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold text-gray-600 hover:text-orange-600"><Eye size={14} /> View</Link><Link href={`/kj-ops-console/support/articles/${article._id}/edit`} className="inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700"><Edit3 size={14} /> Edit</Link></div></article>)}{!visible.length ? <p className="py-16 text-center font-bold text-gray-500">No help articles match these filters.</p> : null}</div>}
    </section>
  </div>;
}
