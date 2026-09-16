"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Eye,
  Loader2,
  Plus,
  Save,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import RichBlogEditor from "@/components/admin/RichBlogEditor";
import MarkdownArticle from "@/components/blog/MarkdownArticle";

const defaultForm = {
  title: "",
  slug: "",
  excerpt: "",
  summary: "",
  content: "",
  finalThought: "",
  faqs: [],
  category: "career_guide",
  tags: "",
  status: "draft",
  isFeatured: false,
  coverImageUrl: "",
  coverImageKey: "",
  coverImageAlt: "",
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "",
};

const fallbackCategories = [
  { name: "Career guide", slug: "career_guide" },
  { name: "Resume tips", slug: "resume_tips" },
  { name: "Interview tips", slug: "interview_tips" },
  { name: "Hospitality news", slug: "hospitality_news" },
  { name: "Employer guide", slug: "employer_guide" },
  { name: "Platform updates", slug: "platform_updates" },
];

const createSlug = (value = "") =>
  value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

export default function AdminAddBlogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const postId = searchParams.get("id");
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(Boolean(postId));
  const [categories, setCategories] = useState(fallbackCategories);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState("");
  const [slugTouched, setSlugTouched] = useState(Boolean(postId));
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await apiFetch("/admin/cms/blog-categories");
        const result = await readApiJson(response, "Unable to load blog categories.");
        const activeCategories = result.data?.categories || [];
        if (activeCategories.length > 0) setCategories(activeCategories);
      } catch {
        setCategories(fallbackCategories);
      }
    };
    loadCategories();
  }, []);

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
          summary: post?.summary || "",
          content: post?.content || "",
          finalThought: post?.finalThought || "",
          faqs: post?.faqs || [],
          category: post?.category || "career_guide",
          tags: (post?.tags || []).join(", "),
          status: post?.status || "draft",
          isFeatured: Boolean(post?.isFeatured),
          coverImageUrl: post?.coverImage?.url || "",
          coverImageKey: post?.coverImage?.key || "",
          coverImageAlt: post?.coverImage?.alt || "",
          seoTitle: post?.seo?.title || "",
          seoDescription: post?.seo?.description || "",
          seoKeywords: (post?.seo?.keywords || []).join(", "),
        });
      } catch (requestError) {
        setError(requestError.message || "Unable to load blog post.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [postId]);

  const update = (field, value) =>
    setForm((current) => {
      if (field === "title" && !slugTouched) {
        return { ...current, title: value, slug: createSlug(value) };
      }
      return { ...current, [field]: value };
    });

  const updateSlug = (value) => {
    setSlugTouched(true);
    update("slug", createSlug(value));
  };

  const uploadCoverImage = async (file) => {
    if (!file) return;
    setUploadingCover(true);
    setError("");
    try {
      const payload = new FormData();
      payload.append("coverImage", file);
      const response = await apiFetch("/admin/cms/blogs/cover-image", {
        method: "POST",
        body: payload,
      });
      const result = await readApiJson(response, "Unable to upload cover image.");
      const coverImage = result.data?.coverImage || {};
      setForm((current) => ({
        ...current,
        coverImageUrl: coverImage.url || "",
        coverImageKey: coverImage.key || "",
        coverImageAlt: current.coverImageAlt || current.title || "",
      }));
    } catch (requestError) {
      setError(requestError.message || "Unable to upload cover image.");
    } finally {
      setUploadingCover(false);
    }
  };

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
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">CMS</p><h1 className="mt-1 text-2xl font-black text-gray-900">{postId ? "Edit Blog Post" : "Add Blog Post"}</h1><p className="mt-2 text-sm text-gray-500">Write once in English. Every live site language is translated automatically after save.</p></div><button type="button" onClick={() => setShowPreview((current) => !current)} className="inline-flex h-11 items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 text-sm font-black text-orange-700"><Eye size={17} />{showPreview ? "Hide preview" : "Preview article"}</button></div>
      </div>

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}

      {!loading && showPreview ? <BlogPreview form={form} /> : null}

      {!loading ? (
        <form onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="grid gap-5 lg:grid-cols-2">
            <label className="space-y-2 text-sm font-bold text-gray-700">Title<input value={form.title} onChange={(event) => update("title", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" required /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Slug<input value={form.slug} onChange={(event) => updateSlug(event.target.value)} placeholder="auto-created-from-title" className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Category<select value={form.category} onChange={(event) => update("category", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100">{categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}</select></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Status<select value={form.status} onChange={(event) => update("status", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
            <label className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm font-bold text-gray-700 lg:col-span-2"><input type="checkbox" checked={form.isFeatured} onChange={(event) => update("isFeatured", event.target.checked)} className="h-4 w-4 accent-orange-500" />Feature this article above other published posts</label>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Excerpt <span className="font-normal text-gray-400">— short preview used on blog cards</span><textarea value={form.excerpt} onChange={(event) => update("excerpt", event.target.value)} rows={3} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Article summary <span className="font-normal text-gray-400">— optional overview shown before the article</span><textarea value={form.summary} onChange={(event) => update("summary", event.target.value)} rows={4} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <div className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">
              <span>Content</span><RichBlogEditor value={form.content} onChange={(value) => update("content", value)} />
              <p className="text-xs font-medium text-gray-500">Formatting is applied visually. Clean portable content is stored automatically.</p>
            </div>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Final thought <span className="font-normal text-gray-400">— optional article-specific closing message</span><textarea value={form.finalThought} onChange={(event) => update("finalThought", event.target.value)} rows={4} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <FaqEditor title="Article FAQs" description="Add only questions answered visibly on this article. Complete pairs are included in FAQ structured data." items={form.faqs} onChange={(items) => update("faqs", items)} />
            <label className="space-y-2 text-sm font-bold text-gray-700">Tags<input value={form.tags} onChange={(event) => update("tags", event.target.value)} placeholder="chef, interview, resume" className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <div className="space-y-2 text-sm font-bold text-gray-700">
              <span>Cover image</span>
              <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-orange-200 bg-orange-50/40 px-4 py-5 text-center transition hover:bg-orange-50">
                <UploadCloud className="mb-2 text-orange-500" size={24} />
                <span className="text-sm font-black text-gray-800">
                  {uploadingCover ? "Uploading..." : "Upload cover image"}
                </span>
                <span className="mt-1 text-xs font-medium text-gray-500">JPG, PNG or WebP up to 800KB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingCover}
                  onChange={(event) => uploadCoverImage(event.target.files?.[0])}
                />
              </label>
              {form.coverImageUrl ? (
                <div className="rounded-xl border border-gray-200 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.coverImageUrl} alt={form.coverImageAlt || "Blog cover"} className="h-36 w-full rounded-lg object-cover" />
                </div>
              ) : null}
            </div>
            <label className="space-y-2 text-sm font-bold text-gray-700">SEO title<input value={form.seoTitle} onChange={(event) => update("seoTitle", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">SEO description<input value={form.seoDescription} onChange={(event) => update("seoDescription", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">SEO keywords<input value={form.seoKeywords} onChange={(event) => update("seoKeywords", event.target.value)} placeholder="hospitality jobs, chef career, resume tips" className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Cover image alt text<input value={form.coverImageAlt} onChange={(event) => update("coverImageAlt", event.target.value)} placeholder="Describe image for accessibility" className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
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

function BlogPreview({ form }) {
  const category = fallbackCategories.find((item) => item.slug === form.category)?.name
    || form.category?.replaceAll("_", " ")
    || "Blog";
  const completeFaqs = (form.faqs || []).filter((faq) => faq.question?.trim() && faq.answer?.trim());

  return (
    <section className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-100 bg-orange-50 px-6 py-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">English preview</p>
          <p className="mt-1 text-sm font-medium text-gray-600">This is how the saved article content will appear to readers.</p>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-gray-600 shadow-sm">{form.status || "draft"}</span>
      </div>
      <article className="mx-auto max-w-4xl px-6 py-8 md:px-10 md:py-12">
        {form.coverImageUrl ? (
          <div className="mb-8 overflow-hidden rounded-2xl border border-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.coverImageUrl} alt={form.coverImageAlt || form.title || "Blog cover"} className="max-h-[480px] w-full object-cover" />
          </div>
        ) : null}
        <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">{category}</p>
        <h1 className="mt-3 text-3xl font-black leading-tight text-gray-950 md:text-5xl">{form.title || "Untitled article"}</h1>
        {form.excerpt ? <p className="mt-5 text-lg leading-8 text-gray-600">{form.excerpt}</p> : null}
        {form.summary ? <div className="mt-8 rounded-2xl border border-orange-100 bg-orange-50 p-5 text-sm leading-7 text-gray-700"><span className="font-black text-gray-900">Summary: </span>{form.summary}</div> : null}
        <div className="mt-10">
          {form.content ? <MarkdownArticle content={form.content} /> : <p className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">Start writing to preview the article.</p>}
        </div>
        {form.finalThought ? <div className="mt-10 rounded-2xl bg-gray-950 p-6 text-white"><h2 className="text-xl font-black">Final thought</h2><p className="mt-3 leading-7 text-gray-200">{form.finalThought}</p></div> : null}
        {completeFaqs.length ? (
          <section className="mt-10 border-t border-gray-200 pt-8">
            <h2 className="text-2xl font-black text-gray-950">Frequently asked questions</h2>
            <div className="mt-5 space-y-3">{completeFaqs.map((faq, index) => <details key={`${faq.question}-${index}`} className="rounded-xl border border-gray-200 p-4"><summary className="cursor-pointer font-bold text-gray-900">{faq.question}</summary><p className="mt-3 leading-7 text-gray-600">{faq.answer}</p></details>)}</div>
          </section>
        ) : null}
      </article>
    </section>
  );
}

function FaqEditor({ title, description, items, onChange, compact = false }) {
  const updateItem = (index, field, value) => onChange(items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item));
  const removeItem = (index) => onChange(items.filter((_, itemIndex) => itemIndex !== index));
  return <section className={`${compact ? "lg:col-span-2" : "rounded-2xl border border-orange-100 bg-orange-50/30 p-5 lg:col-span-2"}`}>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-black text-gray-900">{title}</h2><p className="mt-1 text-xs font-medium text-gray-500">{description}</p></div><button type="button" disabled={items.length >= 12} onClick={() => onChange([...items, { question: "", answer: "" }])} className="inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs font-black text-orange-600 disabled:opacity-40"><Plus size={14} />Add FAQ</button></div>
    <div className="mt-4 space-y-4">{items.map((item, index) => <div key={index} className="rounded-xl border border-gray-200 bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs font-black uppercase tracking-wide text-gray-500">FAQ {index + 1}</span><button type="button" onClick={() => removeItem(index)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label={`Remove FAQ ${index + 1}`}><Trash2 size={15} /></button></div><label className="mt-3 block text-xs font-bold text-gray-600">Question<input value={item.question} onChange={(event) => updateItem(index, "question", event.target.value)} maxLength={240} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal" /></label><label className="mt-3 block text-xs font-bold text-gray-600">Answer<textarea value={item.answer} onChange={(event) => updateItem(index, "answer", event.target.value)} maxLength={2000} rows={3} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal" /></label></div>)}</div>
  </section>;
}
