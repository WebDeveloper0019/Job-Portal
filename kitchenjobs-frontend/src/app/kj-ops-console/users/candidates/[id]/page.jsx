"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Ban,
  Bookmark,
  CheckCircle2,
  BriefcaseBusiness,
  Download,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  XCircle,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(value))
    : "-";

const consentRows = (consents = {}) => [
  ["Terms and Conditions", consents.terms],
  ["Phone and email contact", consents.contactByPhoneAndEmail],
  ["Job alerts and newsletter", consents.jobAlertsAndNewsletter],
];

const getDeletionInfo = (user = {}) => {
  if (!user.deletionScheduledAt) return null;
  const scheduledAt = new Date(user.deletionScheduledAt);
  const now = new Date();
  const msLeft = scheduledAt.getTime() - now.getTime();
  const daysLeft = Math.max(0, Math.ceil(msLeft / (24 * 60 * 60 * 1000)));
  return {
    scheduledAt,
    daysLeft,
    label: daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} left` : "Due now",
  };
};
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

export default function AdminCandidateDetailPage() {
  const params = useParams();
  const candidateId = params?.id;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [action, setAction] = useState("");

  const loadCandidate = useCallback(async () => {
    if (!candidateId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/users/candidates/${candidateId}`);
      const result = await readApiJson(response, "Unable to load candidate.");
      setData(result.data || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load candidate.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [candidateId]);

  useEffect(() => {
    const timer = window.setTimeout(loadCandidate, 0);
    return () => window.clearTimeout(timer);
  }, [loadCandidate]);

  const candidate = data?.candidate;
  const applications = data?.applications || [];
  const isBlocked = candidate?.user?.status === "blocked";
  const isDeleted = candidate?.user?.status === "deleted";
  const deletionInfo = getDeletionInfo(candidate?.user);
  const consents = candidate?.user?.consents || {};


  const reviewCandidateAvatar = async (decision) => {
    if (!candidate?.id) return;
    setAction(`avatar-${decision}`);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/candidates/${candidate.id}/avatar/${decision}`, {
        method: "PATCH",
        body: decision === "reject" ? JSON.stringify({ reason: "Profile photo did not meet KitchenJobs guidelines." }) : undefined,
      });
      const result = await readApiJson(response, `Unable to ${decision} profile photo.`);
      setMessage(result.message || `Profile photo ${decision === "approve" ? "approved" : "rejected"}.`);
      await loadCandidate();
    } catch (requestError) {
      setError(requestError.message || `Unable to ${decision} profile photo.`);
    } finally {
      setAction("");
    }
  };

  const updateUserStatus = async () => {
    const nextStatus = isBlocked ? "active" : "blocked";
    setAction(nextStatus);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/${candidate.user.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await readApiJson(response, "Unable to update candidate account.");
      setMessage(result.message || "Candidate account updated.");
      await loadCandidate();
    } catch (requestError) {
      setError(requestError.message || "Unable to update candidate account.");
    } finally {
      setAction("");
    }
  };


  const forceDeleteCandidate = async () => {
    if (!candidate?.id) return;
    const confirmed = window.confirm(
      "Delete this candidate account immediately? This revokes access now and cannot be undone from this screen."
    );
    if (!confirmed) return;

    setAction("force-delete");
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/admin/users/candidates/${candidate.id}/force-delete`, {
        method: "DELETE",
      });
      const result = await readApiJson(response, "Unable to delete candidate account.");
      setMessage(result.message || "Candidate account deleted immediately.");
      await loadCandidate();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete candidate account.");
    } finally {
      setAction("");
    }
  };
  if (loading) {
    return (
      <div className="grid min-h-[420px] place-items-center rounded-2xl border border-gray-200 bg-white">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-600" />
          <p className="mt-3 text-sm font-bold text-gray-600">Loading candidate...</p>
        </div>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <Link href="/kj-ops-console/users/candidates" className="inline-flex items-center gap-2 text-sm font-bold text-red-700">
          <ArrowLeft size={16} />
          Back to candidates
        </Link>
        <h1 className="mt-4 text-2xl font-black text-red-900">Candidate not found</h1>
        <p className="mt-2 text-sm text-red-700">{error || "This candidate profile is unavailable."}</p>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <Link href="/kj-ops-console/users/candidates" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600">
          <ArrowLeft size={16} />
          Back to candidates
        </Link>
        <div className="mt-5 flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Candidate Management</p>
            <h1 className="mt-2 text-3xl font-black text-gray-900">{candidate.user?.name || "Candidate"}</h1>
            <p className="mt-2 text-sm text-gray-500">{candidate.headline || "Profile headline not added"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-black ${isBlocked ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
                {isBlocked ? "Blocked" : "Active"}
              </span>
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">
                {candidate.openToWork ? "Open to work" : "Not open"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={updateUserStatus}
            disabled={action === "active" || action === "blocked"}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-black text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {isBlocked ? <UserCheck size={16} /> : <Ban size={16} />}
            {isBlocked ? "Unblock candidate" : "Block candidate"}
          </button>
        </div>
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShieldCheck} title="Profile completion" value={`${candidate.profileCompletion || 0}%`} />
        <StatCard icon={FileText} title="ATS score" value={`${candidate.resume?.atsScore || 0}`} />
        <StatCard icon={BriefcaseBusiness} title="Applications" value={candidate.applicationsCount || applications.length} />
        <StatCard icon={Bookmark} title="Saved jobs" value={candidate.savedJobsCount || 0} />
      </div>

      {deletionInfo ? (
        <SectionCard title="Account deletion timer" description="Candidate requested account deletion. Login before the scheduled date cancels the request automatically.">
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
            <p className="font-black">{deletionInfo.label}</p>
            <p className="mt-1">Scheduled date: <span className="font-bold">{formatDate(candidate.user?.deletionScheduledAt)}</span></p>
            {candidate.user?.deletionReason ? <p className="mt-1">Reason: <span className="font-bold">{candidate.user.deletionReason}</span></p> : null}
          </div>
        </SectionCard>
      ) : null}
      <SectionCard title="Registration consent audit" description="Immutable registration decisions with the policy version and decision date recorded by the backend.">
        <div className="grid gap-3 md:grid-cols-3">
          {consentRows(consents).map(([label, consent]) => <div key={label} className={`rounded-2xl border p-4 ${consent?.accepted ? "border-emerald-100 bg-emerald-50" : "border-gray-200 bg-gray-50"}`}>
            <div className="flex items-center gap-2">{consent?.accepted ? <CheckCircle2 size={17} className="text-emerald-600" /> : <XCircle size={17} className="text-gray-400" />}<p className="text-sm font-black text-gray-900">{label}</p></div>
            <p className={`mt-2 text-xs font-bold ${consent?.accepted ? "text-emerald-700" : "text-gray-500"}`}>{consent?.accepted ? "Accepted" : "Not accepted"}</p>
            <p className="mt-1 text-xs text-gray-500">Decided: {formatDate(consent?.decidedAt)}</p>
            <p className="mt-1 text-xs text-gray-500">Policy: {consent?.policyVersion || "Legacy account"}</p>
          </div>)}
        </div>
        <div className="mt-4 rounded-xl border border-gray-100 bg-white p-4 text-xs text-gray-600"><p>Source: <span className="font-bold">{String(consents.registrationSource || "legacy").replaceAll("_", " ")}</span></p><p className="mt-1">Recorded: <span className="font-bold">{formatDate(consents.recordedAt)}</span></p><p className="mt-1 break-all">Registration IP: <span className="font-bold">{consents.ipAddress || "Not recorded"}</span></p></div>
      </SectionCard>
      <SectionCard title="Profile photo review" description="New candidate profile photos appear only after admin approval.">
        {candidate.avatarReview?.status === "pending" ? (
          <div className="flex flex-col gap-5 md:flex-row md:items-center">
            <div className="h-32 w-32 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
              {candidate.avatarReview?.pendingPreviewUrl ? (
                <Image src={candidate.avatarReview.pendingPreviewUrl} alt="Pending profile photo" width={128} height={128} className="h-full w-full object-cover" unoptimized />
              ) : (
                <div className="grid h-full w-full place-items-center text-sm font-bold text-orange-600">Preview unavailable</div>
              )}
            </div>
            <div className="flex-1">
              <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-700">Pending admin review</span>
              <p className="mt-3 text-sm text-gray-600">Uploaded: <span className="font-bold">{formatDate(candidate.avatarReview.uploadedAt)}</span></p>
              <p className="mt-1 text-sm text-gray-600">File: <span className="font-bold">{candidate.avatarReview.pendingOriginalName || "Profile photo"}</span></p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => reviewCandidateAvatar("approve")}
                  disabled={action === "avatar-approve"}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {action === "avatar-approve" ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  Approve photo
                </button>
                <button
                  type="button"
                  onClick={() => reviewCandidateAvatar("reject")}
                  disabled={action === "avatar-reject"}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-100 px-5 text-sm font-black text-red-600 hover:bg-red-50 disabled:opacity-60"
                >
                  {action === "avatar-reject" ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                  Reject photo
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">
            Current status: <span className="font-black capitalize text-gray-900">{candidate.avatarReview?.status || "none"}</span>
            {candidate.avatarReview?.rejectionReason ? <p className="mt-2 text-red-600">Reason: {candidate.avatarReview.rejectionReason}</p> : null}
          </div>
        )}
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard title="Contact details" description="Account and candidate profile information.">
          <div className="space-y-3 text-sm">
            <p className="flex items-center gap-2 text-gray-700"><Mail size={15} className="text-orange-600" /> {candidate.user?.email || "-"}</p>
            <p className="flex items-center gap-2 text-gray-700"><Phone size={15} className="text-orange-600" /> {candidate.user?.phone || "-"}</p>
            <p className="flex items-center gap-2 text-gray-700"><MapPin size={15} className="text-orange-600" /> {candidate.currentCity || "-"}</p>
            <p className="text-gray-700">Experience: <span className="font-bold">{candidate.experienceLabel}</span></p>
            <p className="text-gray-700">Joined: <span className="font-bold">{formatDate(candidate.user?.createdAt)}</span></p>
          </div>
        </SectionCard>

        <SectionCard title="Skills" description="Hospitality skills and departments.">
          <div className="flex flex-wrap gap-2">
            {[...(candidate.skills || []), ...(candidate.hospitalityDepartments || [])].length === 0 ? (
              <p className="text-sm text-gray-500">No skills added.</p>
            ) : (
              [...(candidate.skills || []), ...(candidate.hospitalityDepartments || [])].map((skill) => (
                <span key={skill} className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">{skill}</span>
              ))
            )}
          </div>
        </SectionCard>

        <SectionCard title="Resume" description="Uploaded resume and profile document.">
          {candidate.resume?.url ? (
            <a
              href={candidate.resume.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-white hover:bg-orange-600"
            >
              <Download size={16} />
              Open resume
            </a>
          ) : (
            <p className="text-sm text-gray-500">No resume uploaded.</p>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Recent applications" description="Latest applications submitted by this candidate.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {["Job", "Company", "Recruiter", "Applied", "Status"].map((heading) => (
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
                    <td className="px-4 py-4 text-sm font-bold text-gray-900">{application.jobSnapshot?.title || application.job?.title || "-"}</td>
                    <td className="px-4 py-4 text-sm text-gray-700">{application.jobSnapshot?.companyName || application.job?.company?.name || "-"}</td>
                    <td className="px-4 py-4 text-sm text-gray-700">{application.recruiter?.name || "-"}</td>
                    <td className="px-4 py-4 text-sm text-gray-700">{formatDate(application.appliedAt)}</td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">
                        {String(application.status || "applied").replaceAll("_", " ")}
                      </span>
                    </td>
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


