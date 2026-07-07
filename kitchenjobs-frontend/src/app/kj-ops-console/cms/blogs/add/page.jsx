"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const defaultForm = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: "career_guide",
  tags: "",
  status: "draft",
  coverImageUrl: "",
  coverImageAlt: "",
  seoTitle: "",
  seoDescription: "",
};

export default function AdminAddBlogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const postId = searchParams.get("id");
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(Boolean(postId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!postId) return;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch(`/admin/cms/blogs/${postId}`);
        const result = await readApiJson(response, "Unable to load blog post.");
        const post = result.data?.post;
        setForm({
          title: post?.title || "",
          slug: post?.slug || "",
          excerpt: post?.excerpt || "",
          content: post?.content || "",
          category: post?.category || "career_guide",
          tags: (post?.tags || []).join(", "),
          status: post?.status || "draft",
          coverImageUrl: post?.coverImage?.url || "",
          coverImageAlt: post?.coverImage?.alt || "",
          seoTitle: post?.seo?.title || "",
          seoDescription: post?.seo?.description || "",
        });
      } catch (requestError) {
        setError(requestError.message || "Unable to load blog post.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [postId]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch(postId ? `/admin/cms/blogs/${postId}` : "/admin/cms/blogs", {
        method: postId ? "PATCH" : "POST",
        body: JSON.stringify(form),
      });
      await readApiJson(response, "Unable to save blog post.");
      router.push("/kj-ops-console/cms/blogs");
    } catch (requestError) {
      setError(requestError.message || "Unable to save blog post.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <Link href="/kj-ops-console/cms/blogs" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600"><ArrowLeft size={16} /> Back to blogs</Link>
        <p className="mt-5 text-sm font-bold uppercase tracking-[0.18em] text-orange-600">CMS</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">{postId ? "Edit Blog Post" : "Add Blog Post"}</h1>
      </div>

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}

      {!loading ? (
        <form onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="grid gap-5 lg:grid-cols-2">
            <label className="space-y-2 text-sm font-bold text-gray-700">Title<input value={form.title} onChange={(event) => update("title", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" required /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Slug<input value={form.slug} onChange={(event) => update("slug", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Category<select value={form.category} onChange={(event) => update("category", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"><option value="career_guide">Career guide</option><option value="resume_tips">Resume tips</option><option value="interview_tips">Interview tips</option><option value="hospitality_news">Hospitality news</option><option value="employer_guide">Employer guide</option><option value="platform_updates">Platform updates</option></select></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Status<select value={form.status} onChange={(event) => update("status", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Excerpt<textarea value={form.excerpt} onChange={(event) => update("excerpt", event.target.value)} rows={3} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Content<textarea value={form.content} onChange={(event) => update("content", event.target.value)} rows={14} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" required /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Tags<input value={form.tags} onChange={(event) => update("tags", event.target.value)} placeholder="chef, interview, resume" className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Cover image URL<input value={form.coverImageUrl} onChange={(event) => update("coverImageUrl", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">SEO title<input value={form.seoTitle} onChange={(event) => update("seoTitle", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">SEO description<input value={form.seoDescription} onChange={(event) => update("seoDescription", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
          </div>
          <div className="mt-6 flex justify-end">
            <button disabled={saving} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-60">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save blog
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
