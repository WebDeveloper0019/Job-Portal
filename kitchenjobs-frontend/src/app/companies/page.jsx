"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Building2, Loader2, MapPin, Search, Star } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const businessLabels = {
  hotel: "Hotel",
  restaurant: "Restaurant",
  cloud_kitchen: "Cloud kitchen",
  cafe_bakery: "Cafe & bakery",
  catering: "Catering",
  resort: "Resort",
  hospitality_group: "Hospitality group",
  recruitment_agency: "Recruitment agency",
  other: "Hospitality company",
};

export default function CompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const requestedType = new URLSearchParams(window.location.search).get("businessType");
    if (requestedType && Object.hasOwn(businessLabels, requestedType)) {
      const frame = window.requestAnimationFrame(() => {
        setBusinessType(requestedType);
      });
      return () => window.cancelAnimationFrame(frame);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const query = new URLSearchParams({ limit: "24", activelyHiring: "true" });
        if (keyword.trim()) query.set("keyword", keyword.trim());
        if (businessType) query.set("businessType", businessType);
        const response = await apiFetch(`/companies?${query}`);
        const result = await readApiJson(response, "Unable to load companies.");
        setCompanies(result.data?.companies || []);
      } catch (requestError) {
        setError(requestError.message || "Unable to load companies.");
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [keyword, businessType]);

  const activeJobs = useMemo(() => companies.reduce((sum, company) => sum + Number(company.metrics?.activeJobsCount || 0), 0), [companies]);

  return (
    <main className="min-h-screen bg-[#FFFBF7] text-[#111827]">
      <section className="border-b border-orange-100 bg-[#FFF7ED]">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#F97316] shadow-sm">
            <BadgeCheck size={17} /> Verified hospitality employers
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-black tracking-tight md:text-5xl">Find companies that are genuinely hiring.</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-gray-600">Company profiles, locations and open roles below come from approved employer records—not a static showcase.</p>

          <div className="mt-8 grid gap-3 rounded-2xl border border-orange-100 bg-white p-3 shadow-sm md:grid-cols-[1fr_240px]">
            <label className="flex items-center gap-3 rounded-xl bg-gray-50 px-4">
              <Search className="text-gray-400" size={20} />
              <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Search company, hotel, restaurant or city" className="h-12 w-full bg-transparent text-sm outline-none" />
            </label>
            <select value={businessType} onChange={(event) => setBusinessType(event.target.value)} className="h-12 rounded-xl border border-gray-200 bg-white px-4 text-sm outline-none focus:border-orange-400">
              <option value="">All company types</option>
              {Object.entries(businessLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <p className="mt-4 text-sm font-semibold text-gray-500">{companies.length} verified companies · {activeJobs} active jobs in these results</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
        {loading ? <div className="grid min-h-64 place-items-center"><Loader2 className="animate-spin text-orange-500" size={32} /></div> : null}
        {error ? <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-700">{error}</div> : null}
        {!loading && !error && !companies.length ? <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center"><Building2 className="mx-auto text-gray-300" size={42} /><h2 className="mt-4 text-xl font-black">No matching verified companies</h2><p className="mt-2 text-sm text-gray-500">Try another search or remove the company-type filter.</p></div> : null}
        {!loading && !error && companies.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {companies.map((company) => (
              <Link key={company.id} href={`/companies/${company.slug}`} className="group rounded-2xl border border-orange-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg">
                <div className="flex items-start gap-4">
                  {company.logo ? <Image src={company.logo} alt="" width={56} height={56} unoptimized className="h-14 w-14 rounded-xl border border-gray-100 object-contain" /> : <div className="grid h-14 w-14 place-items-center rounded-xl bg-orange-50 text-xl font-black text-orange-600">{company.name?.[0]}</div>}
                  <div className="min-w-0 flex-1">
                    <h2 className="flex items-center gap-1.5 truncate text-lg font-black group-hover:text-orange-600">{company.name}{company.verified ? <BadgeCheck className="shrink-0 text-blue-600" size={17} /> : null}</h2>
                    <p className="mt-1 text-sm text-gray-500">{businessLabels[company.businessType] || company.industry}</p>
                  </div>
                </div>
                <p className="mt-5 line-clamp-3 min-h-[60px] text-sm leading-6 text-gray-600">{company.headline || company.description || "Verified hospitality employer on KitchenJobs."}</p>
                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4 text-xs font-bold text-gray-600">
                  <span className="inline-flex items-center gap-1"><MapPin size={14} />{company.headquarters?.city || "India"}</span>
                  <span>{company.metrics?.activeJobsCount || 0} open jobs</span>
                  {company.metrics?.reviewsCount ? <span className="inline-flex items-center gap-1"><Star className="fill-amber-400 text-amber-400" size={14} />{Number(company.metrics.rating || 0).toFixed(1)}</span> : null}
                </div>
              </Link>
            ))}
          </div>
        ) : null}
      </section>
    </main>
  );
}
