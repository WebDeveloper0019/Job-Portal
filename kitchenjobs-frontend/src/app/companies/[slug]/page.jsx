"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { BadgeCheck, Bell, BriefcaseBusiness, Building2, Clock3, ExternalLink, Heart, Loader2, MapPin, MessageSquareText, Star, Users } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useAppSelector } from "@/redux/hooks";
import CompanyLogo from "@/components/company/CompanyLogo";
import { useLanguage } from "@/i18n/useLanguage";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

const formatAmount = (amount, locale) => new Intl.NumberFormat(locale, { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0);
export default function CompanyDetailPage({ params, initialData = null }) {
  const t = useTranslations("publicPages");
  const ui = useTranslations("ui");
  const { localeHref, localeTag, language } = useLanguage();
  const tabs = [
    { key: "overview", label: t("companies_slug__d4b1ea5708") },
    { key: "locations", label: t("companies_slug__95c6117031") },
    { key: "reviews", label: t("companies_slug__84cb7871b7") },
    { key: "salaries", label: t("companies_slug__295640c388") },
  ];
  const { slug } = use(params);
  const router = useRouter();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const [data, setData] = useState(initialData);
  const [reviews, setReviews] = useState([]);
  const [salaries, setSalaries] = useState([]);
  const [similar, setSimilar] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [following, setFollowing] = useState(false);
  const candidateUser = hasHydrated && user?.role === "candidate";
  const [applications, setApplications] = useState([]);
  const [reviewForm, setReviewForm] = useState({ applicationId: "", type: "interview", title: "", review: "", pros: "", cons: "", overall: "5", difficulty: "medium", rounds: "1" });
  const [working, setWorking] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadPublicData = async () => {
    const responses = await Promise.all([
      apiFetch(`/companies/public/${encodeURIComponent(slug)}?language=${encodeURIComponent(language)}`),
      apiFetch(`/companies/public/${encodeURIComponent(slug)}/reviews?limit=20`),
      apiFetch(`/companies/public/${encodeURIComponent(slug)}/salary-insights`),
      apiFetch(`/companies/public/${encodeURIComponent(slug)}/similar?language=${encodeURIComponent(language)}`),
    ]);
    const [companyResult, reviewsResult, salaryResult, similarResult] = await Promise.all([
      readApiJson(responses[0], t("companies_slug__d7e974d2b9")),
      readApiJson(responses[1], t("companies_slug__39ce2092e1")),
      readApiJson(responses[2], t("companies_slug__557372b81c")),
      readApiJson(responses[3], t("companies_slug__3d42c27bbf")),
    ]);
    setData(companyResult.data);
    setReviews(reviewsResult.data?.reviews || []);
    setSalaries(salaryResult.data?.insights || []);
    setSimilar(similarResult.data?.companies || []);
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        await loadPublicData();
      } catch (requestError) {
        if (active) setError(requestError.message || t("companies_slug__d7e974d2b9"));
      }
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, language]);

  useEffect(() => {
    if (!candidateUser) return undefined;

    let active = true;
    apiFetch(`/companies/public/${encodeURIComponent(slug)}/follow`)
      .then((response) => readApiJson(response, t("companies_slug__0b472914fd")))
      .then((result) => {
        if (active) setFollowing(Boolean(result.data?.following));
      })
      .catch(() => {
        // Following is an optional enhancement; public company data stays usable.
      });

    return () => {
      active = false;
    };
  }, [candidateUser, slug, t]);

  // The initial effect cannot directly share the resolved company payload with the application request.
  useEffect(() => {
    if (!candidateUser || !data?.company?.name) return;
    let active = true;
    apiFetch("/candidate/applications?limit=50").then((response) => readApiJson(response, t("companies_slug__cdaae7222c")))
      .then((result) => { if (active) setApplications((result.data?.applications || []).filter((item) => item.company === (data.company.canonicalName || data.company.name))); })
      .catch(() => {});
    return () => { active = false; };
  }, [candidateUser, data?.company?.canonicalName, data?.company?.name, t]);

  const toggleFollow = async () => {
    if (!candidateUser) { router.push(`/login?next=${encodeURIComponent(`/companies/${slug}`)}`); return; }
    setWorking("follow");
    try {
      const response = await apiFetch(`/companies/public/${encodeURIComponent(slug)}/follow`, { method: following ? "DELETE" : "POST", body: following ? undefined : JSON.stringify({ alerts: { newJobs: true, internships: true } }) });
      const result = await readApiJson(response, t("companies_slug__fcf72c489b"));
      setFollowing(!following);
      setMessage(result.message || ui("companyFollowUpdated"));
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const submitReview = async () => {
    if (!reviewForm.applicationId || !reviewForm.review.trim() || working) return;
    setWorking("review");
    try {
      const response = await apiFetch(`/companies/public/${encodeURIComponent(slug)}/reviews`, { method: "POST", body: JSON.stringify({ applicationId: reviewForm.applicationId, type: reviewForm.type, title: reviewForm.title, review: reviewForm.review, pros: reviewForm.pros, cons: reviewForm.cons, ratings: { overall: Number(reviewForm.overall) }, interview: reviewForm.type === "interview" ? { difficulty: reviewForm.difficulty, rounds: Number(reviewForm.rounds) } : undefined }) });
      const result = await readApiJson(response, t("companies_slug__a34bf3b8c0"));
      setMessage(result.message);
      setReviewForm((current) => ({ ...current, title: "", review: "", pros: "", cons: "" }));
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const reviewSummary = useMemo(() => reviews.length ? reviews.reduce((sum, item) => sum + Number(item.ratings?.overall || 0), 0) / reviews.length : 0, [reviews]);
  if (error && !data) return <main className="mx-auto max-w-4xl px-5 py-20"><div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</div></main>;
  if (!data) return <main className="grid min-h-[60vh] place-items-center"><Loader2 className="animate-spin text-orange-500" size={36} /></main>;
  const { company, locations = [], jobs = [] } = data;

  return (
    <main className="min-h-screen bg-[#FFFBF7] pb-16 text-[#111827]">
      <section className="relative overflow-hidden border-b border-orange-100 bg-white">
        <div className="absolute inset-x-0 top-0 flex h-52 items-center justify-center overflow-hidden bg-gradient-to-r from-orange-100 to-amber-50">{company.coverImage ? <Image src={company.coverImage} alt={ui("companyCover", {company:company.name})} fill unoptimized className="object-contain" /> : null}</div>
        <div className="relative mx-auto max-w-6xl px-5 pb-8 pt-32 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-orange-50 text-3xl font-black text-orange-600 shadow-md"><CompanyLogo src={company.logo} name={company.name} sizes="112px" /></div>
            <div className="min-w-0 flex-1 pb-1"><h1 className="flex items-center gap-2 text-3xl font-black md:text-4xl">{company.name}<BadgeCheck className="text-blue-600" size={26} /></h1><p className="mt-2 text-gray-600">{company.headline || company.industry}</p><div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold text-gray-600"><span className="inline-flex items-center gap-1"><MapPin size={16} />{translateOpportunityText(company.headquarters?.city || t("companies_slug__abd1492145"), language)}</span><span className="inline-flex items-center gap-1"><BriefcaseBusiness size={16} />{company.metrics?.activeJobsCount || jobs.length} {t("companies_slug__d3e2d74eba")}</span><span className="inline-flex items-center gap-1"><Users size={16} />{company.companySize || ui("notShared")}</span></div></div>
            <div className="flex gap-2"><button onClick={toggleFollow} disabled={working === "follow"} className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-black ${following ? "bg-orange-500 text-white" : "border border-orange-200 bg-white text-orange-700"}`}>{following ? <Bell size={17} /> : <Heart size={17} />}{following ? ui("following") : ui("follow")}</button>{company.website ? <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-black">{t("companies_slug__b5a229ac8b")}<ExternalLink size={15} /></a> : null}</div>
          </div>
        </div>
      </section>

      <nav className="sticky top-20 z-20 border-b border-orange-100 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 lg:px-8">{tabs.map((tab) => <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`border-b-2 px-4 py-4 text-sm font-black capitalize ${activeTab === tab.key ? "border-orange-500 text-orange-600" : "border-transparent text-gray-500"}`}>{tab.label}</button>)}<Link href={localeHref(`/companies/${slug}/jobs`)} className="border-b-2 border-transparent px-4 py-4 text-sm font-black text-gray-500">{t("companies_slug__57ddfdf1c3")}{company.metrics?.activeJobsCount || jobs.length})</Link></div></nav>

      <div className="mx-auto max-w-6xl px-5 py-8 lg:px-8">
        {message ? <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-bold text-green-700">{message}</div> : null}{error ? <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
        {activeTab === "overview" ? <div className="grid gap-6 lg:grid-cols-[1fr_320px]"><div className="space-y-6"><Card title={ui("aboutCompany", { company: company.name })}><p className="whitespace-pre-line text-sm leading-7 text-gray-600">{company.description || t("companies_slug__80dbf858e2")}</p></Card>{company.benefits?.length || company.culture?.length ? <Card title={t("companies_slug__3e2899d227")}><div className="flex flex-wrap gap-2">{[...(company.benefits || []), ...(company.culture || [])].map((item) => <span key={item} className="rounded-full bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">{item}</span>)}</div></Card> : null}{company.media?.length ? <Card title={t("companies_slug__d034f87216")}><div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">{company.media.map((item) => <figure key={item._id} className="overflow-hidden rounded-xl border border-gray-100"><Image src={item.url} alt={item.caption || t("companies_slug__09fd2948a8")} width={480} height={320} unoptimized className="h-40 w-full object-cover" /><figcaption className="p-3 text-xs font-semibold text-gray-600">{item.caption || t("companies_slug__268fa3ca20")}</figcaption></figure>)}</div></Card> : null}<Card title={t("companies_slug__f5f8be4aea")}><div className="space-y-3">{jobs.slice(0, 6).map((job) => <JobRow key={job._id} job={job} t={t} localeHref={localeHref} language={language} />)}{!jobs.length ? <p className="text-sm text-gray-500">{t("companies_slug__c127f1c230")}</p> : null}</div><Link href={localeHref(`/companies/${slug}/jobs`)} className="mt-4 inline-flex rounded-lg bg-orange-500 px-4 py-2 text-sm font-black text-white">{t("companies_slug__bd81cc6b6b")}</Link></Card></div><aside className="space-y-5"><Card title={t("companies_slug__bb694ce9a5")}><Metric icon={BadgeCheck} label={t("companies_slug__999f23fcd7")} value={ui("verified")} /><Metric icon={Clock3} label={t("companies_slug__b8e3c6d2e8")} value={company.metrics?.medianResponseHours ? ui("medianResponseHours", { count: company.metrics.medianResponseHours }) : ui("buildingHistory")} /><Metric icon={MessageSquareText} label={t("companies_slug__43633d1094")} value={company.metrics?.responseRate ? `${company.metrics.responseRate}%` : ui("buildingHistory")} /><Metric icon={Users} label={t("companies_slug__2abc286dd0")} value={company.metrics?.hiresCount || 0} /></Card><Card title={t("companies_slug__0a41f0a390")}><Detail label={t("companies_slug__b44484a0fa")} value={company.industry} /><Detail label={t("companies_slug__6520e44889")} value={company.foundedYear || t("companies_slug__f8a76298d2")} /><Detail label={t("companies_slug__50deca5d24")} value={company.companySize || t("companies_slug__f8a76298d2")} /><Detail label={t("companies_slug__ade0f79756")} value={company.headquarters?.city || t("companies_slug__abd1492145")} /><Detail label={t("companies_slug__a145ab342a")} value={company.metrics?.followersCount || 0} /></Card></aside></div> : null}

        {activeTab === "locations" ? <Card title={t("companies_slug__96cb3ac7e1")}><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{locations.map((location) => <Link key={location._id} href={`/companies/${slug}/locations/${location._id}`} className="rounded-xl border border-gray-200 p-4 transition hover:border-orange-300 hover:bg-orange-50"><h3 className="font-black">{location.name}</h3><p className="mt-2 text-sm text-gray-500">{location.address?.city}{location.address?.state ? `, ${location.address.state}` : ""}</p><p className="mt-3 text-xs font-bold capitalize text-orange-600">{location.type?.replaceAll("_", " ")} {t("companies_slug__64f7f8038e")}</p></Link>)}</div></Card> : null}

        {activeTab === "reviews" ? <div className="grid gap-6 lg:grid-cols-[1fr_360px]"><Card title={reviews.length ? ui("verifiedReviewsRating", { rating: reviewSummary.toFixed(1) }) : ui("verifiedReviews")}><div className="space-y-4">{reviews.map((item) => <article key={item.id} className="rounded-xl border border-gray-100 p-5"><div className="flex items-center justify-between"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black capitalize text-blue-700">{t("companies_slug__4f7838402f")}{item.type}</span><span className="inline-flex items-center gap-1 font-black"><Star className="fill-amber-400 text-amber-400" size={16} />{item.ratings?.overall}/5</span></div><h3 className="mt-4 font-black">{item.title || item.job?.title || t("companies_slug__60da0351a7")}</h3><p className="mt-2 text-sm leading-6 text-gray-600">{item.review}</p>{item.pros ? <p className="mt-3 text-sm text-green-700"><b>{t("companies_slug__6717a5fe1b")}</b> {item.pros}</p> : null}{item.cons ? <p className="mt-2 text-sm text-red-700"><b>{t("companies_slug__dd054e1e2c")}</b> {item.cons}</p> : null}</article>)}{!reviews.length ? <p className="text-sm text-gray-500">{t("companies_slug__e35bf9c593")}</p> : null}</div></Card><Card title={t("companies_slug__6207007d37")}>{candidateUser ? <div className="space-y-3"><select value={reviewForm.applicationId} onChange={(event) => setReviewForm((current) => ({ ...current, applicationId: event.target.value }))} className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm"><option value="">{t("companies_slug__1e691c0ce9")}</option>{applications.map((item) => <option key={item.id} value={item.id}>{item.jobTitle} · {item.rawStatus}</option>)}</select><select value={reviewForm.type} onChange={(event) => setReviewForm((current) => ({ ...current, type: event.target.value }))} className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm"><option value="interview">{t("companies_slug__9e152c40d9")}</option><option value="employment">{t("companies_slug__0e182ac009")}</option></select><input value={reviewForm.title} onChange={(event) => setReviewForm((current) => ({ ...current, title: event.target.value }))} placeholder={t("companies_slug__90d48b5a3c")} className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm" /><textarea value={reviewForm.review} onChange={(event) => setReviewForm((current) => ({ ...current, review: event.target.value }))} rows={5} placeholder={t("companies_slug__76ee2599aa")} className="w-full rounded-lg border border-gray-200 p-3 text-sm" /><div className="grid grid-cols-2 gap-2"><label className="text-xs font-bold">{t("companies_slug__ee62b83057")}<select value={reviewForm.overall} onChange={(event) => setReviewForm((current) => ({ ...current, overall: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-gray-200 px-2">{[5,4,3,2,1].map((value) => <option key={value}>{value}</option>)}</select></label>{reviewForm.type === "interview" ? <label className="text-xs font-bold">{t("companies_slug__be44133ed5")}<select value={reviewForm.difficulty} onChange={(event) => setReviewForm((current) => ({ ...current, difficulty: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-gray-200 px-2"><option value="easy">{t("companies_slug__97c10efe01")}</option><option value="medium">{t("companies_slug__c082456a77")}</option><option value="hard">{t("companies_slug__ed5465b922")}</option></select></label> : null}</div><button onClick={submitReview} className="w-full rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-black text-white">{t("companies_slug__81d1671588")}</button><p className="text-xs leading-5 text-gray-500">{t("companies_slug__a2c84e519b")}</p></div> : <button onClick={() => router.push(`/login?next=${encodeURIComponent(`/companies/${slug}`)}`)} className="w-full rounded-lg bg-gray-900 px-4 py-3 text-sm font-black text-white">{t("companies_slug__8b6ccec381")}</button>}</Card></div> : null}

        {activeTab === "salaries" ? <Card title={t("companies_slug__c486155192")}><p className="mb-5 text-sm text-gray-500">{t("companies_slug__875e19d648")}</p><div className="grid gap-4 md:grid-cols-2">{salaries.map((item) => <div key={`${item.title}-${item.category}`} className="rounded-xl border border-gray-200 p-5"><h3 className="font-black">{item.title}</h3><p className="mt-3 text-xl font-black text-orange-600">{formatAmount(item.minAnnual, localeTag)} – {formatAmount(item.maxAnnual, localeTag)}<span className="text-xs text-gray-500"> {t("companies_slug__47db0b7300")}</span></p><p className="mt-2 text-xs text-gray-500">{t("companies_slug__e90a77266e")}{item.sampleSize} {t("companies_slug__adc80c9bc6")}{item.source}</p></div>)}</div>{!salaries.length ? <p className="text-sm text-gray-500">{t("companies_slug__74957d51a2")}</p> : null}</Card> : null}

        {similar.length ? <section className="mt-8"><h2 className="text-xl font-black">{t("companies_slug__66b349af8d")}</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{similar.map((item) => <Link key={item.id} href={`/companies/${item.slug}`} className="rounded-xl border border-orange-100 bg-white p-5 transition hover:-translate-y-1 hover:shadow-md"><h3 className="flex items-center gap-1 font-black">{item.name}<BadgeCheck size={15} className="text-blue-600" /></h3><p className="mt-2 text-sm text-gray-500">{item.industry} · {item.headquarters?.city || t("companies_slug__abd1492145")}</p><p className="mt-3 text-xs font-bold text-orange-600">{item.metrics?.activeJobsCount || 0} {t("companies_slug__d3e2d74eba")}</p></Link>)}</div></section> : null}
      </div>
    </main>
  );
}

function Card({ title, children }) { return <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm"><h2 className="text-xl font-black">{title}</h2><div className="mt-5">{children}</div></section>; }
function Detail({ label, value }) { return <div className="flex justify-between gap-4 border-b border-gray-100 py-3 text-sm"><span className="text-gray-500">{label}</span><span className="text-right font-bold">{value}</span></div>; }
function Metric({ icon: Icon, label, value }) { return <div className="mb-3 flex items-center gap-3 rounded-xl bg-gray-50 p-3"><Icon className="text-orange-500" size={18} /><div><p className="text-xs text-gray-500">{label}</p><p className="text-sm font-black">{value}</p></div></div>; }
function JobRow({ job, t, localeHref, language }) { return <Link href={localeHref(`/jobs/${job.slug}`)} className="block rounded-xl border border-gray-100 p-4 transition hover:border-orange-300 hover:bg-orange-50"><h3 className="font-black">{translateOpportunityText(job.title, language)}</h3><p className="mt-2 text-sm text-gray-500">{translateOpportunityText(job.location?.city, language)} · {translateOpportunityText(String(job.jobType || "").replaceAll("_", " "), language)} · {t("companies_slug_openings", { count: job.openings || 1 })}</p></Link>; }
