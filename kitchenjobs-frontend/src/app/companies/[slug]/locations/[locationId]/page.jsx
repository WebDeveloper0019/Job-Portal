"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowLeft, Building2, Loader2, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

export default function CompanyLocationPage({ params, initialData = null }) {
  const { language, localeHref, t } = useLanguage();
  const { slug, locationId } = use(params);
  const [data, setData] = useState(initialData);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    apiFetch(`/companies/public/${encodeURIComponent(slug)}/locations/${encodeURIComponent(locationId)}?language=${language}`)
      .then((response) => readApiJson(response, t("outletLoadError")))
      .then((result) => { if (active) setData(result.data); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [slug, locationId, language, t]);
  if (!data && !error) return <main className="grid min-h-[60vh] place-items-center"><Loader2 className="animate-spin text-orange-500" size={34} /></main>;
  if (error) return <main className="mx-auto max-w-4xl px-5 py-20"><div className="rounded-xl bg-red-50 p-5 text-red-700">{error}</div></main>;
  const { company, outlet, jobs } = data;
  const address = [outlet.address?.line1, outlet.address?.line2, outlet.address?.city, outlet.address?.state, outlet.address?.pincode].filter(Boolean).join(", ");
  return <main className="min-h-screen bg-[#FFFBF7] px-5 py-12 text-gray-900"><div className="mx-auto max-w-5xl"><Link href={localeHref(`/companies/${slug}`)} className="inline-flex items-center gap-2 text-sm font-bold text-orange-600"><ArrowLeft size={16} />{company.name}</Link><section className="mt-6 rounded-3xl border border-orange-100 bg-white p-8 shadow-sm"><div className="flex items-start gap-4"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-orange-50"><Building2 className="text-orange-500" /></div><div><p className="text-xs font-black uppercase tracking-wider text-orange-600">{translateOpportunityText(String(outlet.type || t("outlet")).replaceAll("_", " "), language)}</p><h1 className="mt-1 text-3xl font-black">{outlet.name}</h1><p className="mt-3 inline-flex items-start gap-2 text-gray-500"><MapPin className="mt-0.5 shrink-0" size={17} />{translateOpportunityText(address, language)}</p></div></div><div className="mt-7 grid gap-6 md:grid-cols-2"><Info title={t("cuisines")} values={outlet.cuisines} emptyLabel={t("notSharedYet")} language={language} /><Info title={t("facilities")} values={outlet.facilities} emptyLabel={t("notSharedYet")} language={language} /></div></section><section className="mt-8"><h2 className="text-2xl font-black">{t("openRolesAtLocation")}</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{jobs.map((job) => <Link key={job._id} href={localeHref(`/jobs/${job.slug}`)} className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm"><h3 className="font-black">{translateOpportunityText(job.title, language)}</h3><p className="mt-2 text-sm capitalize text-gray-500">{translateOpportunityText(String(job.jobType || "").replaceAll("_", " "), language)} · {t("openingsCount", { count: job.openings || 1 })}</p><p className="mt-3 text-sm font-bold text-orange-600">{t("viewAndApply")}</p></Link>)}</div>{!jobs.length ? <p className="mt-4 rounded-xl bg-white p-6 text-gray-500">{t("noOutletRoles")}</p> : null}</section></div></main>;
}

function Info({ title, values = [], emptyLabel, language }) { return <div><h2 className="font-black">{title}</h2><div className="mt-3 flex flex-wrap gap-2">{values.length ? values.map((value) => <span key={value} className="rounded-full bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">{translateOpportunityText(value, language)}</span>) : <span className="text-sm text-gray-500">{emptyLabel}</span>}</div></div>; }
