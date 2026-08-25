"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, BriefcaseBusiness, Building2, ChevronRight, FileText, GraduationCap, MapPin, Search, Sparkles } from "lucide-react";
import { CATEGORIES } from "@/constants/categories";
import { apiFetch } from "@/lib/apiClient";

const resources = [
  { label: "Build your resume", href: "/resume-tips", icon: FileText },
  { label: "Career advice", href: "/career-guide", icon: BookOpen },
  { label: "Interview preparation", href: "/interview-tips", icon: Sparkles },
];

export default function MobileHome() {
  const [jobs, setJobs] = useState([]);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async (type) => {
      const query = new URLSearchParams({ limit: "5", sort: "latest", opportunityType: type });
      const response = await apiFetch(`/jobs?${query}`);
      const result = await response.json().catch(() => ({}));
      return response.ok ? result.data?.jobs || [] : [];
    };
    Promise.all([load("jobs"), load("internships")]).then(([jobRows, internshipRows]) => {
      if (active) { setJobs(jobRows); setInternships(internshipRows); }
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return <div className="bg-[#f8fafc] pb-20 md:hidden">
    <section className="bg-gradient-to-b from-orange-50 to-white px-4 pb-5 pt-5">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-orange-600">India&apos;s kitchen workforce platform</p>
      <h1 className="mt-2 text-[28px] font-black leading-[1.12] text-slate-950">Find your next <span className="text-orange-500">kitchen opportunity</span></h1>
      <p className="mt-2 text-sm leading-5 text-slate-600">Search verified jobs and internships across India.</p>
      <form action="/jobs" className="mt-4 rounded-2xl border border-orange-100 bg-white p-3 shadow-sm">
        <label className="relative block"><span className="sr-only">Search jobs, companies or skills</span><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input name="keyword" placeholder="Search jobs, companies, skills..." className="h-12 w-full rounded-xl bg-slate-50 pl-10 pr-3 text-base outline-none focus:ring-2 focus:ring-orange-400" /></label>
        <div className="mt-2 grid grid-cols-[1fr_112px] gap-2"><label className="relative"><span className="sr-only">Location</span><MapPin size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input name="location" placeholder="Location" className="h-11 w-full rounded-xl bg-slate-50 pl-9 pr-2 text-sm outline-none focus:ring-2 focus:ring-orange-400" /></label><button className="h-11 rounded-xl bg-orange-500 text-sm font-black text-white shadow-sm">Search jobs</button></div>
      </form>
    </section>

    <MobileSection title="Quick categories" action="View all" href="/jobs">
      <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-2 scrollbar-hide">{CATEGORIES.map(({ title, href, icon: Icon }) => <Link key={title} href={href} className="flex min-w-[112px] snap-start flex-col items-center rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm"><span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600"><Icon size={19} /></span><span className="mt-2 line-clamp-2 text-xs font-black leading-4 text-slate-800">{title.replace(" Jobs", "")}</span></Link>)}</div>
    </MobileSection>

    <MobileSection title="Popular jobs near you" action="View all jobs" href="/jobs">
      <OpportunityRow items={jobs} loading={loading} type="job" />
    </MobileSection>

    <MobileSection title="Internships for you" action="View all internships" href="/internships" icon={GraduationCap}>
      <OpportunityRow items={internships} loading={loading} type="internship" />
    </MobileSection>

    <MobileSection title="Career resources">
      <div className="grid gap-2">{resources.map(({ label, href, icon: Icon }) => <Link key={label} href={href} className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5"><span className="grid h-9 w-9 place-items-center rounded-lg bg-orange-50 text-orange-600"><Icon size={17} /></span><span className="text-sm font-bold text-slate-800">{label}</span><ChevronRight size={17} className="ml-auto text-slate-400" /></Link>)}</div>
    </MobileSection>

    <section className="mx-4 my-5 rounded-2xl bg-slate-950 p-5 text-white"><p className="text-xs font-bold uppercase tracking-wider text-orange-300">Take the next step</p><h2 className="mt-2 text-xl font-black">Find work or start your training today.</h2><div className="mt-4 grid grid-cols-2 gap-2"><Link href="/jobs" className="grid min-h-11 place-items-center rounded-xl bg-orange-500 px-3 text-sm font-black">Find jobs</Link><Link href="/internships" className="grid min-h-11 place-items-center rounded-xl border border-white/20 px-3 text-sm font-black">Internships</Link></div></section>
    <Link href="/recruiter" className="mx-4 mb-5 flex min-h-14 items-center gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-4"><Building2 size={20} className="text-orange-600" /><span><strong className="block text-sm text-slate-900">Hiring kitchen talent?</strong><span className="text-xs text-slate-600">Explore recruiter solutions</span></span><ArrowRight size={18} className="ml-auto text-orange-600" /></Link>
  </div>;
}

function MobileSection({ title, action, href, icon: Icon, children }) {
  return <section className="px-4 py-4"><div className="mb-3 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-lg font-black text-slate-950">{Icon ? <Icon size={19} className="text-orange-600" /> : null}{title}</h2>{action ? <Link href={href} className="flex min-h-11 items-center gap-1 px-1 text-xs font-black text-orange-600">{action}<ChevronRight size={15} /></Link> : null}</div>{children}</section>;
}

function OpportunityRow({ items, loading, type }) {
  if (loading) return <div className="flex gap-3 overflow-hidden">{[1, 2].map((x) => <div key={x} className="h-44 min-w-[82vw] animate-pulse rounded-2xl bg-slate-200" />)}</div>;
  if (!items.length) return <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-500">New {type}s will appear here.</div>;
  return <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide">{items.map((item) => <CompactOpportunity key={item.id || item._id} item={item} type={type} />)}</div>;
}

function CompactOpportunity({ item, type }) {
  const href = type === "internship" ? `/internships/${item.slug}` : `/jobs/${item.slug}`;
  return <Link href={href} className="flex min-h-[176px] w-[82vw] max-w-[320px] shrink-0 snap-start flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600">{type === "internship" ? <GraduationCap size={19} /> : <BriefcaseBusiness size={19} />}</span><div className="min-w-0"><h3 className="line-clamp-2 text-base font-black leading-5 text-slate-950">{item.title}</h3><p className="mt-1 truncate text-xs font-semibold text-slate-500">{item.company || item.companyName || "Kitchen employer"}</p></div></div><div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600"><span className="rounded-lg bg-slate-50 px-2 py-1">{item.location || "India"}</span>{item.experience ? <span className="rounded-lg bg-slate-50 px-2 py-1">{item.experience}</span> : null}{item.salary ? <span className="rounded-lg bg-slate-50 px-2 py-1">{item.salary}</span> : null}</div><div className="mt-auto flex items-center justify-between pt-3"><span className="text-[11px] text-slate-400">{item.posted || item.postedAt || "Recently posted"}</span><span className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-black text-white">View</span></div></Link>;
}
