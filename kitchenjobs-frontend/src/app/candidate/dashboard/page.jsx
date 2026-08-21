"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bookmark, BriefcaseBusiness, CheckCircle2, Clock3, FileText, MapPin, Search, UserRound } from "lucide-react";
import CompanyLogo from "@/components/company/CompanyLogo";
import { StateMessage } from "@/components/ui/kitchen";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { useCandidateDashboard } from "@/components/candidate/CandidateDashboardProvider";
import { buildJobFilterPath } from "@/lib/jobFilterUrl";
import { buildInternshipFilterPath } from "@/lib/internshipFilterUrl";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

const statusKeys = {
  applied: "applied",
  under_review: "underReview",
  shortlisted: "shortlisted",
  interview_scheduled: "interview",
  rejected: "rejected",
  hired: "hired",
  selected: "selected",
};

export default function CandidateDashboardPage() {
  const { t, language, localeHref } = useCandidateLanguage();
  const { data, loading, error, retry } = useCandidateDashboard();
  const [searchKeyword, setSearchKeyword] = useState("");
  const [selectedOpportunity, setSelectedOpportunity] = useState("");
  const profile = data?.profile || {};
  const completion = Math.max(0, Math.min(100, Number(profile.profileCompletion) || 0));
  const recommendedJobs = (data?.recommendedJobs || []).slice(0, 6);
  const recommendedInternships = (data?.recommendedInternships || []).slice(0, 6);
  const recentApplications = (data?.latestApplications || []).slice(0, 3);
  const candidateName = profile.name?.trim()?.split(" ")[0] || t("candidate");
  const internshipFirst = (profile.jobTypes?.includes("internship") && !profile.jobTypes?.some((type) => type !== "internship"))
    || ["student", "fresher", "internship_seeker"].includes(profile.careerStage);
  const activeOpportunity = selectedOpportunity || (internshipFirst ? "internships" : "jobs");
  const isInternships = activeOpportunity === "internships";
  const recommendations = isInternships ? recommendedInternships : recommendedJobs;
  const searchHref = isInternships
    ? (searchKeyword.trim() ? buildInternshipFilterPath({ keyword: searchKeyword.trim() }) : "/internships")
    : (searchKeyword.trim() ? buildJobFilterPath({ keyword: searchKeyword.trim() }) : "/jobs");
  const missingItems = [
    !profile.headline ? t("professionalHeadline") : null,
    !profile.currentCity ? t("currentCity") : null,
    completion < 100 && profile.headline && profile.currentCity ? t("remainingProfileDetails") : null,
  ].filter(Boolean);

  return (
    <div className="min-w-0 space-y-10">
      <section aria-labelledby="candidate-home-title" className="border-b border-slate-200 pb-8">
        <p className="text-sm font-semibold text-[#F97316]">{t("welcomeCandidate", { name: candidateName })}</p>
        <div className="mt-2 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 id="candidate-home-title" className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{t("dashboardNextStepTitle")}</h1>
            <p className="mt-3 text-base leading-7 text-slate-600">{t("dashboardNextStepText")}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={() => setSelectedOpportunity("jobs")} aria-pressed={!isInternships} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 ${!isInternships ? "bg-[#F97316] text-white hover:bg-orange-600" : "border border-slate-300 bg-white text-slate-700 hover:border-orange-300"}`}><BriefcaseBusiness size={18} aria-hidden="true" />{t("jobs")}</button>
            <button type="button" onClick={() => setSelectedOpportunity("internships")} aria-pressed={isInternships} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200 ${isInternships ? "bg-[#F97316] text-white hover:bg-orange-600" : "border border-slate-300 bg-white text-slate-700 hover:border-orange-300"}`}><UserRound size={18} aria-hidden="true" />{t("internships")}</button>
          </div>
        </div>

        <div className="mt-6 flex min-w-0 items-center rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-orange-300 focus-within:ring-4 focus-within:ring-orange-100">
          <Search size={20} className="ml-2 shrink-0 text-slate-400" aria-hidden="true" />
          <label htmlFor="dashboard-opportunity-search" className="sr-only">{isInternships ? t("searchInternships") : t("searchJobsLabel")}</label>
          <input id="dashboard-opportunity-search" value={searchKeyword} onChange={(event) => setSearchKeyword(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); window.location.href = localeHref(searchHref); } }} placeholder={isInternships ? t("internshipSearchPlaceholder") : t("searchPlaceholder")} className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-800 outline-none" />
          <Link href={localeHref(searchHref)} className="hidden min-h-10 items-center rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800 sm:inline-flex">{isInternships ? t("searchInternships") : t("searchJobs")}</Link>
        </div>
      </section>

      <section aria-labelledby="next-step-title" className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-sm font-semibold text-orange-700">{t("profileProgress")}</p><h2 id="next-step-title" className="mt-1 text-xl font-bold text-slate-950">{t("profilePercentComplete", { percent: completion })}</h2></div>
            <span className="text-2xl font-bold text-slate-950" aria-hidden="true">{completion}%</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={t("profileProgress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}><div className="h-full rounded-full bg-[#F97316] transition-[width]" style={{ width: `${completion}%` }} /></div>
          {missingItems.length ? <div className="mt-5"><p className="text-sm font-semibold text-slate-800">{t("addNext")}</p><ul className="mt-2 space-y-2 text-sm text-slate-600">{missingItems.slice(0, 3).map((item) => <li key={item} className="flex items-center gap-2"><Clock3 size={15} className="text-orange-500" aria-hidden="true" />{item}</li>)}</ul></div> : <p className="mt-5 flex items-center gap-2 text-sm font-medium text-emerald-700"><CheckCircle2 size={17} aria-hidden="true" />{t("profileReady")}</p>}
          <Link href={localeHref("/candidate/profile")} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-800">{completion < 100 ? t("completeProfile") : t("reviewProfile")}<ArrowRight size={16} aria-hidden="true" /></Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <p className="text-sm font-semibold text-orange-700">{t("helpfulNextStep")}</p>
          <h2 className="mt-1 text-xl font-bold text-slate-950">{t("resumeNextStepTitle")}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{t("resumeNextStepText")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={localeHref("/candidate/resume")} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800"><FileText size={17} aria-hidden="true" />{t("buildResume")}</Link>
            {Number(data?.stats?.savedJobs) > 0 ? <Link href={localeHref("/candidate/saved-jobs")} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-700"><Bookmark size={17} aria-hidden="true" />{t("savedCount", { count: data.stats.savedJobs })}</Link> : null}
          </div>
        </div>
      </section>

      <section aria-labelledby="recommended-opportunities-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h2 id="recommended-opportunities-title" className="text-2xl font-bold text-slate-950">{isInternships ? t("recommendedInternships") : t("recommendedJobs")}</h2><p className="mt-1 text-sm text-slate-600">{isInternships ? t("recommendedInternshipsDescription") : (data?.recommendationMode === "personalized" ? t("recommendedJobsDescription") : t("discoveryRecommendations"))}</p></div><Link href={localeHref(isInternships ? "/internships" : "/jobs")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-800">{isInternships ? t("viewAllInternships") : t("viewAllJobs")}<ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="mt-5">
          {loading ? <StateMessage type="loading" title={t("loadingRecommendations")} description={isInternships ? t("findingInternships") : t("findingJobs")} /> : error ? <StateMessage type="error" title={t("recommendationsLoadError")} description={t("dashboardFriendlyError")} action={<button type="button" onClick={retry} className="kj-button-primary">{t("tryAgain")}</button>} /> : recommendations.length === 0 ? <StateMessage type="empty" title={isInternships ? t("noRecommendedInternships") : t("noRecommendedJobs")} description={isInternships ? t("noInternshipRecommendationsDescription") : t("noRecommendationsDescription")} actionLabel={isInternships ? t("exploreInternships") : t("browseJobs")} actionHref={localeHref(isInternships ? "/internships" : "/jobs")} /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{recommendations.map((job) => <Link key={job.id || `${job.title}-${job.company}`} href={localeHref(job.slug ? `${isInternships ? "/internships" : "/jobs"}/${job.slug}` : (isInternships ? "/internships" : "/jobs"))} className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-orange-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"><span className="mb-3 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-700">{isInternships ? t("internshipOpportunity") : t("jobOpportunity")}</span><div className="flex items-start gap-3"><div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"><CompanyLogo src={job.logo} name={job.company} sizes="44px" /></div><div className="min-w-0"><h3 className="line-clamp-2 font-bold text-slate-950 group-hover:text-orange-700">{translateOpportunityText(job.title, language)}</h3><p className="mt-1 truncate text-sm text-slate-600">{job.company}</p></div></div><div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600"><span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{translateOpportunityText(job.location, language)}</span><span className="inline-flex items-center gap-1.5"><BriefcaseBusiness size={15} aria-hidden="true" />{translateOpportunityText(job.type, language)}</span></div><span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700">{isInternships ? t("viewInternship") : t("viewJob")}<ArrowRight size={15} aria-hidden="true" /></span></Link>)}</div>}
        </div>
      </section>

      <section aria-labelledby="recent-applications-title" className="border-t border-slate-200 pt-8">
        <div className="flex items-end justify-between gap-4"><div><h2 id="recent-applications-title" className="text-2xl font-bold text-slate-950">{t("recentApplications")}</h2><p className="mt-1 text-sm text-slate-600">{t("recentApplicationsSimpleText")}</p></div><Link href={localeHref("/candidate/applications")} className="hidden items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-800 sm:inline-flex">{t("viewAllApplications")}<ArrowRight size={16} aria-hidden="true" /></Link></div>
        {loading ? <div className="mt-5"><StateMessage type="loading" title={t("loadingApplications")} /></div> : recentApplications.length ? <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">{recentApplications.map((application) => <Link key={application.id} href={localeHref(`/candidate/applications?application=${application.id}`)} className="flex flex-col gap-3 p-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{["Internship", "internship"].includes(application.type) ? t("internshipApplication") : t("jobApplication")}</span><p className="mt-1 font-semibold text-slate-950">{translateOpportunityText(application.jobTitle, language)}</p><p className="mt-1 text-sm text-slate-600">{application.company}</p></div><span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{t(statusKeys[application.status] || "applied")}</span></Link>)}</div> : <div className="mt-5"><StateMessage type="empty" title={t("noApplicationsYet")} description={t("noApplicationsNextStep")} actionLabel={t("findJobs")} actionHref={localeHref("/jobs")} /></div>}
      </section>
    </div>
  );
}
