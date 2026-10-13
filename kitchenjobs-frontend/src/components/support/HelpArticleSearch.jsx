"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, MessageSquarePlus, Search } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

export default function HelpArticleSearch({ placeholder = "Search help articles" }) {
  const [query, setQuery] = useState("");
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        const response = await apiFetch(`/help-articles?${params.toString()}`, { cache: "default" });
        const result = await response.json();
        if (active) setArticles(response.ok ? result.data?.articles || [] : []);
      } catch {
        if (active) setArticles([]);
      } finally {
        if (active) setLoading(false);
      }
    }, query ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const visible = useMemo(() => articles.slice(0, query ? 8 : 5), [articles, query]);
  const ticketHref = query.trim()
    ? `/support/new?subject=${encodeURIComponent(query.trim().slice(0, 180))}`
    : "/support/new";

  return (
    <div className="text-left">
      <div className="flex items-center gap-3 rounded-2xl bg-[#FFFBF7] px-4 py-4">
        <Search size={22} className="text-[#F97316]" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          type="search"
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
        />
      </div>

      {(query || visible.length > 0) && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-lg">
          {loading ? (
            <p className="px-5 py-4 text-sm text-gray-500">Searching KitchenJobs help…</p>
          ) : visible.length ? (
            visible.map((article) => (
              <Link
                key={article._id}
                href={`/help-center/${article.slug}`}
                className="flex items-center justify-between gap-4 border-b border-orange-50 px-5 py-4 last:border-0 hover:bg-orange-50/60"
              >
                <span>
                  <strong className="block text-sm text-gray-900">{article.title}</strong>
                  <span className="mt-1 line-clamp-1 block text-xs text-gray-500">{article.summary}</span>
                </span>
                <ArrowRight size={16} className="shrink-0 text-[#F97316]" />
              </Link>
            ))
          ) : query ? (
            <div className="px-5 py-5">
              <p className="text-sm font-semibold text-gray-900">No matching article yet</p>
              <p className="mt-1 text-xs text-gray-500">Try fewer words or create a support request after signing in.</p>
            </div>
          ) : null}
        </div>
      )}

      {query.trim() ? (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-extrabold text-slate-900">None of these answers solved it?</p>
            <p className="mt-1 text-xs leading-5 text-slate-600">Send the issue privately to KitchenJobs Support. Your search will be carried into the request.</p>
          </div>
          <Link href={ticketHref} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white hover:bg-orange-600">
            <MessageSquarePlus size={16} /> Create ticket
          </Link>
        </div>
      ) : null}
    </div>
  );
}
