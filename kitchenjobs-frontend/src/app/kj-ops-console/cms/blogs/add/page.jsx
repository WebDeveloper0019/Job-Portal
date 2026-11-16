"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Eye,
  Loader2,
  Plus,
  Save,
  Search,
  Share2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import RichBlogEditor from "@/components/admin/RichBlogEditor";
import MarkdownArticle from "@/components/blog/MarkdownArticle";
import {
  BLOG_FIELD_LIMITS,
  blogFieldLabel,
  normalizeBlogFieldErrors,
  validateBlogForm,
} from "@/lib/blogFormValidation";

const defaultForm = {
  title: "",
  slug: "",
  excerpt: "",
  summary: "",
  content: "",
  finalThought: "",
  faqs: [],
  category: "",
  tags: "",
  status: "draft",
  isFeatured: false,
  coverImageUrl: "",
  coverImageKey: "",
  coverImageAlt: "",
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "",
  focusKeyword: "",
  canonicalUrl: "",
  robotsIndex: true,
  robotsFollow: true,
  editorialAuthorName: "KitchenJobs Editorial Team",
  editorialAuthorBio: "KitchenJobs editors review practical hospitality career guidance for accuracy, clarity and reader safety.",
  editorialReviewerName: "",
  editorialReviewedAt: "",
  editorialSources: "",
  originalWorkConfirmed: false,
  editorialCorrectionNote: "",
};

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
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [slugTouched, setSlugTouched] = useState(Boolean(postId));
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await apiFetch("/admin/cms/blog-categories");
        const result = await readApiJson(response, "Unable to load blog categories.");
        const activeCategories = result.data?.categories || [];
        setCategories(activeCategories);
        if (activeCategories.length > 0) {
          setForm((current) => current.category
            ? current
            : { ...current, category: activeCategories[0].slug });
        } else {
          setError("No active blog categories are available. Create a category before saving a blog.");
        }
      } catch (requestError) {
        setCategories([]);
        setError(requestError.message || "Unable to load blog categories.");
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
          category: post?.category || "",
          tags: (post?.tags || []).join(", "),
          status: post?.status || "draft",
          isFeatured: Boolean(post?.isFeatured),
          coverImageUrl: post?.coverImage?.url || "",
          coverImageKey: post?.coverImage?.key || "",
          coverImageAlt: post?.coverImage?.alt || "",
          seoTitle: post?.seo?.title || "",
          seoDescription: post?.seo?.description || "",
          seoKeywords: (post?.seo?.keywords || []).join(", "),
          focusKeyword: post?.seo?.focusKeyword || "",
          canonicalUrl: post?.seo?.canonicalUrl || "",
          robotsIndex: post?.seo?.robotsIndex !== false,
          robotsFollow: post?.seo?.robotsFollow !== false,
          editorialAuthorName: post?.editorial?.authorName || "KitchenJobs Editorial Team",
          editorialAuthorBio: post?.editorial?.authorBio || "KitchenJobs editors review practical hospitality career guidance for accuracy, clarity and reader safety.",
          editorialReviewerName: post?.editorial?.reviewerName || "",
          editorialReviewedAt: post?.editorial?.reviewedAt ? String(post.editorial.reviewedAt).slice(0, 10) : "",
          editorialSources: (post?.editorial?.sources || []).map((source) => `${source.title} | ${source.url}`).join("\n"),
          originalWorkConfirmed: Boolean(post?.editorial?.originalWorkConfirmed),
          editorialCorrectionNote: post?.editorial?.correctionNote || "",
        });
      } catch (requestError) {
        setError(requestError.message || "Unable to load blog post.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [postId]);

  const update = (field, value) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setForm((current) => {
      if (field === "title" && !slugTouched) {
        return { ...current, title: value, slug: createSlug(value) };
      }
      return { ...current, [field]: value };
    });
  };

  const updateSlug = (value) => {
    setSlugTouched(true);
    update("slug", createSlug(value));
  };

  const uploadBlogImage = async (file) => {
    const payload = new FormData();
    payload.append("coverImage", file);
    const response = await apiFetch("/admin/cms/blogs/cover-image", { method: "POST", body: payload });
    const result = await readApiJson(response, "Unable to upload blog image.");
    const coverImage = result.data?.coverImage;
    if (!coverImage?.url || !coverImage?.key) {
      throw new Error("The image reached storage, but its public URL was not returned. Check the R2 public-domain configuration.");
    }
    return coverImage;
  };

  const uploadCoverImage = async (file) => {
    if (!file) return;
    setUploadingCover(true);
    setError("");
    try {
      const coverImage = await uploadBlogImage(file);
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
    setError("");
    const validationErrors = validateBlogForm(form);
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length) {
      setError("The blog was not saved. Fix the exact fields listed below and try again.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSaving(true);
    try {
      const editorialSources = form.editorialSources
        .split(/\r?\n/)
        .map((line) => {
          const separator = line.lastIndexOf("|");
          if (separator < 0) return null;
          return { title: line.slice(0, separator).trim(), url: line.slice(separator + 1).trim() };
        })
        .filter((source) => source?.title && /^https:\/\//i.test(source.url));
      const payload = {
        ...form,
        editorial: {
          authorName: form.editorialAuthorName,
          authorBio: form.editorialAuthorBio,
          reviewerName: form.editorialReviewerName,
          reviewedAt: form.editorialReviewedAt,
          sources: editorialSources,
          originalWorkConfirmed: form.originalWorkConfirmed,
          correctionNote: form.editorialCorrectionNote,
        },
      };
      const response = await apiFetch(postId ? `/admin/cms/blogs/${postId}` : "/admin/cms/blogs", {
        method: postId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      await readApiJson(response, "Unable to save blog post.");
      router.push("/kj-ops-console/cms/blogs");
    } catch (requestError) {
      setError(requestError.message || "Unable to save blog post.");
      setFieldErrors(normalizeBlogFieldErrors(requestError.fieldErrors));
      window.scrollTo({ top: 0, behavior: "smooth" });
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

      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700"><p>{error}</p>{Object.keys(fieldErrors).length ? <ul className="mt-2 list-disc space-y-1 pl-5 font-semibold">{Object.entries(fieldErrors).map(([field, message]) => <li key={field}><span className="font-black">{blogFieldLabel(field)}:</span> {message}</li>)}</ul> : null}</div> : null}
      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}

      {!loading && showPreview ? <BlogPreview form={form} categories={categories} /> : null}

      {!loading ? (
        <form onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="grid gap-5 lg:grid-cols-2">
            <label className="space-y-2 text-sm font-bold text-gray-700">Title<input value={form.title} onChange={(event) => update("title", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" required /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Slug<input value={form.slug} onChange={(event) => updateSlug(event.target.value)} placeholder="auto-created-from-title" className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Category<select value={form.category} onChange={(event) => update("category", event.target.value)} aria-invalid={Boolean(fieldErrors.category)} className={`w-full rounded-xl border px-4 py-3 font-normal outline-none focus:ring-4 ${fieldErrors.category ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-gray-200 focus:border-orange-400 focus:ring-orange-100"}`}><option value="" disabled>Select category</option>{categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}</select>{fieldErrors.category ? <span className="block text-xs text-red-600">{fieldErrors.category}</span> : null}</label>
            <label className="space-y-2 text-sm font-bold text-gray-700">Status<select value={form.status} onChange={(event) => update("status", event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select><span className="block text-xs font-medium text-gray-500">Published makes the English article live after a successful save. Automatic translations continue separately.</span></label>
            <label className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm font-bold text-gray-700 lg:col-span-2"><input type="checkbox" checked={form.isFeatured} onChange={(event) => update("isFeatured", event.target.checked)} className="h-4 w-4 accent-orange-500" />Feature this article above other published posts</label>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2"><span className="flex justify-between gap-3"><span>Excerpt <span className="font-normal text-gray-400">— short preview used on blog cards</span></span><span className={form.excerpt.length > BLOG_FIELD_LIMITS.excerpt ? "text-red-600" : "font-medium text-gray-400"}>{form.excerpt.length}/{BLOG_FIELD_LIMITS.excerpt}</span></span><textarea value={form.excerpt} onChange={(event) => update("excerpt", event.target.value)} rows={3} aria-invalid={Boolean(fieldErrors.excerpt)} className={`w-full rounded-xl border px-4 py-3 font-normal outline-none focus:ring-4 ${fieldErrors.excerpt ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-gray-200 focus:border-orange-400 focus:ring-orange-100"}`} />{fieldErrors.excerpt ? <span className="block text-xs text-red-600">{fieldErrors.excerpt}</span> : null}</label>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2"><span className="flex justify-between gap-3"><span>Article summary <span className="font-normal text-gray-400">— optional overview shown before the article</span></span><span className={form.summary.length > BLOG_FIELD_LIMITS.summary ? "text-red-600" : "font-medium text-gray-400"}>{form.summary.length}/{BLOG_FIELD_LIMITS.summary}</span></span><textarea value={form.summary} onChange={(event) => update("summary", event.target.value)} rows={4} aria-invalid={Boolean(fieldErrors.summary)} className={`w-full rounded-xl border px-4 py-3 font-normal outline-none focus:ring-4 ${fieldErrors.summary ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-gray-200 focus:border-orange-400 focus:ring-orange-100"}`} />{fieldErrors.summary ? <span className="block text-xs text-red-600">{fieldErrors.summary}</span> : null}</label>
            <div className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">
              <span className="flex justify-between gap-3"><span>Content</span><span className={form.content.length > BLOG_FIELD_LIMITS.content ? "text-red-600" : "font-medium text-gray-400"}>{form.content.length}/{BLOG_FIELD_LIMITS.content}</span></span><div className={fieldErrors.content ? "rounded-xl ring-2 ring-red-300" : ""}><RichBlogEditor value={form.content} onChange={(value) => update("content", value)} onUploadImage={uploadBlogImage} /></div>
              {fieldErrors.content ? <p className="text-xs text-red-600">{fieldErrors.content}</p> : null}
              <p className="text-xs font-medium text-gray-500">Formatting is applied visually. Clean portable content is stored automatically.</p>
            </div>
            <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Final thought <span className="font-normal text-gray-400">— optional article-specific closing message</span><textarea value={form.finalThought} onChange={(event) => update("finalThought", event.target.value)} rows={4} className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <FaqEditor title="Article FAQs" description="Add only questions answered visibly on this article. Complete pairs are included in FAQ structured data." items={form.faqs} onChange={(items) => update("faqs", items)} />
            <label className="space-y-2 text-sm font-bold text-gray-700">Tags<input value={form.tags} onChange={(event) => update("tags", event.target.value)} placeholder="chef, interview, resume" className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <section className="space-y-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 lg:col-span-2">
              <div><h2 className="text-lg font-black text-gray-900">Editorial responsibility</h2><p className="mt-1 text-xs font-medium leading-5 text-gray-600">Publishing requires a named author, a separate manual review, trustworthy sources and original-work confirmation. These details are shown to readers.</p></div>
              <div className="grid gap-5 lg:grid-cols-2">
                <label className="space-y-2 text-sm font-bold text-gray-700">Responsible author or team<input value={form.editorialAuthorName} onChange={(event) => update("editorialAuthorName", event.target.value)} aria-invalid={Boolean(fieldErrors.editorialAuthorName)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500" />{fieldErrors.editorialAuthorName ? <span className="block text-xs text-red-600">{fieldErrors.editorialAuthorName}</span> : null}</label>
                <label className="space-y-2 text-sm font-bold text-gray-700">Editorial reviewer<input value={form.editorialReviewerName} onChange={(event) => update("editorialReviewerName", event.target.value)} aria-invalid={Boolean(fieldErrors.editorialReviewerName)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500" />{fieldErrors.editorialReviewerName ? <span className="block text-xs text-red-600">{fieldErrors.editorialReviewerName}</span> : null}</label>
                <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Author responsibility / expertise<textarea rows={3} value={form.editorialAuthorBio} onChange={(event) => update("editorialAuthorBio", event.target.value)} aria-invalid={Boolean(fieldErrors.editorialAuthorBio)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500" />{fieldErrors.editorialAuthorBio ? <span className="block text-xs text-red-600">{fieldErrors.editorialAuthorBio}</span> : null}</label>
                <label className="space-y-2 text-sm font-bold text-gray-700">Manual review date<input type="date" value={form.editorialReviewedAt} onChange={(event) => update("editorialReviewedAt", event.target.value)} aria-invalid={Boolean(fieldErrors.editorialReviewedAt)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500" />{fieldErrors.editorialReviewedAt ? <span className="block text-xs text-red-600">{fieldErrors.editorialReviewedAt}</span> : null}</label>
                <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Sources <span className="font-normal text-gray-500">— one per line: title | https://source</span><textarea rows={5} value={form.editorialSources} onChange={(event) => update("editorialSources", event.target.value)} placeholder="Government guidance | https://example.gov.in/guidance" aria-invalid={Boolean(fieldErrors.editorialSources)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-mono text-xs font-normal outline-none focus:border-emerald-500" />{fieldErrors.editorialSources ? <span className="block text-xs text-red-600">{fieldErrors.editorialSources}</span> : null}</label>
                <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Correction note <span className="font-normal text-gray-500">— optional, shown publicly</span><textarea rows={2} value={form.editorialCorrectionNote} onChange={(event) => update("editorialCorrectionNote", event.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500" /></label>
                <label className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-white p-4 text-sm font-bold text-gray-700 lg:col-span-2"><input type="checkbox" checked={form.originalWorkConfirmed} onChange={(event) => update("originalWorkConfirmed", event.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" /><span>I confirm this is original, useful KitchenJobs content and a person has checked every factual claim and source.{fieldErrors.originalWorkConfirmed ? <span className="mt-1 block text-xs text-red-600">{fieldErrors.originalWorkConfirmed}</span> : null}</span></label>
              </div>
            </section>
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
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    uploadCoverImage(file);
                  }}
                />
              </label>
              {form.coverImageUrl ? (
                <div className="rounded-xl border border-gray-200 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.coverImageUrl} alt={form.coverImageAlt || "Blog cover"} className="h-36 w-full rounded-lg bg-orange-50 object-contain" />
                </div>
              ) : null}
            </div>
            <label className="space-y-2 text-sm font-bold text-gray-700">Cover image alt text<input value={form.coverImageAlt} onChange={(event) => update("coverImageAlt", event.target.value)} placeholder="Describe image for accessibility" className="w-full rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
            <SeoWorkspace form={form} update={update} />
          </div>
          <div className="mt-6 flex justify-end">
            <button disabled={saving} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-60">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {form.status === "published" ? "Save and publish" : form.status === "archived" ? "Save as archived" : "Save draft"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

const markdownText = (value = "") => String(value)
  .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
  .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
  .replace(/[#*_>`~|\-]+/g, " ")
  .replace(/\s+/g, " ")
  .trim();

function SeoWorkspace({ form, update }) {
  const title = form.seoTitle.trim() || form.title.trim();
  const description = form.seoDescription.trim() || form.excerpt.trim() || form.summary.trim();
  const focusKeyword = form.focusKeyword.trim().toLowerCase();
  const articleText = markdownText(form.content);
  const words = articleText ? articleText.split(/\s+/).length : 0;
  const contentHeadings = String(form.content || "").match(/^#{1,6}\s+.+$/gm) || [];
  const extraH1Count = contentHeadings.filter((heading) => /^#\s+/.test(heading)).length;
  const checks = [
    { label: "SEO title is 30–60 characters", pass: title.length >= 30 && title.length <= 60 },
    { label: "Meta description is 120–160 characters", pass: description.length >= 120 && description.length <= 160 },
    { label: "Readable URL slug is present", pass: Boolean(form.slug) && form.slug.length <= 120 },
    { label: "Focus keyword appears in title and description", pass: Boolean(focusKeyword) && title.toLowerCase().includes(focusKeyword) && description.toLowerCase().includes(focusKeyword) },
    { label: "Article has at least 600 words", pass: words >= 600 },
    { label: "Article uses H2/H3 sections without another H1", pass: contentHeadings.some((heading) => /^##\s+/.test(heading)) && extraH1Count === 0 },
    { label: "Cover image has descriptive alt text", pass: Boolean(form.coverImageUrl && form.coverImageAlt.trim()) },
    { label: "Article contains a useful link", pass: /\[[^\]]+\]\([^)]+\)/.test(form.content) },
    { label: "At least one complete FAQ is included", pass: form.faqs.some((faq) => faq.question?.trim() && faq.answer?.trim()) },
  ];
  const passed = checks.filter((check) => check.pass).length;
  const score = Math.round((passed / checks.length) * 100);
  const scoreTone = score >= 80 ? "text-emerald-700 bg-emerald-50 border-emerald-200" : score >= 55 ? "text-amber-700 bg-amber-50 border-amber-200" : "text-red-700 bg-red-50 border-red-200";
  const canonicalPreview = form.canonicalUrl.trim() || `https://kitchenjobs.in/en/blog/${form.slug || "article-slug"}`;

  return <section className="rounded-2xl border border-gray-200 bg-gray-50 p-5 lg:col-span-2">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">Technical SEO</p><h2 className="mt-1 text-xl font-black text-gray-950">Search and social appearance</h2><p className="mt-1 text-xs font-medium text-gray-500">English SEO is entered once; translated titles and descriptions are generated for other live languages.</p></div>
      <div className={`rounded-xl border px-4 py-3 text-center ${scoreTone}`}><p className="text-2xl font-black">{score}%</p><p className="text-[11px] font-bold uppercase tracking-wide">SEO readiness</p><p className="mt-1 max-w-36 text-[10px] font-semibold normal-case leading-4">Quality guidance only—not publishing progress.</p></div>
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <label className="space-y-2 text-sm font-bold text-gray-700">Focus keyword<input value={form.focusKeyword} maxLength={120} onChange={(event) => update("focusKeyword", event.target.value)} placeholder="commercial kitchen career" className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
      <label className="space-y-2 text-sm font-bold text-gray-700">SEO keywords <span className="font-normal text-gray-400">— comma separated</span><input value={form.seoKeywords} onChange={(event) => update("seoKeywords", event.target.value)} placeholder="hospitality jobs, chef career, resume tips" className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
      <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2"><span className="flex justify-between"><span>SEO title</span><span className={title.length > 60 ? "text-red-600" : "font-medium text-gray-400"}>{form.seoTitle.length}/60</span></span><input value={form.seoTitle} maxLength={60} onChange={(event) => update("seoTitle", event.target.value)} placeholder={form.title || "Search result title"} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
      <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2"><span className="flex justify-between"><span>Meta description</span><span className={description.length > 160 ? "text-red-600" : "font-medium text-gray-400"}>{form.seoDescription.length}/160</span></span><textarea value={form.seoDescription} maxLength={160} onChange={(event) => update("seoDescription", event.target.value)} rows={3} placeholder={form.excerpt || "Describe why someone should read this article."} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
      <label className="space-y-2 text-sm font-bold text-gray-700 lg:col-span-2">Custom canonical URL <span className="font-normal text-gray-400">— advanced; leave blank for the automatic localized canonical</span><input type="url" value={form.canonicalUrl} onChange={(event) => update("canonicalUrl", event.target.value)} placeholder={canonicalPreview} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 font-normal outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" /></label>
      <div className="flex flex-wrap gap-3 lg:col-span-2">
        <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-700"><input type="checkbox" checked={form.robotsIndex} onChange={(event) => update("robotsIndex", event.target.checked)} className="h-4 w-4 accent-orange-500" />Allow search engines to index this article</label>
        <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-700"><input type="checkbox" checked={form.robotsFollow} onChange={(event) => update("robotsFollow", event.target.checked)} className="h-4 w-4 accent-orange-500" />Allow search engines to follow its links</label>
      </div>
    </div>
    <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_1fr_280px]">
      <div className="rounded-2xl border border-gray-200 bg-white p-5"><div className="flex items-center gap-2 text-sm font-black text-gray-900"><Search size={16} className="text-orange-500" />Google preview</div><p className="mt-4 truncate text-xs text-emerald-700">{canonicalPreview}</p><p className="mt-1 text-xl font-medium text-[#1a0dab]">{title || "Article title"}</p><p className="mt-1 line-clamp-2 text-sm leading-6 text-gray-600">{description || "The article description will appear here."}</p></div>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white"><div className="flex h-32 items-center justify-center bg-gray-100">{form.coverImageUrl ? <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={form.coverImageUrl} alt="" className="h-full w-full object-contain" />
      </> : <Share2 className="text-gray-300" size={34} />}</div><div className="p-4"><p className="text-[11px] font-bold uppercase text-gray-400">kitchenjobs.in</p><p className="mt-1 font-black text-gray-900">{title || "Article title"}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">{description || "Social description preview"}</p></div></div>
      <div className="rounded-2xl border border-gray-200 bg-white p-4"><p className="text-sm font-black text-gray-900">Readiness checks</p><div className="mt-3 space-y-2">{checks.map((check) => <div key={check.label} className="flex gap-2 text-xs leading-5">{check.pass ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-500" /> : <Circle size={15} className="mt-0.5 shrink-0 text-gray-300" />}<span className={check.pass ? "font-semibold text-gray-700" : "text-gray-500"}>{check.label}</span></div>)}</div></div>
    </div>
  </section>;
}

function BlogPreview({ form, categories }) {
  const category = categories.find((item) => item.slug === form.category)?.name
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
            <img src={form.coverImageUrl} alt={form.coverImageAlt || form.title || "Blog cover"} className="max-h-[480px] w-full bg-orange-50 object-contain" />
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
