"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarPlus,
  CheckCircle2,
  Copy,
  Eye,
  ExternalLink,
  Loader2,
  PauseCircle,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { FaLinkedinIn } from "react-icons/fa";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import OpportunityTitleCombobox from "@/components/jobs/OpportunityTitleCombobox";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value))
    : "-";
const formatStatus = (value = "") => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

function StatCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-600">
        <Icon size={20} />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-1 text-2xl font-black text-gray-900">{value}</p>
    </div>
  );
}

function SectionCard({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-gray-900">{title}</h2>
      {description ? <p className="mt-1 text-sm text-gray-500">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function AdminJobDetailPage() {
  const params = useParams();
  const jobId = params?.id;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [action, setAction] = useState("");
  const [titleReview, setTitleReview] = useState(null);
  const [extensionDays, setExtensionDays] = useState(15);
  const [extendInternshipDeadline, setExtendInternshipDeadline] = useState(true);
  const [socialPromotion, setSocialPromotion] = useState(null);
  const [linkedinPostUrl, setLinkedinPostUrl] = useState("");
  const [captionCopied, setCaptionCopied] = useState(false);

  const loadJob = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/jobs/${jobId}`);
      const result = await readApiJson(response, "Unable to load job.");
      setData(result.data || null);
      const loadedJob = result.data?.job;
      if (loadedJob) {
        setTitleReview({
          title: loadedJob.title || "",
          roleSearch: loadedJob.canonicalRoleName || loadedJob.title || "",
          canonicalRoleId: loadedJob.canonicalRoleId || "",
          titleMode: loadedJob.titleMode || "custom",
          customTitle: loadedJob.customTitle || loadedJob.title || "",
          category: loadedJob.category || "other",
        });
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to load job.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    const timer = window.setTimeout(loadJob, 0);
    return () => window.clearTimeout(timer);
  }, [loadJob]);

  const loadSocialPromotion = useCallback(async () => {
    if (!jobId) return;
    try {
      const response = await apiFetch(`/admin/jobs/${jobId}/social-promotion`);
      const result = await readApiJson(response, "Unable to prepare LinkedIn promotion.");
      setSocialPromotion(result.data || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to prepare LinkedIn promotion.");
    }
  }, [jobId]);

  useEffect(() => {
    const timer = window.setTimeout(loadSocialPromotion, 0);
    return () => window.clearTimeout(timer);
  }, [loadSocialPromotion]);

  const job = data?.job;
  const applications = data?.applications || [];

  const updateJob = async (updates) => {
    setAction(Object.keys(updates).join("-"));
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/jobs/${jobId}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
      const result = await readApiJson(response, "Unable to update job.");
      setMessage(result.message || "Job updated.");
      await loadJob();
    } catch (requestError) {
      setError(requestError.message || "Unable to update job.");
    } finally {
      setAction("");
    }
  };

  const requestModerationDecision = (moderationAction) => {
    const moderationNote = window.prompt(
      moderationAction === "reject"
        ? "Why is this listing rejected?"
        : "What should the recruiter change?"
    );
    if (!moderationNote?.trim()) return;
    updateJob({ moderationAction, moderationNote: moderationNote.trim() });
  };

  const extendJob = async () => {
    setAction("extend"); setError(""); setMessage("");
    try {
      const response = await apiFetch(`/admin/jobs/${jobId}/extend`, {
        method: "POST",
        body: JSON.stringify({ days: Number(extensionDays), extendApplicationDeadline: extendInternshipDeadline }),
      });
      const result = await readApiJson(response, "Unable to extend opportunity.");
      setMessage(result.message || "Opportunity extended.");
      await loadJob();
    } catch (requestError) {
      setError(requestError.message || "Unable to extend opportunity.");
    } finally { setAction(""); }
  };

  const copyLinkedInCaption = async () => {
    try {
      await navigator.clipboard.writeText(socialPromotion?.caption || "");
      setCaptionCopied(true);
      window.setTimeout(() => setCaptionCopied(false), 2000);
    } catch {
      setError("Your browser could not copy the caption. Select the text and copy it manually.");
    }
  };

  const openLinkedInShare = async () => {
    await copyLinkedInCaption();
    window.open(socialPromotion?.linkedinShareUrl, "_blank", "noopener,noreferrer");
  };

  const confirmLinkedInShare = async () => {
    setAction("linkedin-share"); setError(""); setMessage("");
    try {
      const response = await apiFetch(`/admin/jobs/${jobId}/social-promotion/linkedin`, {
        method: "POST",
        body: JSON.stringify({ postUrl: linkedinPostUrl }),
      });
      const result = await readApiJson(response, "Unable to record the LinkedIn post.");
      setMessage(result.message || "LinkedIn post recorded.");
      setLinkedinPostUrl("");
      await loadSocialPromotion();
    } catch (requestError) {
      setError(requestError.message || "Unable to record the LinkedIn post.");
    } finally { setAction(""); }
  };

  if (loading) {
    return (
      <div className="grid min-h-[420px] place-items-center rounded-2xl border border-gray-200 bg-white">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-600" />
          <p className="mt-3 text-sm font-bold text-gray-600">Loading job...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <Link href="/kj-ops-console/jobs/all" className="inline-flex items-center gap-2 text-sm font-bold text-red-700">
          <ArrowLeft size={16} />
          Back to jobs
        </Link>
        <h1 className="mt-4 text-2xl font-black text-red-900">Job not found</h1>
        <p className="mt-2 text-sm text-red-700">{error || "This job is unavailable."}</p>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <Link href="/kj-ops-console/jobs/all" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600">
          <ArrowLeft size={16} />
          Back to jobs
        </Link>
        <div className="mt-5 flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Job Management</p>
            <h1 className="mt-2 text-3xl font-black text-gray-900">{job.title}</h1>
            <p className="mt-2 text-sm text-gray-500">{job.company?.name || "Company"} · {job.locationLabel || "-"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{formatStatus(job.status)}</span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">{job.publicId}</span>
              {job.isFeatured ? <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-700">Featured</span> : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button onClick={() => updateJob({ moderationAction: "approve" })} disabled={job.status === "active" || action.includes("moderationAction")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-60">
              <CheckCircle2 size={16} /> Approve
            </button>
            <button onClick={() => updateJob({ status: job.status === "paused" ? "active" : "paused" })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-black text-gray-700 hover:bg-gray-50">
              <PauseCircle size={16} /> {job.status === "paused" ? "Resume" : "Pause"}
            </button>
            <button onClick={() => updateJob({ status: "closed" })} disabled={job.status === "closed"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-100 px-5 text-sm font-black text-red-600 hover:bg-red-50 disabled:opacity-60">
              <XCircle size={16} /> Close
            </button>
            <button onClick={() => requestModerationDecision("request_changes")} className="inline-flex h-11 items-center justify-center rounded-xl border border-amber-200 px-5 text-sm font-black text-amber-700 hover:bg-amber-50">
              Request changes
            </button>
            <button onClick={() => requestModerationDecision("reject")} className="inline-flex h-11 items-center justify-center rounded-xl border border-red-200 px-5 text-sm font-black text-red-700 hover:bg-red-50">
              Reject
            </button>
            <button onClick={() => updateJob({ isFeatured: !job.isFeatured })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 px-5 text-sm font-black text-orange-600 hover:bg-orange-50">
              <Star size={16} /> {job.isFeatured ? "Remove Featured" : "Make Featured"}
            </button>
          </div>
        </div>
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <section className={`rounded-2xl border p-5 shadow-sm ${job.riskAssessment?.requiresReview ? "border-red-200 bg-red-50" : "border-emerald-200 bg-emerald-50"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-wider text-gray-500">Rule-based safety screening</p><h2 className="mt-1 text-lg font-black text-gray-900">{job.riskAssessment?.requiresReview ? "Human review required" : "No elevated automated risk"}</h2></div><span className="rounded-full bg-white px-3 py-1 text-xs font-black uppercase text-gray-700">{job.riskAssessment?.level || "low"} · score {job.riskAssessment?.score || 0}</span></div>
        <p className="mt-3 text-sm leading-6 text-gray-700">These checks only prioritize review. They never reject a listing or punish a recruiter automatically.</p>
        {job.riskAssessment?.findings?.length ? <div className="mt-4 space-y-2">{job.riskAssessment.findings.map((finding) => <div key={finding.code} className="rounded-xl border border-white bg-white/80 p-3 text-sm font-bold text-gray-800">{finding.label}<span className="ml-2 text-xs uppercase text-red-600">{finding.severity}</span></div>)}</div> : null}
      </section>

      <section className="rounded-2xl border border-sky-200 bg-sky-50 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div><div className="flex items-center gap-2 text-sky-800"><FaLinkedinIn size={20} /><h2 className="font-black">LinkedIn promotion</h2></div><p className="mt-2 text-sm text-sky-900/70">KitchenJobs prepares the post and tracked application link. An admin reviews and publishes it manually from the official KitchenJobs LinkedIn Page.</p></div>
          <span className={`w-fit rounded-full px-3 py-1 text-xs font-black ${socialPromotion?.eligible ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{socialPromotion?.eligible ? "Ready to share" : "Not eligible"}</span>
        </div>
        <p className="mt-3 text-sm font-semibold text-gray-700">{socialPromotion?.reason || "Preparing promotion details..."}</p>
        {socialPromotion ? <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
          <div><label className="text-xs font-black uppercase tracking-wide text-gray-500">Generated LinkedIn caption</label><textarea readOnly value={socialPromotion.caption || ""} rows={10} className="mt-2 w-full resize-y rounded-xl border border-sky-200 bg-white p-4 text-sm leading-6 text-gray-800 outline-none" /><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={copyLinkedInCaption} className="inline-flex h-10 items-center gap-2 rounded-xl border border-sky-200 bg-white px-4 text-sm font-black text-sky-700"><Copy size={15} />{captionCopied ? "Copied" : "Copy caption"}</button><button type="button" onClick={openLinkedInShare} disabled={!socialPromotion.eligible} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0a66c2] px-4 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-40"><ExternalLink size={15} />Copy and open LinkedIn</button></div></div>
          <div className="space-y-4"><div><p className="text-xs font-black uppercase tracking-wide text-gray-500">Tracked KitchenJobs link</p><a href={socialPromotion.destinationUrl} target="_blank" rel="noreferrer" className="mt-2 block break-all rounded-xl border border-sky-200 bg-white p-3 text-xs font-bold text-sky-700">{socialPromotion.destinationUrl}</a></div><div><label className="text-xs font-black uppercase tracking-wide text-gray-500">Published LinkedIn post URL</label><input value={linkedinPostUrl} onChange={(event) => setLinkedinPostUrl(event.target.value)} placeholder="https://www.linkedin.com/posts/..." className="mt-2 h-11 w-full rounded-xl border border-sky-200 bg-white px-3 text-sm outline-none focus:border-sky-500" /><button type="button" onClick={confirmLinkedInShare} disabled={!socialPromotion.eligible || !linkedinPostUrl.trim() || action === "linkedin-share"} className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gray-950 px-4 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-40">{action === "linkedin-share" ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}Record published post</button><p className="mt-2 text-xs leading-5 text-gray-500">After publishing on LinkedIn, paste the real post URL here. This creates the audit history; opening the share screen alone is not counted as published.</p></div>{socialPromotion.history?.length ? <div><p className="text-xs font-black uppercase tracking-wide text-gray-500">Share history</p><div className="mt-2 space-y-2">{socialPromotion.history.slice(0, 5).map((share) => <a key={share._id || share.postUrl} href={share.postUrl} target="_blank" rel="noreferrer" className="block rounded-xl border border-sky-100 bg-white p-3 text-xs text-gray-600"><span className="font-black text-sky-700">View LinkedIn post</span><span className="mt-1 block">{formatDate(share.sharedAt)}{share.sharedBy?.name ? ` · ${share.sharedBy.name}` : ""}</span></a>)}</div></div> : null}</div>
        </div> : null}
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-5 shadow-sm lg:flex-row lg:items-end lg:justify-between">
        <div><h2 className="font-black text-gray-900">Extend opportunity</h2><p className="mt-1 text-sm text-gray-600">Adds time after the current expiry, or from today if already expired. The recruiter is notified and the action is audited.</p>{job.jobType === "internship" ? <label className="mt-3 flex items-center gap-2 text-sm font-bold text-gray-700"><input type="checkbox" checked={extendInternshipDeadline} onChange={(event) => setExtendInternshipDeadline(event.target.checked)} className="h-4 w-4 accent-orange-600" />Move the internship application deadline to the new expiry</label> : null}</div>
        <div className="flex items-end gap-2"><label className="text-xs font-bold text-gray-700">Additional days<input type="number" min="1" max="365" value={extensionDays} onChange={(event) => setExtensionDays(event.target.value)} className="mt-1 h-11 w-28 rounded-xl border border-orange-200 bg-white px-3 text-sm font-bold outline-none focus:border-orange-500" /></label><button type="button" onClick={extendJob} disabled={action === "extend" || Number(extensionDays) < 1 || Number(extensionDays) > 365 || !["active", "expired"].includes(job.status) || job.isFilled} className="inline-flex h-11 items-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50">{action === "extend" ? <Loader2 size={16} className="animate-spin" /> : <CalendarPlus size={16} />}Extend</button></div>
      </section>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} title="Applications" value={formatNumber(job.applicationsCount)} />
        <StatCard icon={Eye} title="Views" value={formatNumber(job.views)} />
        <StatCard icon={BriefcaseBusiness} title="Openings" value={formatNumber(job.openings)} />
        <StatCard icon={Star} title="Featured" value={job.isFeatured ? "Yes" : "No"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="xl:col-span-2">
          <SectionCard
            title="Title moderation"
            description="Review a custom title, map it to the shared role catalog, or correct its public wording."
          >
            {titleReview ? (
              <div className="grid gap-5 lg:grid-cols-3">
                <div>
                  <label className="text-sm font-bold text-gray-700">Canonical role</label>
                  <div className="mt-2">
                    <OpportunityTitleCombobox
                      value={titleReview.roleSearch}
                      canonicalRoleId={titleReview.canonicalRoleId}
                      titleMode={titleReview.titleMode}
                      jobType={job.jobType}
                      category={titleReview.category}
                      onChange={(selection) =>
                        setTitleReview((current) => ({
                          ...current,
                          roleSearch: selection.title,
                          title: selection.title,
                          canonicalRoleId: selection.canonicalRoleId,
                          titleMode: selection.titleMode,
                          customTitle: selection.customTitle,
                          category: selection.suggestedCategory || current.category,
                        }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-bold text-gray-700">Public display title</label>
                  <input
                    value={titleReview.title}
                    maxLength={140}
                    onChange={(event) =>
                      setTitleReview((current) => ({ ...current, title: event.target.value }))
                    }
                    className="mt-2 h-12 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-orange-400"
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    Source: {titleReview.titleMode === "catalog" ? "Catalog role" : "Custom title"}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-bold text-gray-700">Category</label>
                  <select
                    value={titleReview.category}
                    onChange={(event) =>
                      setTitleReview((current) => ({ ...current, category: event.target.value }))
                    }
                    className="mt-2 h-12 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-orange-400"
                  >
                    {["chef", "bakery", "kitchen_staff", "hotel", "restaurant", "barista", "housekeeping", "front_office", "other"].map((category) => (
                      <option key={category} value={category}>{formatStatus(category)}</option>
                    ))}
                  </select>
                  <button
                    onClick={() =>
                      updateJob({
                        title: titleReview.title,
                        canonicalRoleId: titleReview.canonicalRoleId,
                        titleMode: titleReview.titleMode,
                        customTitle:
                          titleReview.titleMode === "custom" ? titleReview.title : "",
                        category: titleReview.category,
                      })
                    }
                    className="mt-3 h-11 w-full rounded-xl bg-orange-600 px-5 text-sm font-black text-white hover:bg-orange-700 disabled:opacity-60"
                    disabled={!titleReview.title.trim() || Boolean(action)}
                  >
                    Save title mapping
                  </button>
                </div>
              </div>
            ) : null}
          </SectionCard>
        </div>
        <SectionCard title="Job information" description="Public job and recruiter data.">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Company", job.company?.name],
              ["Location", job.locationLabel],
              ["Job type", formatStatus(job.jobType)],
              ["Salary", job.salaryLabel],
              ["Experience", job.experienceLabel],
              ["Posted by", job.postedBy?.email],
              ["Published", formatDate(job.publishedAt)],
              ["Expires", formatDate(job.expiresAt)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-gray-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{label}</p>
                <p className="mt-1 break-words text-sm font-bold text-gray-900">{value || "-"}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Company snapshot" description="Company fields visible on public job detail.">
          <div className="space-y-3 text-sm text-gray-700">
            <p><span className="font-bold text-gray-900">Industry:</span> {job.company?.industry || "-"}</p>
            <p><span className="font-bold text-gray-900">Website:</span> {job.company?.website || "-"}</p>
            <p><span className="font-bold text-gray-900">Description:</span> {job.company?.description || "-"}</p>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Recent applications" description="Latest candidates who applied to this job.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {["Candidate", "Contact", "Experience", "Applied", "Status"].map((heading) => (
                  <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {applications.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">No applications yet.</td></tr>
              ) : (
                applications.map((application) => (
                  <tr key={application.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                    <td className="px-4 py-4 text-sm font-bold text-gray-900">{application.candidateUser?.name || application.candidateSnapshot?.name || "-"}</td>
                    <td className="px-4 py-4 text-sm text-gray-700">{application.candidateUser?.email || application.candidateSnapshot?.email || "-"}</td>
                    <td className="px-4 py-4 text-sm text-gray-700">{application.candidate?.experienceLabel || "-"}</td>
                    <td className="px-4 py-4 text-sm text-gray-700">{formatDate(application.appliedAt)}</td>
                    <td className="px-4 py-4"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{formatStatus(application.status)}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
