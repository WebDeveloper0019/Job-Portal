"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, ShieldCheck, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

export default function CompanyContentModerationPage() {
  const [data, setData] = useState({ reviews: [], companies: [] });
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const response = await apiFetch("/admin/company-content");
    const result = await readApiJson(response, "Unable to load pending company content.");
    setData(result.data || { reviews: [], companies: [] });
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => load().catch((requestError) => setError(requestError.message)), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const moderate = async (key, path, action) => {
    setWorking(key); setError("");
    try {
      const response = await apiFetch(path, { method: "PATCH", body: JSON.stringify({ action }) });
      await readApiJson(response, "Unable to moderate company content.");
      await load();
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const covers = data.companies.filter((company) => company.coverImageReview?.status === "pending");
  const media = data.companies.flatMap((company) => (company.media || []).filter((item) => item.moderationStatus === "pending").map((item) => ({ company, item })));
  return <div className="space-y-7">
    <div><p className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-orange-600"><ShieldCheck size={16} />Trust and safety</p><h1 className="mt-2 text-3xl font-black text-gray-900">Company content moderation</h1><p className="mt-2 text-sm text-gray-500">Approve verified reviews and workplace media before they appear publicly.</p></div>
    {error ? <div className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
    <Queue title={`Verified reviews (${data.reviews.length})`}>{data.reviews.map((review) => <article key={review._id} className="rounded-xl border border-gray-200 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-black">{review.company?.name} · {review.job?.title || review.type}</p><p className="mt-1 text-xs font-bold text-blue-600">Verified {review.type} · {review.candidateUser?.email}</p></div><Actions id={`review-${review._id}`} working={working} onAction={(action) => moderate(`review-${review._id}`, `/admin/company-content/reviews/${review._id}`, action)} /></div><h3 className="mt-4 font-bold">{review.title || "Candidate experience"}</h3><p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-600">{review.review}</p></article>)}</Queue>
    <Queue title={`Cover images (${covers.length})`}>{covers.map((company) => <article key={company._id} className="rounded-xl border border-gray-200 p-5"><p className="mb-4 font-black">{company.name}</p><Image src={company.coverImageReview.pendingUrl} alt="Pending company cover" width={900} height={300} unoptimized className="h-48 w-full rounded-xl bg-gray-50 object-contain" /><div className="mt-4"><Actions id={`cover-${company._id}`} working={working} onAction={(action) => moderate(`cover-${company._id}`, `/admin/company-content/companies/${company._id}/cover`, action)} /></div></article>)}</Queue>
    <Queue title={`Workplace photos (${media.length})`}><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{media.map(({ company, item }) => <article key={item._id} className="rounded-xl border border-gray-200 p-4"><Image src={item.url} alt="Pending workplace media" width={500} height={320} unoptimized className="h-44 w-full rounded-lg object-cover" /><p className="mt-3 font-black">{company.name}</p><p className="mt-1 text-sm text-gray-500">{item.caption || "No caption"}</p><div className="mt-4"><Actions id={`media-${item._id}`} working={working} onAction={(action) => moderate(`media-${item._id}`, `/admin/company-content/companies/${company._id}/media/${item._id}`, action)} /></div></article>)}</div></Queue>
  </div>;
}

function Queue({ title, children }) { return <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-black">{title}</h2><div className="mt-5 space-y-4">{children}</div></section>; }
function Actions({ id, working, onAction }) { return <div className="flex gap-2"><button disabled={Boolean(working)} onClick={() => onAction("approve")} className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-xs font-black text-white">{working === id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}Approve</button><button disabled={Boolean(working)} onClick={() => onAction("reject")} className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-black text-red-700"><X size={14} />Reject</button></div>; }
