"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowLeft, BriefcaseBusiness, Loader2, MapPin, Search } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

export default function CompanyJobsPage({ params }) {
  const { slug } = use(params);
  const [filters, setFilters] = useState({ keyword: "", city: "", category: "", jobType: "" });
  const [query, setQuery] = useState(filters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const search = new URLSearchParams({ page: String(page), limit: "12" });
    Object.entries(query).forEach(([key, value]) => { if (value) search.set(key, value); });
    apiFetch(`/companies/public/${encodeURIComponent(slug)}/jobs?${search}`)
      .then((response) => readApiJson(response, "Unable to load company jobs."))
      .then((result) => { if (active) { setData(result.data); setError(""); } })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [slug, query, page]);

  const search = (event) => { event.preventDefault(); setPage(1); setQuery(filters); };
  if (!data && !error) return <main className="grid min-h-[60vh] place-items-center"><Loader2 className="animate-spin text-orange-500" size={34} /></main>;

  return <main className="min-h-screen bg-[#FFFBF7] px-5 py-12 text-gray-900">
    <div className="mx-auto max-w-6xl">
      <Link href={`/companies/${slug}`} className="inline-flex items-center gap-2 text-sm font-bold text-orange-600"><ArrowLeft size={16} />Company profile</Link>
      <h1 className="mt-5 text-3xl font-black">Jobs at {data?.company?.name || "company"}</h1>
      <p className="mt-2 text-gray-500">Search every currently approved role from this verified employer.</p>
      <form onSubmit={search} className="mt-7 grid gap-3 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm md:grid-cols-5">
        <input value={filters.keyword} onChange={(e) => setFilters((v) => ({ ...v, keyword: e.target.value }))} placeholder="Role or skill" className="h-11 rounded-xl border border-gray-200 px-3 text-sm" />
        <input value={filters.city} onChange={(e) => setFilters((v) => ({ ...v, city: e.target.value }))} placeholder="City" className="h-11 rounded-xl border border-gray-200 px-3 text-sm" />
        <input value={filters.category} onChange={(e) => setFilters((v) => ({ ...v, category: e.target.value }))} placeholder="Category" className="h-11 rounded-xl border border-gray-200 px-3 text-sm" />
        <select value={filters.jobType} onChange={(e) => setFilters((v) => ({ ...v, jobType: e.target.value }))} className="h-11 rounded-xl border border-gray-200 px-3 text-sm"><option value="">All job types</option><option value="full_time">Full time</option><option value="part_time">Part time</option><option value="contract">Contract</option><option value="internship">Internship</option></select>
        <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 text-sm font-black text-white"><Search size={17} />Search</button>
      </form>
      {error ? <div className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">{error}</div> : null}
      <div className="mt-6 grid gap-4 md:grid-cols-2">{(data?.jobs || []).map((job) => <Link key={job._id} href={`/jobs/${job.slug}`} className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"><h2 className="text-lg font-black">{job.title}</h2><div className="mt-3 flex flex-wrap gap-3 text-sm text-gray-500"><span className="inline-flex items-center gap-1"><MapPin size={15} />{job.location?.city || "Location shared on job"}</span><span className="inline-flex items-center gap-1 capitalize"><BriefcaseBusiness size={15} />{String(job.jobType || "").replaceAll("_", " ")}</span></div><p className="mt-4 text-sm font-bold text-orange-600">View role and apply</p></Link>)}</div>
      {data && !data.jobs.length ? <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-10 text-center text-gray-500">No roles match these filters.</div> : null}
      {data?.pagination?.totalPages > 1 ? <div className="mt-8 flex items-center justify-center gap-4"><button disabled={page <= 1} onClick={() => setPage((v) => v - 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Previous</button><span className="text-sm font-bold">Page {page} of {data.pagination.totalPages}</span><button disabled={page >= data.pagination.totalPages} onClick={() => setPage((v) => v + 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Next</button></div> : null}
    </div>
  </main>;
}
