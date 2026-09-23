"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Archive, Edit, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "-";

export default function AdminBlogsPage() {
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState(null);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      if (status !== "all") query.set("status", status);
      const response = await apiFetch(`/admin/cms/blogs?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load blog posts.");
      setPosts(result.data?.posts || []);
      setStats(result.data?.stats || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load blog posts.");
    } finally {
      setLoading(false);
    }
  }, [keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(loadPosts, 250);
    return () => window.clearTimeout(timer);
  }, [loadPosts]);

  const archivePost = async (post) => {
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/cms/blogs/${post.id}/archive`, { method: "PATCH" });
      const result = await readApiJson(response, "Unable to archive post.");
      setMessage(result.message || "Post archived.");
      await loadPosts();
    } catch (requestError) {
      setError(requestError.message || "Unable to archive post.");
    }
  };

  const deletePost = async (post) => {
    const confirmed = window.confirm(
      `Permanently delete “${post.title}”? This also removes its translations and cannot be undone.`
    );
    if (!confirmed) return;
    setDeletingId(post.id);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/cms/blogs/${post.id}`, { method: "DELETE" });
      const result = await readApiJson(response, "Unable to delete post.");
      setMessage(result.message || "Blog post permanently deleted.");
      await loadPosts();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete post.");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">CMS</p>
          <h1 className="mt-1 text-2xl font-black text-gray-900">Blog Posts</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">Create, publish and archive KitchenJobs blog content.</p>
        </div>
        <Link href="/kj-ops-console/cms/blogs/add" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white hover:bg-orange-600">
          <Plus size={16} /> Add blog
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {["total", "published", "draft"].map((key) => (
          <div key={key} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">{key}</p>
            <p className="mt-1 text-2xl font-black text-gray-900">{stats?.[key] || 0}</p>
          </div>
        ))}
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Search blogs..." className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-80" />
          </label>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100">
            <option value="all">All status</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead><tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{["Title", "Category", "Status", "Views", "Published", "Actions"].map((h) => <th key={h} className="px-4 py-4 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={6} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
              {!loading && posts.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">No blog posts found.</td></tr> : null}
              {!loading && posts.map((post) => (
                <tr key={post.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4"><p className="font-bold text-gray-900">{post.title}</p><p className="text-xs text-gray-500">{post.slug}</p></td>
                  <td className="px-4 py-4 text-sm text-gray-700">{post.category}</td>
                  <td className="px-4 py-4"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{post.status}</span></td>
                  <td className="px-4 py-4 text-sm text-gray-700">{post.views || 0}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatDate(post.publishedAt)}</td>
                  <td className="px-4 py-4">
                    <div className="flex gap-2">
                      <Link href={`/kj-ops-console/cms/blogs/add?id=${post.id}`} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:text-orange-600"><Edit size={16} /></Link>
                      {post.status !== "archived" ? <button type="button" title="Archive blog" aria-label={`Archive ${post.title}`} onClick={() => archivePost(post)} className="rounded-lg border border-gray-200 p-2 text-amber-600 hover:bg-amber-50"><Archive size={16} /></button> : null}
                      <button type="button" title="Permanently delete blog" aria-label={`Permanently delete ${post.title}`} disabled={deletingId === post.id} onClick={() => deletePost(post)} className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50">{deletingId === post.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
