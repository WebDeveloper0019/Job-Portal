"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, BriefcaseBusiness, Clock3, RefreshCw, SearchCheck, TrendingUp, UsersRound } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { StateMessage } from "@/components/ui/kitchen";

const Metric = ({ label, value, note, icon: Icon, tone = "orange" }) => {
  const tones = { orange: "bg-orange-50 text-orange-600", red: "bg-red-50 text-red-600", amber: "bg-amber-50 text-amber-700", blue: "bg-blue-50 text-blue-600" };
  return <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><span className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}><Icon size={20} /></span><p className="mt-4 text-sm font-bold text-gray-500">{label}</p><strong className="mt-1 block text-3xl font-black text-gray-950">{value ?? "—"}</strong><p className="mt-2 text-xs leading-5 text-gray-500">{note}</p></article>;
};

const fetchReport = async () => {
  const response = await apiFetch("/admin/reports/marketplace-health");
  const result = await readApiJson(response, "Unable to load marketplace health.");
  return result.data || null;
};

function ReviewQueue({ title, description, items }) {
  if (!items.length) return null;
  return <section className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm"><h2 className="text-lg font-black text-gray-950">{title}</h2><p className="mt-1 text-sm text-gray-500">{description}</p><div className="mt-4 divide-y divide-gray-100">{items.map((item) => <div key={item.applicationId} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-gray-950">{item.jobTitle} · {item.companyName}</p><p className="mt-1 text-xs text-gray-500">Candidate: {item.candidateResponse.replaceAll("_", " ")} · Recruiter: {item.recruiterResponse.replaceAll("_", " ")}</p></div><Link href={`/kj-ops-console/applications/${item.applicationId}`} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-red-200 px-4 text-sm font-bold text-red-700">Review application</Link></div>)}</div></section>;
}

export default function MarketplaceHealthPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await fetchReport()); } catch (requestError) { setError(requestError.message || "Unable to load marketplace health."); } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    fetchReport()
      .then((result) => { if (active) setData(result); })
      .catch((requestError) => { if (active) setError(requestError.message || "Unable to load marketplace health."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const applications = data?.applications || {};
  const jobs = data?.jobs || {};
  const outcomes = data?.outcomes || {};
  const interviews = data?.interviews || {};
  const placements = data?.placements || {};
  const funnel = data?.growthFunnel || {};
  const discovery = data?.searchDiscovery || {};
  const retention = data?.retention || {};
  return <div className="space-y-6">
    <header className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-black uppercase tracking-[0.18em] text-orange-600">Marketplace operations</p><h1 className="mt-1 text-2xl font-black text-gray-950">Responsiveness and job health</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-gray-500">Monitor waiting applications, interview coordination, verified hiring outcomes and job freshness without exposing candidate data.</p></div><button type="button" onClick={load} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-black text-white disabled:opacity-50"><RefreshCw size={17} className={loading ? "animate-spin" : ""} />Refresh</button></div></header>
    {loading ? <StateMessage type="loading" title="Loading marketplace health" /> : null}
    {!loading && error ? <StateMessage type="error" title="Marketplace health did not load" description={error} action={<button type="button" onClick={load} className="kj-button-primary">Try again</button>} /> : null}
    {!loading && data ? <>
      <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">{data.privacy}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Waiting for first response" value={applications.awaitingResponse || 0} note="Applications still at the received stage." icon={UsersRound} /><Metric label="Waiting over 24 hours" value={applications.overdue24Hours || 0} note="Recruiters should review these next." icon={Clock3} tone="amber" /><Metric label="Waiting over 48 hours" value={applications.overdue48Hours || 0} note="High-priority marketplace attention." icon={AlertTriangle} tone="red" /><Metric label="Response rate" value={`${applications.responseRate || 0}%`} note={`Median first response: ${applications.medianResponseHours ?? "not available"} hours.`} icon={UsersRound} tone="blue" /></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Active jobs" value={jobs.active || 0} note="Currently available opportunities." icon={BriefcaseBusiness} /><Metric label="Archived jobs" value={jobs.archived || 0} note="Closed pages remain useful but cannot accept applications." icon={BriefcaseBusiness} tone="blue" /><Metric label="Expiring in 7 days" value={jobs.expiringWithin7Days || 0} note="Recruiters can close or update them before expiry." icon={Clock3} tone="amber" /><Metric label="Stale active jobs" value={jobs.staleActive || 0} note="Expired dates still marked active; investigate worker health." icon={AlertTriangle} tone="red" /></div>
      <section><h2 className="mb-3 text-lg font-black text-gray-950">Marketplace growth funnel · last 30 days</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><Metric label="Applications" value={funnel.applications || 0} note="Eligible candidate applications received." icon={TrendingUp} /><Metric label="Reviewed" value={funnel.reviewed || 0} note={`${funnel.reviewRate || 0}% of applications moved beyond received.`} icon={UsersRound} tone="blue" /><Metric label="Shortlisted" value={funnel.shortlisted || 0} note={`${funnel.shortlistRate || 0}% reached shortlist or later.`} icon={UsersRound} /><Metric label="Interviewed" value={funnel.interviewsScheduled || 0} note={`${funnel.interviewRate || 0}% received an interview schedule.`} icon={Clock3} tone="amber" /><Metric label="Verified joins" value={funnel.verifiedJoins || 0} note={`${funnel.joiningRate || 0}% have a two-sided verified joining outcome.`} icon={BriefcaseBusiness} tone="blue" /></div></section>
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><SearchCheck size={20} /></span><div><h2 className="text-lg font-black text-gray-950">Google Jobs discovery delivery · last 30 days</h2><p className="mt-1 text-sm text-gray-500">Notifications target canonical localized URLs. Archived pages are noindex/follow and never contain active JobPosting markup.</p></div></div><div className="mt-5 grid gap-4 sm:grid-cols-3"><Metric label="Submitted" value={discovery.submitted || 0} note="Google accepted the delivery request." icon={SearchCheck} tone="blue" /><Metric label="Failed" value={discovery.failed || 0} note="Configured requests that need investigation." icon={AlertTriangle} tone={discovery.failed ? "red" : "orange"} /><Metric label="Skipped" value={discovery.skipped || 0} note="Indexing credentials were not configured when attempted." icon={Clock3} tone="amber" /></div>{discovery.failedDeliveries?.length ? <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[780px] text-left text-xs"><thead><tr className="border-b bg-gray-50 text-gray-500"><th className="p-3">Opportunity</th><th className="p-3">Action</th><th className="p-3">Error</th><th className="p-3">Recorded</th></tr></thead><tbody>{discovery.failedDeliveries.map((entry) => <tr key={entry.id} className="border-b"><td className="p-3 font-bold">{entry.publicId || entry.url}</td><td className="p-3">{entry.notificationType}</td><td className="max-w-md p-3 text-red-700">{entry.errorMessage || entry.errorCode || "Delivery failed"}</td><td className="p-3">{new Date(entry.createdAt).toLocaleString("en-IN")}</td></tr>)}</tbody></table></div> : null}</section>
      <section><h2 className="mb-3 text-lg font-black text-gray-950">Candidate retention and job alerts</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Saved searches" value={retention.savedSearches || 0} note={`${retention.candidatesWithSavedSearches || 0} candidates can quickly repeat a useful search.`} icon={SearchCheck} /><Metric label="Alerts delivered" value={retention.alertsDelivered || 0} note={`${retention.deliveryRate || 0}% of ${retention.alertsGenerated || 0} generated matches reached a delivery channel.`} icon={TrendingUp} tone="blue" /><Metric label="Alert views" value={retention.alertsViewed || 0} note={`${retention.viewRate || 0}% of generated matches were opened.`} icon={UsersRound} /><Metric label="Alert applications" value={retention.applicationsFromAlerts || 0} note={`${retention.applicationRate || 0}% of generated matches led to an application; ${retention.jobsSavedFromAlerts || 0} were saved.`} icon={BriefcaseBusiness} tone="blue" /></div></section>
      <section><h2 className="mb-3 text-lg font-black text-gray-950">Hiring outcomes · last 30 days</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Positions filled" value={outcomes.filledJobs || 0} note={`Average time to hire: ${outcomes.averageTimeToHireHours ?? "not available"} hours.`} icon={BriefcaseBusiness} tone="blue" /><Metric label="Closed without hire" value={outcomes.closedWithoutHire || 0} note={`${outcomes.closedJobs || 0} total jobs closed with a recorded outcome.`} icon={Clock3} tone="amber" /><Metric label="Applicants informed" value={outcomes.applicantsInformed || 0} note="Open applications finalized through confirmed job closure." icon={UsersRound} /><Metric label="Waiting after closure" value={outcomes.waitingAfterClosure || 0} note="Should remain zero; any value requires operational review." icon={AlertTriangle} tone={outcomes.waitingAfterClosure ? "red" : "orange"} /></div></section>
      <section><h2 className="mb-3 text-lg font-black text-gray-950">Interview coordination · last 30 days</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Scheduled" value={interviews.scheduled || 0} note={`${interviews.confirmationRate || 0}% candidate confirmation rate.`} icon={Clock3} /><Metric label="Completed by both sides" value={interviews.completed || 0} note={`${interviews.completionRate || 0}% verified completion rate.`} icon={UsersRound} tone="blue" /><Metric label="Reschedule requests" value={interviews.rescheduleRequests || 0} note={`Average application-to-interview lead: ${interviews.averageScheduleLeadHours ?? "not available"} hours.`} icon={Clock3} tone="amber" /><Metric label="Attendance disputes" value={interviews.disputed || 0} note={`${interviews.noShows || 0} no-show records; no automatic penalties.`} icon={AlertTriangle} tone={interviews.disputed ? "red" : "orange"} /></div></section>
      <ReviewQueue title="Interview attendance review queue" description="Candidate and recruiter records differ. Review facts before any account action." items={data.interviewDisputes || []} />
      <section><h2 className="mb-3 text-lg font-black text-gray-950">Verified placements · last 30 days</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Metric label="Offers sent" value={placements.offersSent || 0} note={`${placements.accepted || 0} accepted by candidates.`} icon={UsersRound} /><Metric label="Verified hires" value={placements.verified || 0} note={`Average offer-to-verification: ${placements.averageOfferToVerifiedHours ?? "not available"} hours.`} icon={BriefcaseBusiness} tone="blue" /><Metric label="Did not join" value={placements.didNotJoin || 0} note="Recorded without automatically penalizing either account." icon={Clock3} tone="amber" /><Metric label="Disputed outcomes" value={placements.disputed || 0} note="Candidate and recruiter answers differ and may need support review." icon={AlertTriangle} tone={placements.disputed ? "red" : "orange"} /></div></section>
      <ReviewQueue title="Placement outcome review queue" description="Only operational facts are shown here; private recruiter notes are not exposed." items={data.placementDisputes || []} />
    </> : null}
  </div>;
}
