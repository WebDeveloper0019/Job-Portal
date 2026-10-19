"use client";
/* eslint-disable @next/next/no-img-element -- admin previews display validated public R2 image URLs */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, ImagePlus, LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import RichBlogEditor from "@/components/admin/RichBlogEditor";
import MarkdownArticle from "@/components/blog/MarkdownArticle";
import { focusFirstInvalidField } from "@/lib/formValidation";

const categories = ["getting_started", "account", "jobs", "applications", "recruiting", "billing", "safety"];
const emptyForm = {
  title: "", slug: "", summary: "", content: "", category: "getting_started", audience: "both", status: "draft",
  keywords: "", faqs: [], coverImageUrl: "", coverImageKey: "", coverImageAlt: "", relatedArticles: [],
  seoTitle: "", seoDescription: "", seoKeywords: "", canonicalUrl: "", robotsIndex: true, robotsFollow: true,
};
const slugify = (value) => String(value || "").toLowerCase().trim().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 160);
const splitList = (value) => String(value || "").split(",").map((item) => item.trim()).filter(Boolean);

export default function HelpArticleEditor({ articleId = "" }) {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [allArticles, setAllArticles] = useState([]);
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(Boolean(articleId));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(articleId));
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const requests = [apiFetch("/admin/support/articles")];
        if (articleId) requests.push(apiFetch(`/admin/support/articles/${articleId}`));
        const responses = await Promise.all(requests);
        const library = await readApiJson(responses[0], "Unable to load the help-article library.");
        if (!active) return;
        setAllArticles((library.data?.articles || []).filter((item) => item._id !== articleId));
        if (articleId) {
          const result = await readApiJson(responses[1], "Unable to load the help article.");
          const article = result.data?.article;
          setForm({
            title: article?.title || "", slug: article?.slug || "", summary: article?.summary || "", content: article?.content || "",
            category: article?.category || "getting_started", audience: article?.audience || "both", status: article?.status || "draft",
            keywords: (article?.keywords || []).join(", "), faqs: article?.faqs || [], coverImageUrl: article?.coverImage?.url || "",
            coverImageKey: article?.coverImage?.key || "", coverImageAlt: article?.coverImage?.alt || "",
            relatedArticles: (article?.relatedArticles || []).map((item) => typeof item === "string" ? item : item._id),
            seoTitle: article?.seo?.title || "", seoDescription: article?.seo?.description || "", seoKeywords: (article?.seo?.keywords || []).join(", "),
            canonicalUrl: article?.seo?.canonicalUrl || "", robotsIndex: article?.seo?.robotsIndex !== false, robotsFollow: article?.seo?.robotsFollow !== false,
          });
          setRevisions(article?.revisions || []);
        }
      } catch (loadError) { if (active) setError(loadError.message); }
      finally { if (active) setLoading(false); }
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [articleId]);

  const update = (field, value) => {
    setForm((current) => field === "title" && !slugTouched
      ? { ...current, title: value, slug: slugify(value) }
      : { ...current, [field]: value });
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };
  const updateFaq = (index, field, value) => update("faqs", form.faqs.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item));
  const toggleRelated = (id) => update("relatedArticles", form.relatedArticles.includes(id) ? form.relatedArticles.filter((item) => item !== id) : [...form.relatedArticles, id]);
  const uploadImage = async (file) => {
    const payload = new FormData(); payload.append("coverImage", file);
    const response = await apiFetch("/admin/support/articles/image", { method: "POST", body: payload });
    const result = await readApiJson(response, "Unable to upload article image.");
    return result.data?.image || {};
  };
  const uploadCover = async (file) => { if (!file) return; setUploading(true); try { const image = await uploadImage(file); setForm((current) => ({ ...current, coverImageUrl: image.url || "", coverImageKey: image.key || "", coverImageAlt: current.coverImageAlt || current.title })); } catch (uploadError) { toast.error(uploadError.message); } finally { setUploading(false); } };

  const payload = useMemo(() => ({
    title: form.title.trim(), slug: slugify(form.slug), summary: form.summary.trim(), content: form.content.trim(), category: form.category,
    audience: form.audience, status: form.status, keywords: splitList(form.keywords), faqs: form.faqs.filter((item) => item.question.trim() && item.answer.trim()),
    coverImage: { url: form.coverImageUrl, key: form.coverImageKey, alt: form.coverImageAlt.trim() }, relatedArticles: form.relatedArticles,
    seo: { title: form.seoTitle.trim(), description: form.seoDescription.trim(), keywords: splitList(form.seoKeywords), canonicalUrl: form.canonicalUrl.trim(), robotsIndex: form.robotsIndex, robotsFollow: form.robotsFollow },
    lastReviewedAt: form.status === "published" ? new Date().toISOString() : undefined,
  }), [form]);

  const submit = async (event) => {
    event.preventDefault(); setError("");
    const validationErrors = {};
    if (!payload.title) validationErrors.title = "Enter the article title.";
    if (!payload.slug) validationErrors.slug = "Enter a URL slug.";
    if (!payload.summary) validationErrors.summary = "Add a short search-result summary.";
    if (!payload.content) validationErrors.content = "Write the article content.";
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      focusFirstInvalidField(formRef.current);
      return;
    }
    setSaving(true);
    try {
      const response = await apiFetch(articleId ? `/admin/support/articles/${articleId}` : "/admin/support/articles", { method: articleId ? "PATCH" : "POST", body: JSON.stringify(payload) });
      const result = await readApiJson(response, "Unable to save the help article.");
      toast.success(result.message || "Help article saved.");
      router.push("/kj-ops-console/support/articles");
    } catch (saveError) {
      const serverFieldErrors = saveError.fieldErrors || {};
      setFieldErrors(serverFieldErrors);
      setError(saveError.message);
      if (Object.keys(serverFieldErrors).length) focusFirstInvalidField(formRef.current);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center p-20"><LoaderCircle className="animate-spin text-orange-500" /></div>;
  return <form ref={formRef} noValidate onSubmit={submit} className="min-w-0 space-y-6">
    <header className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm"><Link href="/kj-ops-console/support/articles" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600"><ArrowLeft size={16} /> Article library</Link><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">Support content</p><h1 className="mt-1 text-2xl font-black">{articleId ? "Edit help article" : "Create help article"}</h1><p className="mt-2 text-sm text-gray-500">Write a direct answer that helps users solve the problem before opening a ticket.</p></div><button type="button" onClick={() => setPreview((value) => !value)} className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-black text-orange-700"><Eye size={17} /> {preview ? "Hide preview" : "Preview article"}</button></div></header>
    {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
    {preview ? <ArticlePreview form={form} /> : null}
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <label data-validation-field data-validation-error={fieldErrors.title ? "true" : undefined} className="block text-sm font-bold">Title<input aria-invalid={Boolean(fieldErrors.title)} value={form.title} maxLength={180} onChange={(event) => update("title", event.target.value)} className={`mt-2 w-full rounded-xl border px-4 py-3 text-lg font-black outline-none focus:border-orange-400 ${fieldErrors.title ? "border-red-400 bg-red-50/40" : ""}`} />{fieldErrors.title ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.title}</span> : null}</label>
        <label data-validation-field data-validation-error={fieldErrors.slug ? "true" : undefined} className="block text-sm font-bold">URL slug<input aria-invalid={Boolean(fieldErrors.slug)} value={form.slug} onChange={(event) => { setSlugTouched(true); update("slug", slugify(event.target.value)); }} className={`mt-2 w-full rounded-xl border px-4 py-3 font-normal outline-none focus:border-orange-400 ${fieldErrors.slug ? "border-red-400 bg-red-50/40" : ""}`} />{fieldErrors.slug ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.slug}</span> : null}</label>
        <label data-validation-field data-validation-error={fieldErrors.summary ? "true" : undefined} className="block text-sm font-bold">Search-result summary <span className="float-right text-xs font-medium text-gray-400">{form.summary.length}/320</span><textarea aria-invalid={Boolean(fieldErrors.summary)} value={form.summary} maxLength={320} rows={3} onChange={(event) => update("summary", event.target.value)} className={`mt-2 w-full rounded-xl border px-4 py-3 font-normal leading-6 outline-none focus:border-orange-400 ${fieldErrors.summary ? "border-red-400 bg-red-50/40" : ""}`} />{fieldErrors.summary ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.summary}</span> : null}</label>
        <div data-validation-field data-validation-error={fieldErrors.content ? "true" : undefined} className={fieldErrors.content ? "rounded-xl ring-2 ring-red-300" : ""}><p className="mb-2 text-sm font-bold">Article content</p><RichBlogEditor value={form.content} onChange={(value) => update("content", value)} onUploadImage={uploadImage} />{fieldErrors.content ? <p role="alert" className="mt-1.5 text-xs font-bold text-red-600">{fieldErrors.content}</p> : null}</div>
        <FaqFields items={form.faqs} onUpdate={updateFaq} onAdd={() => update("faqs", [...form.faqs, { question: "", answer: "" }])} onRemove={(index) => update("faqs", form.faqs.filter((_, itemIndex) => itemIndex !== index))} />
        <section className="rounded-2xl border bg-gray-50 p-5"><h2 className="font-black">Search and sharing</h2><div className="mt-4 grid gap-4"><label className="text-sm font-bold">SEO title<input value={form.seoTitle} maxLength={180} onChange={(event) => update("seoTitle", event.target.value)} placeholder={form.title} className="mt-2 w-full rounded-xl border bg-white px-4 py-3 font-normal" /></label><label className="text-sm font-bold">Meta description<textarea value={form.seoDescription} maxLength={320} onChange={(event) => update("seoDescription", event.target.value)} placeholder={form.summary} rows={3} className="mt-2 w-full rounded-xl border bg-white px-4 py-3 font-normal" /></label><label className="text-sm font-bold">SEO keywords<input value={form.seoKeywords} onChange={(event) => update("seoKeywords", event.target.value)} className="mt-2 w-full rounded-xl border bg-white px-4 py-3 font-normal" /></label><label className="text-sm font-bold">Canonical URL<input type="url" value={form.canonicalUrl} onChange={(event) => update("canonicalUrl", event.target.value)} placeholder={`https://kitchenjobs.in/en/help-center/${form.slug || "article"}`} className="mt-2 w-full rounded-xl border bg-white px-4 py-3 font-normal" /></label><div className="flex flex-wrap gap-4"><label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.robotsIndex} onChange={(event) => update("robotsIndex", event.target.checked)} /> Index article</label><label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.robotsFollow} onChange={(event) => update("robotsFollow", event.target.checked)} /> Follow links</label></div></div></section>
      </section>
      <aside className="space-y-5">
        <section className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="font-black">Publishing</h2><div className="mt-4 space-y-4"><label className="block text-sm font-bold">Status<select value={form.status} onChange={(event) => update("status", event.target.value)} className="mt-2 w-full rounded-xl border px-3 py-3 font-normal"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label><label className="block text-sm font-bold">Audience<select value={form.audience} onChange={(event) => update("audience", event.target.value)} className="mt-2 w-full rounded-xl border px-3 py-3 font-normal"><option value="both">Candidates and recruiters</option><option value="candidate">Candidates</option><option value="recruiter">Recruiters</option></select></label><label className="block text-sm font-bold">Category<select value={form.category} onChange={(event) => update("category", event.target.value)} className="mt-2 w-full rounded-xl border px-3 py-3 font-normal">{categories.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label><label className="block text-sm font-bold">Search phrases<input value={form.keywords} onChange={(event) => update("keywords", event.target.value)} placeholder="login, OTP, cannot sign in" className="mt-2 w-full rounded-xl border px-3 py-3 font-normal" /></label></div></section>
        <section className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="font-black">Article image</h2><div className="mt-4 flex min-h-36 items-center justify-center overflow-hidden rounded-xl bg-orange-50">{form.coverImageUrl ? <img src={form.coverImageUrl} alt="" className="max-h-52 w-full object-contain" /> : <ImagePlus className="text-orange-300" size={36} />}</div><label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 py-3 font-bold text-orange-600"><ImagePlus size={16} /> {uploading ? "Uploading…" : "Upload image"}<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={uploading} onChange={(event) => uploadCover(event.target.files?.[0])} /></label><input value={form.coverImageAlt} maxLength={180} onChange={(event) => update("coverImageAlt", event.target.value)} placeholder="Describe the image" className="mt-3 w-full rounded-xl border px-3 py-2.5 text-sm" /></section>
        <section className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="font-black">Related articles</h2><div className="mt-3 max-h-64 space-y-2 overflow-y-auto">{allArticles.map((item) => <label key={item._id} className="flex gap-2 rounded-lg border p-3 text-xs font-bold"><input type="checkbox" checked={form.relatedArticles.includes(item._id)} onChange={() => toggleRelated(item._id)} /> {item.title}</label>)}{!allArticles.length ? <p className="text-xs text-gray-500">Create more articles to connect them here.</p> : null}</div></section>
        {revisions.length ? <section className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="font-black">Revision history</h2><div className="mt-3 space-y-2">{revisions.slice().reverse().slice(0, 8).map((item, index) => <div key={`${item.savedAt}-${index}`} className="rounded-lg bg-gray-50 p-3 text-xs"><p className="font-bold">{item.title}</p><p className="mt-1 capitalize text-gray-500">{item.status} · {new Date(item.savedAt).toLocaleString("en-IN")}</p></div>)}</div></section> : null}
        <button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3.5 font-black text-white shadow-lg disabled:opacity-60">{saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />} Save article</button>
      </aside>
    </div>
  </form>;
}

function FaqFields({ items, onUpdate, onAdd, onRemove }) { return <section className="rounded-2xl border border-orange-100 bg-orange-50/40 p-5"><div className="flex items-center justify-between"><div><h2 className="font-black">Frequently asked questions</h2><p className="mt-1 text-xs text-gray-500">Add short answers for related searches.</p></div><button type="button" onClick={onAdd} disabled={items.length >= 12} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-black text-orange-600"><Plus size={14} /> Add FAQ</button></div><div className="mt-4 space-y-3">{items.map((item, index) => <div key={index} className="rounded-xl border bg-white p-4"><div className="flex justify-between"><span className="text-xs font-black">FAQ {index + 1}</span><button type="button" onClick={() => onRemove(index)} className="text-red-500"><Trash2 size={15} /></button></div><input value={item.question} onChange={(event) => onUpdate(index, "question", event.target.value)} placeholder="Question" className="mt-3 w-full rounded-lg border px-3 py-2 text-sm font-bold" /><textarea value={item.answer} onChange={(event) => onUpdate(index, "answer", event.target.value)} placeholder="Answer" rows={3} className="mt-2 w-full rounded-lg border px-3 py-2 text-sm" /></div>)}</div></section>; }
function ArticlePreview({ form }) { return <section className="rounded-2xl border border-orange-200 bg-white p-7 shadow-sm"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">Reader preview</p>{form.coverImageUrl ? <img src={form.coverImageUrl} alt={form.coverImageAlt} className="mt-5 max-h-80 w-full rounded-2xl bg-orange-50 object-contain" /> : null}<h1 className="mt-5 text-4xl font-black">{form.title || "Untitled help article"}</h1><p className="mt-4 text-lg leading-8 text-gray-600">{form.summary}</p><div className="mt-8 border-t pt-7"><MarkdownArticle content={form.content} /></div>{form.faqs.some((item) => item.question && item.answer) ? <div className="mt-8 border-t pt-7"><h2 className="text-2xl font-black">Frequently asked questions</h2>{form.faqs.filter((item) => item.question && item.answer).map((item, index) => <details key={index} className="mt-3 rounded-xl border p-4"><summary className="font-bold">{item.question}</summary><p className="mt-3 text-sm leading-7 text-gray-600">{item.answer}</p></details>)}</div> : null}</section>; }
