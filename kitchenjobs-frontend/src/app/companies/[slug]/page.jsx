"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bell, BriefcaseBusiness, Building2, Clock3, ExternalLink, Heart, Loader2, MapPin, MessageSquareText, Star, Users } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useAppSelector } from "@/redux/hooks";
import CompanyLogo from "@/components/company/CompanyLogo";

const formatAmount = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0);
const tabs = ["overview", "locations", "reviews", "salaries"];

export default function CompanyDetailPage({ params }) {
  const { slug } = use(params);
  const router = useRouter();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const [data, setData] = useState(null);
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
      apiFetch(`/companies/public/${encodeURIComponent(slug)}`),
      apiFetch(`/companies/public/${encodeURIComponent(slug)}/reviews?limit=20`),
      apiFetch(`/companies/public/${encodeURIComponent(slug)}/salary-insights`),
      apiFetch(`/companies/public/${encodeURIComponent(slug)}/similar`),
    ]);
    const [companyResult, reviewsResult, salaryResult, similarResult] = await Promise.all([
      readApiJson(responses[0], "Unable to load this company."),
      readApiJson(responses[1], "Unable to load company reviews."),
      readApiJson(responses[2], "Unable to load salary insights."),
      readApiJson(responses[3], "Unable to load similar companies."),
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
        if (active) setError(requestError.message || "Unable to load this company.");
      }
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    if (!candidateUser) return undefined;

    let active = true;
    apiFetch(`/companies/public/${encodeURIComponent(slug)}/follow`)
      .then((response) => readApiJson(response, "Unable to load follow status."))
      .then((result) => {
        if (active) setFollowing(Boolean(result.data?.following));
      })
      .catch(() => {
        // Following is an optional enhancement; public company data stays usable.
      });

    return () => {
      active = false;
    };
  }, [candidateUser, slug]);

  // The initial effect cannot directly share the resolved company payload with the application request.
  useEffect(() => {
    if (!candidateUser || !data?.company?.name) return;
    let active = true;
    apiFetch("/candidate/applications?limit=50").then((response) => readApiJson(response, "Unable to load applications."))
      .then((result) => { if (active) setApplications((result.data?.applications || []).filter((item) => item.company === data.company.name)); })
      .catch(() => {});
    return () => { active = false; };
  }, [candidateUser, data?.company?.name]);

  const toggleFollow = async () => {
    if (!candidateUser) { router.push(`/login?next=${encodeURIComponent(`/companies/${slug}`)}`); return; }
    setWorking("follow");
    try {
      const response = await apiFetch(`/companies/public/${encodeURIComponent(slug)}/follow`, { method: following ? "DELETE" : "POST", body: following ? undefined : JSON.stringify({ alerts: { newJobs: true, internships: true } }) });
      const result = await readApiJson(response, "Unable to update company follow.");
      setFollowing(!following);
      setMessage(result.message || "Follow preference updated.");
    } catch (requestError) { setError(requestError.message); } finally { setWorking(""); }
  };

  const submitReview = async () => {
    if (!reviewForm.applicationId || !reviewForm.review.trim() || working) return;
    setWorking("review");
    try {
      const response = await apiFetch(`/companies/public/${encodeURIComponent(slug)}/reviews`, { method: "POST", body: JSON.stringify({ applicationId: reviewForm.applicationId, type: reviewForm.type, title: reviewForm.title, review: reviewForm.review, pros: reviewForm.pros, cons: reviewForm.cons, ratings: { overall: Number(reviewForm.overall) }, interview: reviewForm.type === "interview" ? { difficulty: reviewForm.difficulty, rounds: Number(reviewForm.rounds) } : undefined }) });
      const result = await readApiJson(response, "Unable to submit your review.");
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
        <div className="absolute inset-x-0 top-0 flex h-52 items-center justify-center overflow-hidden bg-gradient-to-r from-orange-100 to-amber-50">{company.coverImage ? <Image src={company.coverImage} alt={`${company.name} cover`} fill unoptimized className="object-contain" /> : null}</div>
        <div className="relative mx-auto max-w-6xl px-5 pb-8 pt-32 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-orange-50 text-3xl font-black text-orange-600 shadow-md"><CompanyLogo src={company.logo} name={company.name} sizes="112px" /></div>
            <div className="min-w-0 flex-1 pb-1"><h1 className="flex items-center gap-2 text-3xl font-black md:text-4xl">{company.name}<BadgeCheck className="text-blue-600" size={26} /></h1><p className="mt-2 text-gray-600">{company.headline || company.industry}</p><div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold text-gray-600"><span className="inline-flex items-center gap-1"><MapPin size={16} />{company.headquarters?.city || "India"}</span><span className="inline-flex items-center gap-1"><BriefcaseBusiness size={16} />{company.metrics?.activeJobsCount || jobs.length} open roles</span><span className="inline-flex items-center gap-1"><Users size={16} />{company.companySize || "Size not shared"}</span></div></div>
            <div className="flex gap-2"><button onClick={toggleFollow} disabled={working === "follow"} className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-black ${following ? "bg-orange-500 text-white" : "border border-orange-200 bg-white text-orange-700"}`}>{following ? <Bell size={17} /> : <Heart size={17} />}{following ? "Following" : "Follow"}</button>{company.website ? <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-black">Website <ExternalLink size={15} /></a> : null}</div>
          </div>
        </div>
      </section>

      <nav className="sticky top-20 z-20 border-b border-orange-100 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 lg:px-8">{tabs.map((tab) => <button key={tab} onClick={() => setActiveTab(tab)} className={`border-b-2 px-4 py-4 text-sm font-black capitalize ${activeTab === tab ? "border-orange-500 text-orange-600" : "border-transparent text-gray-500"}`}>{tab}</button>)}<Link href={`/companies/${slug}/jobs`} className="border-b-2 border-transparent px-4 py-4 text-sm font-black text-gray-500">Jobs ({company.metrics?.activeJobsCount || jobs.length})</Link></div></nav>

      <div className="mx-auto max-w-6xl px-5 py-8 lg:px-8">
        {message ? <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-bold text-green-700">{message}</div> : null}{error ? <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
        {activeTab === "overview" ? <div className="grid gap-6 lg:grid-cols-[1fr_320px]"><div className="space-y-6"><Card title={`About ${company.name}`}><p className="whitespace-pre-line text-sm leading-7 text-gray-600">{company.description || "This verified employer has not added a detailed description yet."}</p></Card>{company.benefits?.length || company.culture?.length ? <Card title="Benefits and culture"><div className="flex flex-wrap gap-2">{[...(company.benefits || []), ...(company.culture || [])].map((item) => <span key={item} className="rounded-full bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">{item}</span>)}</div></Card> : null}{company.media?.length ? <Card title="Workplace photos"><div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">{company.media.map((item) => <figure key={item._id} className="overflow-hidden rounded-xl border border-gray-100"><Image src={item.url} alt={item.caption || "Workplace"} width={480} height={320} unoptimized className="h-40 w-full object-cover" /><figcaption className="p-3 text-xs font-semibold text-gray-600">{item.caption || "Workplace photo"}</figcaption></figure>)}</div></Card> : null}<Card title="Recently posted jobs"><div className="space-y-3">{jobs.slice(0, 6).map((job) => <JobRow key={job._id} job={job} />)}{!jobs.length ? <p className="text-sm text-gray-500">No active roles right now.</p> : null}</div><Link href={`/companies/${slug}/jobs`} className="mt-4 inline-flex rounded-lg bg-orange-500 px-4 py-2 text-sm font-black text-white">View all company jobs</Link></Card></div><aside className="space-y-5"><Card title="Hiring trust"><Metric icon={BadgeCheck} label="Identity" value="Verified" /><Metric icon={Clock3} label="Response time" value={company.metrics?.medianResponseHours ? `${company.metrics.medianResponseHours} hours median` : "Building history"} /><Metric icon={MessageSquareText} label="Response rate" value={company.metrics?.responseRate ? `${company.metrics.responseRate}%` : "Building history"} /><Metric icon={Users} label="Confirmed hires" value={company.metrics?.hiresCount || 0} /></Card><Card title="Company details"><Detail label="Industry" value={company.industry} /><Detail label="Founded" value={company.foundedYear || "Not shared"} /><Detail label="Company size" value={company.companySize || "Not shared"} /><Detail label="Headquarters" value={company.headquarters?.city || "India"} /><Detail label="Followers" value={company.metrics?.followersCount || 0} /></Card></aside></div> : null}

        {activeTab === "locations" ? <Card title="Locations and outlets"><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{locations.map((location) => <Link key={location._id} href={`/companies/${slug}/locations/${location._id}`} className="rounded-xl border border-gray-200 p-4 transition hover:border-orange-300 hover:bg-orange-50"><h3 className="font-black">{location.name}</h3><p className="mt-2 text-sm text-gray-500">{location.address?.city}{location.address?.state ? `, ${location.address.state}` : ""}</p><p className="mt-3 text-xs font-bold capitalize text-orange-600">{location.type?.replaceAll("_", " ")} · View jobs</p></Link>)}</div></Card> : null}

        {activeTab === "reviews" ? <div className="grid gap-6 lg:grid-cols-[1fr_360px]"><Card title={`Verified reviews${reviews.length ? ` · ${reviewSummary.toFixed(1)}/5` : ""}`}><div className="space-y-4">{reviews.map((item) => <article key={item.id} className="rounded-xl border border-gray-100 p-5"><div className="flex items-center justify-between"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black capitalize text-blue-700">Verified {item.type}</span><span className="inline-flex items-center gap-1 font-black"><Star className="fill-amber-400 text-amber-400" size={16} />{item.ratings?.overall}/5</span></div><h3 className="mt-4 font-black">{item.title || item.job?.title || "Candidate experience"}</h3><p className="mt-2 text-sm leading-6 text-gray-600">{item.review}</p>{item.pros ? <p className="mt-3 text-sm text-green-700"><b>Pros:</b> {item.pros}</p> : null}{item.cons ? <p className="mt-2 text-sm text-red-700"><b>Cons:</b> {item.cons}</p> : null}</article>)}{!reviews.length ? <p className="text-sm text-gray-500">No approved verified reviews yet.</p> : null}</div></Card><Card title="Share a verified experience">{candidateUser ? <div className="space-y-3"><select value={reviewForm.applicationId} onChange={(event) => setReviewForm((current) => ({ ...current, applicationId: event.target.value }))} className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm"><option value="">Choose your application</option>{applications.map((item) => <option key={item.id} value={item.id}>{item.jobTitle} · {item.rawStatus}</option>)}</select><select value={reviewForm.type} onChange={(event) => setReviewForm((current) => ({ ...current, type: event.target.value }))} className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm"><option value="interview">Interview experience</option><option value="employment">Employment review</option></select><input value={reviewForm.title} onChange={(event) => setReviewForm((current) => ({ ...current, title: event.target.value }))} placeholder="Review title" className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm" /><textarea value={reviewForm.review} onChange={(event) => setReviewForm((current) => ({ ...current, review: event.target.value }))} rows={5} placeholder="Share a fair, factual experience" className="w-full rounded-lg border border-gray-200 p-3 text-sm" /><div className="grid grid-cols-2 gap-2"><label className="text-xs font-bold">Overall rating<select value={reviewForm.overall} onChange={(event) => setReviewForm((current) => ({ ...current, overall: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-gray-200 px-2">{[5,4,3,2,1].map((value) => <option key={value}>{value}</option>)}</select></label>{reviewForm.type === "interview" ? <label className="text-xs font-bold">Difficulty<select value={reviewForm.difficulty} onChange={(event) => setReviewForm((current) => ({ ...current, difficulty: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-gray-200 px-2"><option>easy</option><option>medium</option><option>hard</option></select></label> : null}</div><button onClick={submitReview} className="w-full rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-black text-white">Submit for moderation</button><p className="text-xs leading-5 text-gray-500">Interview reviews require a scheduled interview. Employment reviews require a confirmed hire.</p></div> : <button onClick={() => router.push(`/login?next=${encodeURIComponent(`/companies/${slug}`)}`)} className="w-full rounded-lg bg-gray-900 px-4 py-3 text-sm font-black text-white">Sign in as candidate</button>}</Card></div> : null}

        {activeTab === "salaries" ? <Card title="Salary insights"><p className="mb-5 text-sm text-gray-500">Only aggregates with at least three approved job records are displayed.</p><div className="grid gap-4 md:grid-cols-2">{salaries.map((item) => <div key={`${item.title}-${item.category}`} className="rounded-xl border border-gray-200 p-5"><h3 className="font-black">{item.title}</h3><p className="mt-3 text-xl font-black text-orange-600">{formatAmount(item.minAnnual)} – {formatAmount(item.maxAnnual)}<span className="text-xs text-gray-500"> / year</span></p><p className="mt-2 text-xs text-gray-500">Based on {item.sampleSize} records · {item.source}</p></div>)}</div>{!salaries.length ? <p className="text-sm text-gray-500">Not enough approved salary records to publish a reliable aggregate.</p> : null}</Card> : null}

        {similar.length ? <section className="mt-8"><h2 className="text-xl font-black">Similar verified companies</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{similar.map((item) => <Link key={item.id} href={`/companies/${item.slug}`} className="rounded-xl border border-orange-100 bg-white p-5 transition hover:-translate-y-1 hover:shadow-md"><h3 className="flex items-center gap-1 font-black">{item.name}<BadgeCheck size={15} className="text-blue-600" /></h3><p className="mt-2 text-sm text-gray-500">{item.industry} · {item.headquarters?.city || "India"}</p><p className="mt-3 text-xs font-bold text-orange-600">{item.metrics?.activeJobsCount || 0} open roles</p></Link>)}</div></section> : null}
      </div>
    </main>
  );
}

function Card({ title, children }) { return <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm"><h2 className="text-xl font-black">{title}</h2><div className="mt-5">{children}</div></section>; }
function Detail({ label, value }) { return <div className="flex justify-between gap-4 border-b border-gray-100 py-3 text-sm"><span className="text-gray-500">{label}</span><span className="text-right font-bold">{value}</span></div>; }
function Metric({ icon: Icon, label, value }) { return <div className="mb-3 flex items-center gap-3 rounded-xl bg-gray-50 p-3"><Icon className="text-orange-500" size={18} /><div><p className="text-xs text-gray-500">{label}</p><p className="text-sm font-black">{value}</p></div></div>; }
function JobRow({ job }) { return <Link href={`/jobs/${job.slug}`} className="block rounded-xl border border-gray-100 p-4 transition hover:border-orange-300 hover:bg-orange-50"><h3 className="font-black">{job.title}</h3><p className="mt-2 text-sm text-gray-500">{job.location?.city} · {String(job.jobType || "").replaceAll("_", " ")} · {job.openings || 1} opening(s)</p></Link>; }
