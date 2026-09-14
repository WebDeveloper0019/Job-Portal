"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bold,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Plus,
  Quote,
  Save,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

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
  hiTitle: "",
  hiExcerpt: "",
  hiSummary: "",
  hiContent: "",
  hiFinalThought: "",
  hiCoverImageAlt: "",
  hiFaqs: [],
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

const editorTools = [
  { label: "H2", icon: Heading2, before: "\n## ", after: "\n" },
  { label: "Bold", icon: Bold, before: "**", after: "**" },
  { label: "Italic", icon: Italic, before: "*", after: "*" },
  { label: "Bullet list", icon: List, before: "\n- ", after: "\n- " },
  { label: "Numbered list", icon: ListOrdered, before: "\n1. ", after: "\n2. " },
  { label: "Quote", icon: Quote, before: "\n> ", after: "\n" },
  { label: "Link", icon: LinkIcon, before: "[", after: "](https://)" },
  { label: "Image", icon: ImageIcon, before: "![Alt text](", after: ")" },
];

export default function AdminAddBlogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const postId = searchParams.get("id");
  const contentRef = useRef(null);
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(Boolean(postId));
  const [categories, setCategories] = useState(fallbackCategories);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState("");
  const [slugTouched, setSlugTouched] = useState(Boolean(postId));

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
          hiTitle: post?.translations?.hi?.title || "",
          hiExcerpt: post?.translations?.hi?.excerpt || "",
          hiSummary: post?.translations?.hi?.summary || "",
          hiContent: post?.translations?.hi?.content || "",
          hiFinalThought: post?.translations?.hi?.finalThought || "",
          hiCoverImageAlt: post?.translations?.hi?.coverImageAlt || "",
          hiFaqs: post?.translations?.hi?.faqs || [],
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

  const insertContent = ({ before, after }) => {
    const textarea = contentRef.current;
    const currentContent = form.content || "";
    const start = textarea?.selectionStart ?? currentContent.length;
    const end = textarea?.selectionEnd ?? currentContent.length;
    const selected = currentContent.slice(start, end);
    const nextContent = `${currentContent.slice(0, start)}${before}${selected || ""}${after}${currentContent.slice(end)}`;
    update("content", nextContent);
    window.requestAnimationFrame(() => {
      textarea?.focus();
      const cursor = start + before.length + (selected || "").length;
      textarea?.setSelectionRange(cursor, cursor);
    });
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
        <p className="mt-5 text-sm font-bold uppercase tracking-[0.18em] text-orange-600">CMS</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">{postId ? "Edit Blog Post" : "Add Blog Post"}</h1>
      </div>

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}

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
              <span>Content</span>
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
                <div className="flex flex-wrap gap-2 border-b border-gray-100 bg-gray-50 p-2">
                  {editorTools.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <button
                        key={tool.label}
                        type="button"
                        onClick={() => insertContent(tool)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-orange-600"
                        title={tool.label}
                      >
                        <Icon size={14} />
                        <span className="hidden sm:inline">{tool.label}</span>
                      </button>
                    );
                  })}
                </div>
                <textarea
                  ref={contentRef}
                  value={form.content}
                  onChange={(event) => update("content", event.target.value)}
                  rows={16}
                  placeholder="Write blog content. Use toolbar for headings, lists, links, quotes and images."
                  className="w-full border-0 px-4 py-3 font-normal leading-7 outline-none"
                  required
                />
              </div>
              <p className="text-xs font-medium text-gray-500">Editor stores clean markdown-style content for blog rendering.</p>
            </div>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Final thought <span className="font-normal text-gray-400">— optional article-specific closing message</span><textarea value={form.finalThought} onChange={(event) => update("finalThought", event.target.value)} rows={4} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <FaqEditor title="Article FAQs" description="Add only questions answered visibly on this article. Complete pairs are included in FAQ structured data." items={form.faqs} onChange={(items) => update("faqs", items)} />
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 lg:col-span-2"><h2 className="text-lg font-black text-gray-900">Hindi translation</h2><p className="mt-1 text-xs font-medium text-gray-500">Leave individual fields blank to use the English value on Hindi pages.</p><div className="mt-5 grid gap-5 lg:grid-cols-2"><label className="space-y-2 text-sm font-bold text-gray-700">Hindi title<input value={form.hiTitle} onChange={(event) => update("hiTitle", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal" /></label><label className="space-y-2 text-sm font-bold text-gray-700">Hindi cover alt text<input value={form.hiCoverImageAlt} onChange={(event) => update("hiCoverImageAlt", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal" /></label><label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Hindi excerpt<textarea value={form.hiExcerpt} onChange={(event) => update("hiExcerpt", event.target.value)} rows={3} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal" /></label><label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Hindi article summary<textarea value={form.hiSummary} onChange={(event) => update("hiSummary", event.target.value)} rows={4} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal" /></label><label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Hindi content <span className="font-normal text-gray-400">— Markdown supported</span><textarea value={form.hiContent} onChange={(event) => update("hiContent", event.target.value)} rows={14} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal leading-7" /></label><label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Hindi final thought<textarea value={form.hiFinalThought} onChange={(event) => update("hiFinalThought", event.target.value)} rows={4} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal" /></label><FaqEditor title="Hindi FAQs" description="Keep these rows in the same order as the English FAQs. Blank translations fall back to English." items={form.hiFaqs} onChange={(items) => update("hiFaqs", items)} compact /></div></div>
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

function FaqEditor({ title, description, items, onChange, compact = false }) {
  const updateItem = (index, field, value) => onChange(items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item));
  const removeItem = (index) => onChange(items.filter((_, itemIndex) => itemIndex !== index));
  return <section className={`${compact ? "lg:col-span-2" : "rounded-2xl border border-orange-100 bg-orange-50/30 p-5 lg:col-span-2"}`}>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-black text-gray-900">{title}</h2><p className="mt-1 text-xs font-medium text-gray-500">{description}</p></div><button type="button" disabled={items.length >= 12} onClick={() => onChange([...items, { question: "", answer: "" }])} className="inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs font-black text-orange-600 disabled:opacity-40"><Plus size={14} />Add FAQ</button></div>
    <div className="mt-4 space-y-4">{items.map((item, index) => <div key={index} className="rounded-xl border border-gray-200 bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs font-black uppercase tracking-wide text-gray-500">FAQ {index + 1}</span><button type="button" onClick={() => removeItem(index)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label={`Remove FAQ ${index + 1}`}><Trash2 size={15} /></button></div><label className="mt-3 block text-xs font-bold text-gray-600">Question<input value={item.question} onChange={(event) => updateItem(index, "question", event.target.value)} maxLength={240} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal" /></label><label className="mt-3 block text-xs font-bold text-gray-600">Answer<textarea value={item.answer} onChange={(event) => updateItem(index, "answer", event.target.value)} maxLength={2000} rows={3} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal" /></label></div>)}</div>
  </section>;
}
