"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Download,
  Loader2,
  Mail,
  Phone,
  User,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "-";

const formatStatus = (value = "") => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

function SectionCard({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-gray-900">{title}</h2>
      {description ? <p className="mt-1 text-sm text-gray-500">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function AdminApplicationDetailPage() {
  const params = useParams();
  const applicationId = params?.id;
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [action, setAction] = useState("");

  const loadApplication = useCallback(async () => {
    if (!applicationId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/applications/${applicationId}`);
      const result = await readApiJson(response, "Unable to load application.");
      setApplication(result.data?.application || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load application.");
      setApplication(null);
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    const timer = window.setTimeout(loadApplication, 0);
    return () => window.clearTimeout(timer);
  }, [loadApplication]);

  const updateStatus = async (status) => {
    setAction(status);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/applications/${applicationId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, note: "Updated by admin." }),
      });
      const result = await readApiJson(response, "Unable to update application.");
      setMessage(result.message || "Application updated.");
      await loadApplication();
    } catch (requestError) {
      setError(requestError.message || "Unable to update application.");
    } finally {
      setAction("");
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[420px] place-items-center rounded-2xl border border-gray-200 bg-white">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-600" />
          <p className="mt-3 text-sm font-bold text-gray-600">Loading application...</p>
        </div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <Link href="/kj-ops-console/applications" className="inline-flex items-center gap-2 text-sm font-bold text-red-700">
          <ArrowLeft size={16} />
          Back to applications
        </Link>
        <h1 className="mt-4 text-2xl font-black text-red-900">Application not found</h1>
        <p className="mt-2 text-sm text-red-700">{error || "This application is unavailable."}</p>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <Link href="/kj-ops-console/applications" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600">
          <ArrowLeft size={16} />
          Back to applications
        </Link>
        <div className="mt-5 flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Application Detail</p>
            <h1 className="mt-2 text-3xl font-black text-gray-900">{application.candidateUser?.name || application.candidateSnapshot?.name || "Candidate"}</h1>
            <p className="mt-2 text-sm text-gray-500">
              Applied for {application.jobSnapshot?.title || application.job?.title || "Job"} · {formatDate(application.appliedAt)}
            </p>
            <span className="mt-3 inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{formatStatus(application.status)}</span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button onClick={() => updateStatus("under_review")} disabled={action === "under_review"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-amber-100 px-5 text-sm font-black text-amber-700 hover:bg-amber-50 disabled:opacity-60">
              <Clock3 size={16} /> Under review
            </button>
            <button onClick={() => updateStatus("shortlisted")} disabled={action === "shortlisted"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-60">
              <CheckCircle2 size={16} /> Shortlist
            </button>
            <button onClick={() => updateStatus("rejected")} disabled={action === "rejected"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-100 px-5 text-sm font-black text-red-600 hover:bg-red-50 disabled:opacity-60">
              <XCircle size={16} /> Reject
            </button>
          </div>
        </div>
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard title="Candidate" description="Applicant contact and profile snapshot.">
          <div className="space-y-3 text-sm text-gray-700">
            <p className="flex items-center gap-2"><User size={15} className="text-orange-600" /> {application.candidateUser?.name || application.candidateSnapshot?.name || "-"}</p>
            <p className="flex items-center gap-2"><Mail size={15} className="text-orange-600" /> {application.candidateUser?.email || application.candidateSnapshot?.email || "-"}</p>
            <p className="flex items-center gap-2"><Phone size={15} className="text-orange-600" /> {application.candidateUser?.phone || application.candidateSnapshot?.phone || "-"}</p>
            <p>City: <span className="font-bold">{application.candidateSnapshot?.currentCity || application.candidate?.currentCity || "-"}</span></p>
          </div>
        </SectionCard>

        <SectionCard title="Job" description="Job and company snapshot from application time.">
          <div className="space-y-3 text-sm text-gray-700">
            <p className="flex items-center gap-2"><BriefcaseBusiness size={15} className="text-orange-600" /> {application.jobSnapshot?.title || application.job?.title || "-"}</p>
            <p>Company: <span className="font-bold">{application.jobSnapshot?.companyName || application.job?.company?.name || "-"}</span></p>
            <p>Location: <span className="font-bold">{application.jobSnapshot?.location || application.job?.locationLabel || "-"}</span></p>
            <p>Recruiter: <span className="font-bold">{application.recruiter?.email || "-"}</span></p>
          </div>
        </SectionCard>

        <SectionCard title="Resume" description="Resume submitted with this application.">
          {application.resumeSnapshot?.url ? (
            <a href={application.resumeSnapshot.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white hover:bg-orange-600">
              <Download size={16} />
              Open resume
            </a>
          ) : (
            <p className="text-sm text-gray-500">No resume snapshot attached.</p>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Screening answers" description="Candidate answers submitted during apply flow.">
        {(application.screeningAnswers || []).length === 0 ? (
          <p className="text-sm text-gray-500">No screening answers submitted.</p>
        ) : (
          <div className="space-y-3">
            {application.screeningAnswers.map((answer, index) => (
              <div key={`${answer.question}-${index}`} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className="text-sm font-black text-gray-900">{answer.question}</p>
                <p className="mt-2 text-sm text-gray-700">{Array.isArray(answer.answer) ? answer.answer.join(", ") : String(answer.answer || "-")}</p>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {application.interview?.scheduledAt ? (
        <SectionCard title="Interview coordination" description="Candidate and recruiter attendance are stored independently. A disagreement requires review and does not trigger an automatic penalty.">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs font-bold uppercase text-gray-400">Schedule</p><p className="mt-1 font-black text-gray-900">{formatDate(application.interview.scheduledAt)}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs font-bold uppercase text-gray-400">Coordination</p><p className="mt-1 font-black text-gray-900">{formatStatus(application.interview.coordinationStatus || application.interview.status)}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs font-bold uppercase text-gray-400">Candidate attendance</p><p className="mt-1 font-black text-gray-900">{formatStatus(application.interview.attendance?.candidate?.status || "pending")}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs font-bold uppercase text-gray-400">Recruiter attendance</p><p className="mt-1 font-black text-gray-900">{formatStatus(application.interview.attendance?.recruiter?.status || "pending")}</p></div>
          </div>
          {application.interview.candidateResponse?.note ? <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="text-xs font-black uppercase text-blue-700">Candidate coordination note</p><p className="mt-2 text-sm text-blue-900">{application.interview.candidateResponse.note}</p></div> : null}
          {application.interview.attendance?.recruiter?.privateNote ? <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-xs font-black uppercase text-amber-700">Authorized admin only · recruiter private note</p><p className="mt-2 text-sm text-amber-900">{application.interview.attendance.recruiter.privateNote}</p></div> : null}
        </SectionCard>
      ) : null}

      {application.placementOutcome?.offer?.sentAt ? (
        <SectionCard title="Offer and joining outcome" description="Independent candidate and recruiter confirmations. Conflicting answers must not be silently changed.">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs font-bold uppercase text-gray-400">Outcome</p><p className="mt-1 font-black text-gray-900">{formatStatus(application.placementOutcome.status)}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs font-bold uppercase text-gray-400">Joining date</p><p className="mt-1 font-black text-gray-900">{formatDate(application.placementOutcome.offer?.joiningDate)}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs font-bold uppercase text-gray-400">Candidate answer</p><p className="mt-1 font-black text-gray-900">{formatStatus(application.placementOutcome.candidateJoining?.status || application.placementOutcome.candidateResponse?.status || "pending")}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs font-bold uppercase text-gray-400">Recruiter answer</p><p className="mt-1 font-black text-gray-900">{formatStatus(application.placementOutcome.recruiterJoining?.status || "pending")}</p></div>
          </div>
          {application.placementOutcome.offer?.privateRecruiterNote || application.placementOutcome.recruiterJoining?.privateNote ? <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-xs font-black uppercase text-amber-700">Authorized admin only · recruiter private note</p><p className="mt-2 text-sm text-amber-900">{application.placementOutcome.recruiterJoining?.privateNote || application.placementOutcome.offer?.privateRecruiterNote}</p></div> : null}
          <div className="mt-4 space-y-2">{(application.placementOutcome.history || []).map((item, index) => <div key={`${item.action}-${index}`} className="rounded-xl border border-gray-100 p-3"><p className="text-sm font-bold text-gray-900">{formatStatus(item.action)} · {formatStatus(item.actorRole)}</p><p className="mt-1 text-xs text-gray-500">{formatDate(item.at)}</p>{item.note ? <p className="mt-2 text-sm text-gray-700">{item.note}</p> : null}</div>)}</div>
        </SectionCard>
      ) : null}

      <SectionCard title="Timeline" description="Application status history.">
        {(application.timeline || []).length === 0 ? (
          <p className="text-sm text-gray-500">No timeline yet.</p>
        ) : (
          <div className="space-y-3">
            {application.timeline.map((item, index) => (
              <div key={`${item.label}-${index}`} className="rounded-xl border border-gray-100 p-4">
                <p className="text-sm font-black text-gray-900">{item.label || formatStatus(item.status)}</p>
                <p className="mt-1 text-xs text-gray-500">{formatDate(item.at)}</p>
                {item.note ? <p className="mt-2 text-sm text-gray-700">{item.note}</p> : null}
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
