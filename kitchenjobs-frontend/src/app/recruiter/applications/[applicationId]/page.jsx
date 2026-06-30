"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const statusOptions = [
  ["viewed", "Viewed"],
  ["under_review", "Under Review"],
  ["shortlisted", "Shortlisted"],
  ["interview_scheduled", "Interview Scheduled"],
  ["offer", "Offer"],
  ["hired", "Hired"],
  ["rejected", "Rejected"],
];

const statusStyles = {
  applied: "bg-blue-50 text-blue-700",
  viewed: "bg-sky-50 text-sky-700",
  under_review: "bg-yellow-50 text-yellow-700",
  shortlisted: "bg-emerald-50 text-emerald-700",
  interview_scheduled: "bg-purple-50 text-purple-700",
  offer: "bg-green-50 text-green-700",
  hired: "bg-green-100 text-green-800",
  rejected: "bg-red-50 text-red-700",
  withdrawn: "bg-gray-100 text-gray-600",
};

const formatDate = (value, withTime = false) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(value));
};

const formatExperience = (months) => {
  const value = Number(months || 0);
  if (!value) return "Fresher";
  if (value < 12) return `${value} months`;
  const years = Math.floor(value / 12);
  const remainingMonths = value % 12;
  return remainingMonths ? `${years} yr ${remainingMonths} mo` : `${years} yr`;
};

const getJobIdFromApplication = (application) =>
  application?.job?.id || application?.job?._id || application?.jobId || "";

function InfoRow({ icon: Icon, label, value, href }) {
  const content = (
    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
      {value || "-"}
    </span>
  );

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-[#FFFCFA] p-3">
      <span className="rounded-xl bg-orange-50 p-2 text-orange-600">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        {href ? (
          <a href={href} className="block min-w-0 hover:text-orange-600">
            {content}
          </a>
        ) : (
          content
        )}
      </div>
    </div>
  );
}

function Card({ title, children, action }) {
  return (
    <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-bold text-slate-950">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function RecruiterApplicationDetailPage() {
  const params = useParams();
  const applicationId = params?.applicationId;
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [billingAction, setBillingAction] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    status: "under_review",
    note: "",
    interviewMode: "online",
    scheduledAt: "",
    location: "",
    meetingLink: "",
    interviewNotes: "",
  });

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (!applicationId) return;
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch(`/recruiter/applications/${applicationId}`);
        const result = await readApiJson(response, "Unable to load applicant details.");
        const loadedApplication = result.data?.application || null;
        setApplication(loadedApplication);
        setForm((current) => ({
          ...current,
          status:
            loadedApplication?.status && loadedApplication.status !== "applied"
              ? loadedApplication.status
              : "under_review",
        }));
      } catch (requestError) {
        setError(requestError.message || "Unable to load applicant details.");
        setApplication(null);
      } finally {
        setLoading(false);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [applicationId]);

  const candidate = application?.candidate || {};
  const resume = application?.resume || {};
  const jobId = getJobIdFromApplication(application);
  const selectedStatus = form.status;
  const needsInterviewFields = selectedStatus === "interview_scheduled";

  const timeline = useMemo(
    () => [...(application?.timeline || [])].sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0)),
    [application?.timeline]
  );

  const updateStatus = async (event) => {
    event.preventDefault();
    if (!applicationId || saving) return;

    setSaving(true);
    setMessage("");
    setError("");
    setBillingAction(false);
    try {
      const payload = {
        status: selectedStatus,
        note: form.note.trim(),
      };

      if (needsInterviewFields) {
        payload.interview = {
          mode: form.interviewMode,
          scheduledAt: form.scheduledAt || undefined,
          location: form.location.trim(),
          meetingLink: form.meetingLink.trim(),
          notes: form.interviewNotes.trim(),
        };
      }

      const response = await apiFetch(`/recruiter/applications/${applicationId}/status`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      const result = await readApiJson(response, "Unable to update applicant status.");
      setApplication(result.data?.application || application);
      setMessage(result.message || "Applicant status updated.");
      setForm((current) => ({ ...current, note: "" }));
    } catch (requestError) {
      setError(requestError.message || "Unable to update applicant status.");
      setBillingAction(
        requestError.status === 402 ||
          /credit|plan|upgrade|subscription/i.test(requestError.message || "")
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-[28px] border border-orange-100 bg-white p-8 text-center text-sm font-semibold text-slate-500 shadow-sm">
        Loading applicant details...
      </div>
    );
  }

  if (!application) {
    return (
      <div className="rounded-[28px] border border-red-100 bg-red-50 p-8 text-center">
        <p className="font-semibold text-red-700">{error || "Applicant not found."}</p>
        <Link href="/recruiter/dashboard" className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-bold text-red-700">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Link
              href={jobId ? `/recruiter/dashboard/${jobId}` : "/recruiter/dashboard"}
              className="inline-flex items-center gap-2 text-sm font-semibold text-orange-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to hiring desk
            </Link>
            <Link
              href="/recruiter/interviews"
              className="ml-0 mt-3 inline-flex rounded-xl border border-orange-200 px-3 py-1.5 text-xs font-bold text-[#F97316] hover:bg-orange-50 sm:ml-3 sm:mt-0"
            >
              View all interviews
            </Link>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-black text-slate-950 sm:text-3xl">
                {candidate.name || "Candidate"}
              </h1>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  statusStyles[application.status] || "bg-gray-100 text-gray-600"
                }`}
              >
                {application.statusLabel || application.status}
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              {candidate.headline || `Applied for ${application.job?.title || "this role"}.`}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {resume.url ? (
              <a
                href={resume.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white hover:bg-orange-600"
              >
                <FileText className="h-4 w-4" />
                View Resume
              </a>
            ) : null}
            {candidate.email ? (
              <a
                href={`mailto:${candidate.email}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 text-sm font-bold text-[#F97316] hover:bg-orange-50"
              >
                <Mail className="h-4 w-4" />
                Email
              </a>
            ) : null}
          </div>
        </div>
      </div>

      {message ? (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          {billingAction ? (
            <Link
              href="/recruiter/billing"
              className="inline-flex justify-center rounded-xl bg-white px-4 py-2 text-sm font-black text-red-700 shadow-sm hover:bg-red-100"
            >
              View Plans
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <main className="space-y-6">
          <Card title="Candidate Overview">
            <div className="grid gap-3 md:grid-cols-2">
              <InfoRow icon={Mail} label="Email" value={candidate.email} href={candidate.email ? `mailto:${candidate.email}` : ""} />
              <InfoRow icon={Phone} label="Phone" value={candidate.phone} href={candidate.phone ? `tel:${candidate.phone}` : ""} />
              <InfoRow icon={MapPin} label="Current city" value={candidate.currentCity || "City not added"} />
              <InfoRow icon={UserRound} label="Experience" value={formatExperience(candidate.totalExperienceMonths)} />
              <InfoRow icon={BriefcaseBusiness} label="Applied for" value={application.job?.title || "-"} />
              <InfoRow icon={CalendarDays} label="Applied on" value={formatDate(application.appliedAt, true)} />
            </div>

            {candidate.skills?.length ? (
              <div className="mt-5">
                <p className="mb-2 text-sm font-bold text-slate-800">Skills</p>
                <div className="flex flex-wrap gap-2">
                  {candidate.skills.map((skill) => (
                    <span key={skill} className="rounded-full border border-orange-100 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {application.coverNote ? (
              <div className="mt-5 rounded-2xl bg-[#FFFCFA] p-4">
                <p className="text-sm font-bold text-slate-800">Cover note</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{application.coverNote}</p>
              </div>
            ) : null}
          </Card>

          <Card title="Status Timeline">
            {timeline.length ? (
              <div className="space-y-4">
                {timeline.map((item, index) => (
                  <div key={`${item.status}-${item.at}-${index}`} className="flex gap-3">
                    <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                      <Clock3 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1 rounded-2xl border border-orange-50 bg-white p-4">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <p className="font-bold text-slate-900">{item.label || item.status}</p>
                        <p className="text-xs text-slate-400">{formatDate(item.at, true)}</p>
                      </div>
                      {item.note ? <p className="mt-2 text-sm leading-6 text-slate-600">{item.note}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No recruiter activity yet.</p>
            )}
          </Card>
        </main>

        <aside className="space-y-6">
          <Card title="Move Candidate">
            <form onSubmit={updateStatus} className="space-y-4">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-800">Next status</span>
                <select
                  value={selectedStatus}
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                  className="w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                >
                  {statusOptions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-800">Note to candidate</span>
                <textarea
                  value={form.note}
                  onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                  maxLength={500}
                  placeholder="Add a short update or instruction."
                  className="min-h-24 w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                />
              </label>

              {needsInterviewFields ? (
                <div className="space-y-4 rounded-2xl border border-orange-100 bg-orange-50/40 p-4">
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-800">Interview mode</span>
                    <select
                      value={form.interviewMode}
                      onChange={(event) => setForm((current) => ({ ...current, interviewMode: event.target.value }))}
                      className="w-full rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm outline-none"
                    >
                      <option value="online">Online</option>
                      <option value="in_person">In person</option>
                      <option value="phone">Phone</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-800">Scheduled at</span>
                    <input
                      type="datetime-local"
                      value={form.scheduledAt}
                      onChange={(event) => setForm((current) => ({ ...current, scheduledAt: event.target.value }))}
                      className="w-full rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-800">Location / meeting link</span>
                    <input
                      value={form.interviewMode === "online" ? form.meetingLink : form.location}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          [form.interviewMode === "online" ? "meetingLink" : "location"]: event.target.value,
                        }))
                      }
                      placeholder={form.interviewMode === "online" ? "https://meet..." : "Hotel / office address"}
                      className="w-full rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-800">Interview notes</span>
                    <textarea
                      value={form.interviewNotes}
                      onChange={(event) => setForm((current) => ({ ...current, interviewNotes: event.target.value }))}
                      maxLength={1000}
                      className="min-h-20 w-full rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm outline-none"
                    />
                  </label>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 text-sm font-black text-white shadow-lg shadow-orange-200 disabled:opacity-70"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {saving ? "Updating..." : "Update Status"}
              </button>
            </form>
          </Card>

          <Card title="Resume">
            {resume.url ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">
                  {resume.originalName || "Candidate resume"}
                </p>
                <a
                  href={resume.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 text-sm font-bold text-[#F97316] hover:bg-orange-50"
                >
                  <FileText className="h-4 w-4" />
                  Open Resume
                </a>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Candidate has not attached a resume.</p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
