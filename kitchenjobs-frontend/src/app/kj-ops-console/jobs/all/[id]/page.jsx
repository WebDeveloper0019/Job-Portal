"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  Loader2,
  PauseCircle,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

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

  const loadJob = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/jobs/${jobId}`);
      const result = await readApiJson(response, "Unable to load job.");
      setData(result.data || null);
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
            <button onClick={() => updateJob({ status: "active" })} disabled={job.status === "active" || action === "status"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-60">
              <CheckCircle2 size={16} /> Activate
            </button>
            <button onClick={() => updateJob({ status: job.status === "paused" ? "active" : "paused" })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-black text-gray-700 hover:bg-gray-50">
              <PauseCircle size={16} /> {job.status === "paused" ? "Resume" : "Pause"}
            </button>
            <button onClick={() => updateJob({ status: "closed" })} disabled={job.status === "closed"} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-100 px-5 text-sm font-black text-red-600 hover:bg-red-50 disabled:opacity-60">
              <XCircle size={16} /> Close
            </button>
            <button onClick={() => updateJob({ isFeatured: !job.isFeatured })} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 px-5 text-sm font-black text-orange-600 hover:bg-orange-50">
              <Star size={16} /> {job.isFeatured ? "Remove Featured" : "Make Featured"}
            </button>
          </div>
        </div>
      </div>

      {message ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} title="Applications" value={formatNumber(job.applicationsCount)} />
        <StatCard icon={Eye} title="Views" value={formatNumber(job.views)} />
        <StatCard icon={BriefcaseBusiness} title="Openings" value={formatNumber(job.openings)} />
        <StatCard icon={Star} title="Featured" value={job.isFeatured ? "Yes" : "No"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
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
