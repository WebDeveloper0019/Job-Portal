"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Handshake,
  Loader2,
  Mail,
  MessageSquare,
  Save,
  Sparkles,
  Star,
  UserCheck,
  UserX,
  X,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import RecruiterHiringWorkspace from "@/components/recruiters/RecruiterHiringWorkspace";

const statusOptions = [
  ["viewed", "Viewed"],
  ["shortlisted", "Shortlisted"],
  ["interview_scheduled", "Interview Scheduled"],
  ["hired", "Hired"],
  ["rejected", "Rejected"],
];

const statusStyles = {
  applied: "bg-blue-50 text-blue-700",
  viewed: "bg-sky-50 text-sky-700",
  under_review: "bg-yellow-50 text-yellow-700",
  shortlisted: "bg-emerald-50 text-emerald-700",
  interview_scheduled: "bg-purple-50 text-purple-700",
  hired: "bg-green-100 text-green-800",
  rejected: "bg-red-50 text-red-700",
  withdrawn: "bg-gray-100 text-gray-600",
};

const rejectionReasons = [
  ["skills_mismatch", "Skills did not match closely enough"],
  ["experience_mismatch", "Experience did not match closely enough"],
  ["availability_mismatch", "Availability did not match"],
  ["location_mismatch", "Location requirements did not match"],
  ["compensation_mismatch", "Compensation expectations did not align"],
  ["position_filled", "Position was filled"],
  ["hiring_cancelled", "Hiring was cancelled"],
  ["requirement_changed", "Requirement changed"],
  ["other", "Other candidate-safe reason"],
];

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

const toDateTimeLocalValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const formatMonthYear = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatDateRange = (startDate, endDate, isCurrent) => {
  const start = formatMonthYear(startDate);
  const end = isCurrent ? "Present" : formatMonthYear(endDate);
  if (!start && !end) return "";
  return [start || "Start date not added", end || "End date not added"].join(" – ");
};

const humanize = (value) =>
  String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatEducationYears = (education) => {
  const start = education.startYear;
  const end = education.currentlyStudying ? "Present" : education.endYear;
  if (!start && !end) return "";
  return [start || "-", end || "-"].join(" – ");
};

const formatSalary = (value, period) => {
  const amount = Number(value || 0);
  if (!amount) return "";
  return `${new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount)} ${period === "yearly" ? "per year" : "per month"}`;
};

const formatAnswer = (answer) => {
  if (Array.isArray(answer)) return answer.join(", ");
  if (answer === true) return "Yes";
  if (answer === false) return "No";
  return String(answer ?? "-");
};

const displayApplicationStatus = (application) =>
  application?.status === "under_review"
    ? "Viewed"
    : application?.statusLabel || humanize(application?.status);

function ResumeSection({ title, children }) {
  return (
    <section className="grid gap-3 border-t border-slate-100 px-5 py-5 first:border-t-0 sm:px-6 md:grid-cols-[150px_minmax(0,1fr)] md:gap-6">
      <h2 className="text-xs font-black uppercase tracking-[0.14em] text-orange-600">
        {title}
      </h2>
      <div className="min-w-0 text-sm leading-6 text-slate-700">{children}</div>
    </section>
  );
}

function ResumeTags({ items = [] }) {
  if (!items.length) return <p className="text-slate-500">Not added</p>;

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function Card({ title, children, action }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-black text-slate-950">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function InsightList({ title, items = [] }) {
  return (
    <div className="rounded-2xl border border-orange-100 bg-white p-4">
      <h3 className="text-sm font-black text-slate-950">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
        {(items.length ? items : ["No data available yet."]).map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F97316]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function RecruiterApplicationDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const applicationId = params?.applicationId;
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [billingAction, setBillingAction] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiInsight, setAiInsight] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [actionModal, setActionModal] = useState("");
  const [interviewAction, setInterviewAction] = useState("");
  const [placementBusy, setPlacementBusy] = useState(false);
  const [placementForm, setPlacementForm] = useState({ joiningDate: "", candidateMessage: "", privateNote: "", response: "joined" });
  const [form, setForm] = useState({
    status: "viewed",
    note: "",
    reasonCode: "",
    candidateMessage: "",
    internalNote: "",
    interviewMode: "online",
    scheduledAt: "",
    location: "",
    meetingLink: "",
    interviewNotes: "",
    interviewContactName: "",
    interviewContactInstructions: "",
    rescheduleMode: "online",
    rescheduleAt: "",
    rescheduleLocation: "",
    rescheduleMeetingLink: "",
    rescheduleNotes: "",
    cancelReason: "",
    feedbackRating: "0",
    feedbackRecommendation: "",
    feedbackNotes: "",
    feedbackStrengths: "",
    feedbackConcerns: "",
    feedbackMarkCompleted: true,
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
        setPlacementForm((current) => ({
          ...current,
          joiningDate: toDateInputValue(loadedApplication?.placementOutcome?.offer?.joiningDate),
          candidateMessage: loadedApplication?.placementOutcome?.offer?.candidateMessage || "",
          privateNote: loadedApplication?.placementOutcome?.offer?.privateRecruiterNote || "",
        }));
        setForm((current) => ({
          ...current,
          status: loadedApplication?.allowedNextStatuses?.[0] || "",
          rescheduleMode: loadedApplication?.interview?.mode || "online",
          rescheduleAt: toDateTimeLocalValue(loadedApplication?.interview?.scheduledAt),
          rescheduleLocation: loadedApplication?.interview?.location || "",
          rescheduleMeetingLink: loadedApplication?.interview?.meetingLink || "",
          rescheduleNotes: loadedApplication?.interview?.notes || "",
          feedbackRating: String(loadedApplication?.interview?.feedback?.rating || 0),
          feedbackRecommendation:
            loadedApplication?.interview?.feedback?.recommendation || "",
          feedbackNotes: loadedApplication?.interview?.feedback?.notes || "",
          feedbackStrengths: loadedApplication?.interview?.feedback?.strengths || "",
          feedbackConcerns: loadedApplication?.interview?.feedback?.concerns || "",
          feedbackMarkCompleted:
            loadedApplication?.interview?.status === "completed" ||
            current.feedbackMarkCompleted,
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

  useEffect(() => {
    if (!application) return;
    const timer = window.setTimeout(() => {
      const requestedAction = searchParams.get("action");
      if (["chat", "assignment"].includes(requestedAction)) {
        setActionModal(requestedAction);
      }
      if (requestedAction === "interview_scheduled") {
        setForm((current) => ({
          ...current,
          status: "interview_scheduled",
          note: "",
          scheduledAt: "",
          meetingLink: "",
          location: "",
          interviewNotes: "",
        }));
        setMessage("");
        setError("");
        setBillingAction(false);
        setActionModal("interview_scheduled");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [application, searchParams]);

  const candidate = application?.candidate || {};
  const resume = application?.resume || {};
  const jobId = getJobIdFromApplication(application);
  const selectedStatus = form.status;
  const needsInterviewFields = selectedStatus === "interview_scheduled";
  const interview = application?.interview || {};
  const hasScheduledInterview = Boolean(interview.scheduledAt);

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

      if (selectedStatus === "rejected") {
        if (!form.reasonCode) throw new Error("Choose a candidate-safe rejection reason.");
        payload.reasonCode = form.reasonCode;
        payload.candidateMessage = form.candidateMessage.trim();
        payload.internalNote = form.internalNote.trim();
      }

      if (needsInterviewFields) {
        if (!form.scheduledAt) {
          throw new Error("Choose interview date and time.");
        }
        if (form.interviewMode === "online" && !form.meetingLink.trim()) {
          throw new Error("Add a Google Meet, Zoom, Teams, or other meeting link.");
        }
        if (form.interviewMode === "in_person" && !form.location.trim()) {
          throw new Error("Add the interview location.");
        }
        payload.interview = {
          mode: form.interviewMode,
          scheduledAt: form.scheduledAt || undefined,
          location: form.location.trim(),
          meetingLink: form.meetingLink.trim(),
          notes: form.interviewNotes.trim(),
          contactName: form.interviewContactName.trim(),
          contactInstructions: form.interviewContactInstructions.trim(),
        };
      }

      const response = await apiFetch(`/recruiter/applications/${applicationId}/status`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      const result = await readApiJson(response, "Unable to update applicant status.");
      setApplication(result.data?.application || application);
      setMessage(result.message || "Applicant status updated.");
      setForm((current) => ({ ...current, note: "", reasonCode: "", candidateMessage: "", internalNote: "" }));
      setActionModal("");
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

  const manageInterview = async (action) => {
    if (!applicationId || interviewAction) return;

    setInterviewAction(action);
    setMessage("");
    setError("");
    setBillingAction(false);

    try {
      const payload = { action };

      if (action === "reschedule") {
        payload.interview = {
          mode: form.rescheduleMode,
          scheduledAt: form.rescheduleAt || undefined,
          location: form.rescheduleLocation.trim(),
          meetingLink: form.rescheduleMeetingLink.trim(),
          notes: form.rescheduleNotes.trim(),
        };
        payload.note = form.rescheduleNotes.trim();
      }

      if (action === "cancel") {
        payload.reason = form.cancelReason.trim();
      }

      if (action === "feedback") {
        payload.feedback = {
          rating: Number(form.feedbackRating || 0),
          recommendation: form.feedbackRecommendation,
          notes: form.feedbackNotes.trim(),
          strengths: form.feedbackStrengths.trim(),
          concerns: form.feedbackConcerns.trim(),
          markCompleted: Boolean(form.feedbackMarkCompleted),
        };
      }

      const response = await apiFetch(
        `/recruiter/applications/${applicationId}/interview`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );
      const result = await readApiJson(response, "Unable to update interview.");
      const updatedApplication = result.data?.application || application;
      setApplication(updatedApplication);
      setMessage(result.message || "Interview updated successfully.");
      setActionModal("");
      setForm((current) => ({
        ...current,
        cancelReason: "",
        rescheduleMode: updatedApplication?.interview?.mode || current.rescheduleMode,
        rescheduleAt: toDateTimeLocalValue(updatedApplication?.interview?.scheduledAt),
        rescheduleLocation: updatedApplication?.interview?.location || "",
        rescheduleMeetingLink: updatedApplication?.interview?.meetingLink || "",
        rescheduleNotes: updatedApplication?.interview?.notes || "",
        feedbackRating: String(updatedApplication?.interview?.feedback?.rating || 0),
        feedbackRecommendation:
          updatedApplication?.interview?.feedback?.recommendation || "",
        feedbackNotes: updatedApplication?.interview?.feedback?.notes || "",
        feedbackStrengths: updatedApplication?.interview?.feedback?.strengths || "",
        feedbackConcerns: updatedApplication?.interview?.feedback?.concerns || "",
      }));
    } catch (requestError) {
      setError(requestError.message || "Unable to update interview.");
      setBillingAction(
        requestError.status === 402 ||
          /credit|plan|upgrade|subscription/i.test(requestError.message || "")
      );
    } finally {
      setInterviewAction("");
    }
  };

  const updatePlacement = async (action) => {
    if (!applicationId || placementBusy) return;
    setPlacementBusy(true);
    setError("");
    setMessage("");
    try {
      const payload = {
        action,
        joiningDate: placementForm.joiningDate || undefined,
        candidateMessage: placementForm.candidateMessage.trim(),
        privateNote: placementForm.privateNote.trim(),
      };
      if (action === "confirm_joining") payload.response = placementForm.response;
      const response = await apiFetch(`/recruiter/applications/${applicationId}/placement-outcome`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      const result = await readApiJson(response, "Unable to update the placement outcome.");
      const updated = result.data?.application || application;
      setApplication(updated);
      setPlacementForm((current) => ({ ...current, joiningDate: toDateInputValue(updated?.placementOutcome?.offer?.joiningDate), privateNote: "" }));
      setMessage(result.message || "Placement outcome updated.");
    } catch (requestError) {
      setError(requestError.message || "Unable to update the placement outcome.");
    } finally {
      setPlacementBusy(false);
    }
  };

  const generateAiInsight = async () => {
    if (!applicationId || aiLoading) return;
    setAiLoading(true);
    setError("");
    setMessage("");
    setBillingAction(false);

    try {
      const response = await apiFetch(
        `/recruiter/applications/${applicationId}/ai-insights`,
        {
          method: "POST",
          headers: { "Idempotency-Key": crypto.randomUUID() },
        }
      );
      const result = await readApiJson(response, "Unable to generate the rules-based match insight.");
      setAiInsight(result.data?.insight || null);
      setMessage(result.message || "Rules-based match insight generated.");
    } catch (requestError) {
      setError(requestError.message || "Unable to generate the rules-based match insight.");
      setBillingAction(
        requestError.status === 402 ||
          /credit|plan|upgrade|subscription/i.test(requestError.message || "")
      );
    } finally {
      setAiLoading(false);
    }
  };

  const openStatusModal = (status) => {
    setForm((current) => ({
      ...current,
      status,
      note: "",
      reasonCode: "",
      candidateMessage: "",
      internalNote: "",
      scheduledAt: "",
      meetingLink: "",
      location: "",
      interviewNotes: "",
    }));
    setMessage("");
    setError("");
    setBillingAction(false);
    setActionModal(status);
  };

  const downloadResume = async () => {
    if (!applicationId || resumeLoading) return;
    setResumeLoading(true);
    setError("");
    try {
      const response = await apiFetch(
        `/recruiter/applications/${applicationId}/resume-url`
      );
      const result = await readApiJson(response, "Unable to download candidate resume.");
      const resumeUrl = result.data?.resumeUrl;
      if (!resumeUrl) throw new Error("Resume link is unavailable.");
      const downloadLink = document.createElement("a");
      downloadLink.href = resumeUrl;
      downloadLink.rel = "noopener noreferrer";
      downloadLink.download = result.data?.resume?.originalName || "candidate-resume";
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
    } catch (requestError) {
      setError(requestError.message || "Unable to download candidate resume.");
    } finally {
      setResumeLoading(false);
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
                {displayApplicationStatus(application)}
              </span>
              {resume.aiAssisted ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-black text-violet-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Created with KitchenJobs AI
                </span>
              ) : null}
            </div>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              {candidate.headline || `Applied for ${application.job?.title || "this role"}.`}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {resume.hasResume ? (
              <button
                type="button"
                onClick={downloadResume}
                disabled={resumeLoading}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white hover:bg-orange-600"
              >
                {resumeLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {resumeLoading ? "Preparing..." : "Download Resume"}
              </button>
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

      <section className="rounded-2xl border border-orange-200 bg-white p-5 shadow-sm" aria-labelledby="placement-outcome-heading">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600"><Handshake size={21} /></span>
          <div><p className="text-xs font-black uppercase tracking-[0.16em] text-orange-600">Verified placement</p><h2 id="placement-outcome-heading" className="mt-1 text-xl font-black text-slate-950">Offer and joining outcome</h2><p className="mt-1 text-sm text-slate-500">Candidate and recruiter confirmations remain separate until both sides agree.</p></div>
        </div>
        {!application.placementOutcome?.offer?.sentAt ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold text-slate-800">Expected joining date<input type="date" min={new Date().toISOString().slice(0, 10)} value={placementForm.joiningDate} onChange={(event) => setPlacementForm((current) => ({ ...current, joiningDate: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-orange-400" /></label>
            <label className="text-sm font-bold text-slate-800">Candidate-visible message<input value={placementForm.candidateMessage} maxLength={500} onChange={(event) => setPlacementForm((current) => ({ ...current, candidateMessage: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-orange-400" /></label>
            <label className="text-sm font-bold text-slate-800 sm:col-span-2">Private recruiter note<textarea value={placementForm.privateNote} maxLength={1000} onChange={(event) => setPlacementForm((current) => ({ ...current, privateNote: event.target.value }))} className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-orange-400" /><span className="mt-1 block text-xs font-normal text-slate-500">Never shown to the candidate.</span></label>
            <button type="button" disabled={placementBusy || !placementForm.joiningDate || !["interview_scheduled", "hired"].includes(application.status)} onClick={() => updatePlacement("send_offer")} className="h-11 rounded-xl bg-orange-600 px-5 text-sm font-black text-white disabled:opacity-50 sm:col-span-2">{placementBusy ? "Recording offer..." : "Record offer and notify candidate"}</button>
          </div>
        ) : (
          <div className="mt-5">
            <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase text-slate-400">Current outcome</p><p className="mt-1 font-black text-slate-900">{humanize(application.placementOutcome.status)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase text-slate-400">Joining date</p><p className="mt-1 font-black text-slate-900">{formatDate(application.placementOutcome.offer?.joiningDate)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase text-slate-400">Candidate response</p><p className="mt-1 font-black text-slate-900">{humanize(application.placementOutcome.candidateResponse?.status || "pending")}</p></div></div>
            {application.placementOutcome.candidateResponse?.status === "accepted" && !["verified", "did_not_join", "disputed", "offer_withdrawn"].includes(application.placementOutcome.status) ? <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm font-bold text-slate-800">Recruiter joining confirmation<select value={placementForm.response} onChange={(event) => setPlacementForm((current) => ({ ...current, response: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3"><option value="joined">Candidate joined</option><option value="postponed">Joining postponed</option><option value="not_joined">Candidate did not join</option></select></label>{placementForm.response === "postponed" ? <label className="text-sm font-bold text-slate-800">Revised joining date<input type="date" min={new Date().toISOString().slice(0, 10)} value={placementForm.joiningDate} onChange={(event) => setPlacementForm((current) => ({ ...current, joiningDate: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label> : null}<label className="text-sm font-bold text-slate-800 sm:col-span-2">Private note<textarea value={placementForm.privateNote} maxLength={1000} onChange={(event) => setPlacementForm((current) => ({ ...current, privateNote: event.target.value }))} className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 p-3" /></label><button type="button" disabled={placementBusy} onClick={() => updatePlacement("confirm_joining")} className="h-11 rounded-xl bg-emerald-600 text-sm font-black text-white disabled:opacity-50 sm:col-span-2">Confirm joining outcome</button></div> : null}
            {["offer_sent", "offer_accepted", "joining_scheduled"].includes(application.placementOutcome.status) ? <button type="button" disabled={placementBusy} onClick={() => { if (window.confirm("Withdraw this offer? The action will remain in the placement history.")) updatePlacement("withdraw_offer"); }} className="mt-4 h-10 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-700 disabled:opacity-50">Withdraw offer</button> : null}
          </div>
        )}
      </section>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-orange-600">
              Automated Match Scoring
            </p>
            {aiInsight ? (
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-xl font-black text-orange-700">
                  {aiInsight.matchScore}%
                </div>
                <p className="max-w-4xl text-sm leading-6 text-slate-600">{aiInsight.resumeSummary}</p>
              </div>
            ) : actionModal === "rejected" ? (
              <div className="mt-4 space-y-3">
                <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-800">Candidate-safe reason</span><select required value={form.reasonCode} onChange={(event) => setForm((current) => ({ ...current, reasonCode: event.target.value }))} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400"><option value="">Choose a reason</option>{rejectionReasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-800">Optional message visible to candidate</span><textarea value={form.candidateMessage} onChange={(event) => setForm((current) => ({ ...current, candidateMessage: event.target.value }))} maxLength={500} placeholder="Use respectful language and avoid private assessment details." className="min-h-24 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400" /></label>
                <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-800">Private recruiter note</span><textarea value={form.internalNote} onChange={(event) => setForm((current) => ({ ...current, internalNote: event.target.value }))} maxLength={1000} className="min-h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400" /><span className="mt-1 block text-xs text-slate-500">Never shown to the candidate.</span></label>
              </div>
            ) : (
              <p className="mt-1 text-sm text-slate-500">
                Generate a compact role-fit score with strengths, gaps, and ranking reasons.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={generateAiInsight}
            disabled={aiLoading}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60"
          >
            {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {aiLoading ? "Generating..." : aiInsight ? "Refresh score" : "Generate score"}
          </button>
        </div>
        {aiInsight ? (
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            <InsightList title="Strengths" items={aiInsight.strengths} />
            <InsightList title="Skill gaps" items={aiInsight.skillGaps} />
            <InsightList title="Ranking reasons" items={aiInsight.rankingReasons} />
          </div>
        ) : null}
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <main className="space-y-5">
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <header className="px-5 py-6 sm:px-6">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">
                Candidate résumé
              </p>
              <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                    {candidate.name || "Candidate"}
                  </h1>
                  <p className="mt-2 text-base font-semibold text-slate-600">
                    {candidate.headline || formatExperience(candidate.totalExperienceMonths)}
                  </p>
                </div>
                <div className="space-y-1.5 text-sm text-slate-600 md:text-right">
                  {candidate.email ? (
                    <a href={`mailto:${candidate.email}`} className="block font-semibold hover:text-orange-600">
                      {candidate.email}
                    </a>
                  ) : null}
                  {candidate.phone ? (
                    <a href={`tel:${candidate.phone}`} className="block font-semibold hover:text-orange-600">
                      {candidate.phone}
                    </a>
                  ) : null}
                  <p>{[candidate.currentCity, candidate.country].filter(Boolean).join(", ") || "Location not added"}</p>
                </div>
              </div>
            </header>

            <ResumeSection title="Application">
              <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Applied for</p>
                  <p className="mt-1 font-bold text-slate-900">{application.job?.title || "-"}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Applied on</p>
                  <p className="mt-1 font-bold text-slate-900">{formatDate(application.appliedAt, true)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Total experience</p>
                  <p className="mt-1 font-bold text-slate-900">{formatExperience(candidate.totalExperienceMonths)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Application status</p>
                  <p className="mt-1 font-bold text-slate-900">{displayApplicationStatus(application)}</p>
                </div>
              </div>
            </ResumeSection>

            {true ? (
              <>
            {(candidate.bio || application.coverNote) ? (
              <ResumeSection title="Profile">
                {candidate.bio ? <p className="whitespace-pre-line">{candidate.bio}</p> : null}
                {application.coverNote ? (
                  <div className={candidate.bio ? "mt-5" : ""}>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Cover note</p>
                    <p className="mt-1 whitespace-pre-line">{application.coverNote}</p>
                  </div>
                ) : null}
              </ResumeSection>
            ) : null}

            {candidate.skills?.length ? (
              <ResumeSection title="Skills">
                <ResumeTags items={candidate.skills} />
              </ResumeSection>
            ) : null}

            {(candidate.hospitalityDepartments?.length || candidate.cuisineSpecializations?.length) ? (
              <ResumeSection title="Hospitality Expertise">
                {candidate.hospitalityDepartments?.length ? (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Departments</p>
                    <ResumeTags items={candidate.hospitalityDepartments} />
                  </div>
                ) : null}
                {candidate.cuisineSpecializations?.length ? (
                  <div className={candidate.hospitalityDepartments?.length ? "mt-5" : ""}>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Cuisine specialisations</p>
                    <ResumeTags items={candidate.cuisineSpecializations} />
                  </div>
                ) : null}
              </ResumeSection>
            ) : null}

            {(candidate.languages?.length || candidate.languageProficiencies?.length || candidate.englishLevel) ? (
              <ResumeSection title="Languages">
                <ResumeTags
                  items={[
                    ...(candidate.languages || []),
                    ...(candidate.languageProficiencies || []).map(
                      (language) => `${language.name} - ${humanize(language.level)}`
                    ),
                    ...(candidate.englishLevel ? [`English - ${humanize(candidate.englishLevel)}`] : []),
                  ]}
                />
              </ResumeSection>
            ) : null}

            {(candidate.certificates?.length || candidate.certifications?.length) ? (
              <ResumeSection title="Training & Certifications">
                <ul className="space-y-2">
                  {(candidate.certificates || []).map((certificate) => (
                    <li key={certificate} className="flex gap-3">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      <span>{certificate}</span>
                    </li>
                  ))}
                  {(candidate.certifications || []).map((certificate, index) => (
                    <li key={certificate._id || `${certificate.name}-${index}`} className="flex gap-3">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      <span>
                        <strong className="text-slate-900">{certificate.name}</strong>
                        {certificate.issuer ? ` - ${certificate.issuer}` : ""}
                        {certificate.credentialUrl ? (
                          <a href={certificate.credentialUrl} target="_blank" rel="noopener noreferrer" className="ml-2 font-bold text-orange-600 underline underline-offset-4">
                            Verify
                          </a>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </ResumeSection>
            ) : null}
              </>
            ) : null}

            {true ? (
              <>
            {(candidate.experience || []).some((item) => item?.title || item?.company) ? (
            <ResumeSection title="Work Experience">
              <div className="space-y-6">
                  {candidate.experience.filter((item) => item?.title || item?.company).map((experience, index) => (
                    <div key={experience._id || `${experience.title}-${index}`}>
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                        <div>
                          <h3 className="font-black text-slate-950">{experience.title || "Role not added"}</h3>
                          <p className="font-semibold text-slate-600">
                            {[experience.company, experience.city].filter(Boolean).join(" · ") || "Company not added"}
                          </p>
                        </div>
                        {formatDateRange(experience.startDate, experience.endDate, experience.currentlyWorking) ? (
                          <p className="shrink-0 text-xs font-bold text-slate-400">
                            {formatDateRange(experience.startDate, experience.endDate, experience.currentlyWorking)}
                          </p>
                        ) : null}
                      </div>
                      {experience.description ? (
                        <p className="mt-2 whitespace-pre-line text-slate-600">{experience.description}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
            </ResumeSection>
            ) : null}

            {candidate.education?.length ? (
              <ResumeSection title="Education">
                <div className="space-y-6">
                  {candidate.education.map((education, index) => (
                    <div key={education._id || `${education.course}-${index}`}>
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                        <div>
                          <h3 className="font-black text-slate-950">
                            {education.course || humanize(education.level) || "Education"}
                          </h3>
                          <p className="font-semibold text-slate-600">
                            {[education.institute, education.city].filter(Boolean).join(" · ") || "Institute not added"}
                          </p>
                        </div>
                        {formatEducationYears(education) ? (
                          <p className="shrink-0 text-xs font-bold text-slate-400">{formatEducationYears(education)}</p>
                        ) : null}
                      </div>
                      {education.score ? <p className="mt-1 text-slate-600">Score: {education.score}</p> : null}
                    </div>
                  ))}
                </div>
              </ResumeSection>
            ) : null}

            {candidate.projects?.length ? (
              <ResumeSection title="Projects">
                <div className="space-y-6">
                  {candidate.projects.map((project, index) => (
                    <article key={project._id || `${project.title}-${index}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-black text-slate-950">{project.title}</h3>
                          {project.role ? <p className="font-semibold text-slate-600">{project.role}</p> : null}
                        </div>
                        {project.url ? (
                          <a href={project.url} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-600 underline underline-offset-4">
                            View project
                          </a>
                        ) : null}
                      </div>
                      {project.description ? <p className="mt-2 whitespace-pre-line">{project.description}</p> : null}
                      {project.skills?.length ? <div className="mt-3"><ResumeTags items={project.skills} /></div> : null}
                    </article>
                  ))}
                </div>
              </ResumeSection>
            ) : null}

            {candidate.workSamples?.length ? (
              <ResumeSection title="Portfolio & Work Samples">
                <div className="grid gap-3 sm:grid-cols-2">
                  {candidate.workSamples.map((sample, index) => (
                    <a
                      key={sample._id || `${sample.title}-${index}`}
                      href={sample.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-2xl border border-orange-100 p-4 transition hover:bg-orange-50"
                    >
                      <p className="font-black text-slate-950">{sample.title}</p>
                      <p className="mt-1 text-xs font-bold uppercase text-orange-600">{humanize(sample.type)}</p>
                      {sample.description ? <p className="mt-2 text-slate-600">{sample.description}</p> : null}
                    </a>
                  ))}
                </div>
              </ResumeSection>
            ) : null}

            {false && (candidate.hospitalityDepartments?.length || candidate.cuisineSpecializations?.length) ? (
              <ResumeSection title="Hospitality Expertise">
                {candidate.hospitalityDepartments?.length ? (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Departments</p>
                    <ResumeTags items={candidate.hospitalityDepartments} />
                  </div>
                ) : null}
                {candidate.cuisineSpecializations?.length ? (
                  <div className={candidate.hospitalityDepartments?.length ? "mt-5" : ""}>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Cuisine specialisations</p>
                    <ResumeTags items={candidate.cuisineSpecializations} />
                  </div>
                ) : null}
              </ResumeSection>
            ) : null}

            {false && (candidate.languages?.length || candidate.languageProficiencies?.length || candidate.englishLevel) ? (
              <ResumeSection title="Languages">
                <ResumeTags
                  items={[
                    ...(candidate.languages || []),
                    ...(candidate.languageProficiencies || []).map(
                      (language) => `${language.name} — ${humanize(language.level)}`
                    ),
                    ...(candidate.englishLevel ? [`English — ${humanize(candidate.englishLevel)}`] : []),
                  ]}
                />
              </ResumeSection>
            ) : null}

            {false && (candidate.certificates?.length || candidate.certifications?.length) ? (
              <ResumeSection title="Training & Certifications">
                <ul className="space-y-2">
                  {(candidate.certificates || []).map((certificate) => (
                    <li key={certificate} className="flex gap-3">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      <span>{certificate}</span>
                    </li>
                  ))}
                  {(candidate.certifications || []).map((certificate, index) => (
                    <li key={certificate._id || `${certificate.name}-${index}`} className="flex gap-3">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      <span>
                        <strong className="text-slate-900">{certificate.name}</strong>
                        {certificate.issuer ? ` — ${certificate.issuer}` : ""}
                        {certificate.credentialUrl ? (
                          <a href={certificate.credentialUrl} target="_blank" rel="noopener noreferrer" className="ml-2 font-bold text-orange-600 underline underline-offset-4">
                            Verify
                          </a>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </ResumeSection>
            ) : null}

            {candidate.achievements?.length ? (
              <ResumeSection title="Achievements">
                <ul className="space-y-4">
                  {candidate.achievements.map((achievement, index) => (
                    <li key={achievement._id || `${achievement.title}-${index}`}>
                      <p className="font-black text-slate-950">{achievement.title}</p>
                      {achievement.awardedBy ? <p className="font-semibold text-slate-600">{achievement.awardedBy}</p> : null}
                      {achievement.description ? <p className="mt-1">{achievement.description}</p> : null}
                    </li>
                  ))}
                </ul>
              </ResumeSection>
            ) : null}
              </>
            ) : null}

            {true ? (
              <ResumeSection title="Job Preferences">
                {candidate.jobPreferences && Object.keys(candidate.jobPreferences).length ? (
                  <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {candidate.jobPreferences.preferredRoles?.length ? (
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Preferred roles</dt>
                      <dd className="mt-1 font-semibold text-slate-800">{candidate.jobPreferences.preferredRoles.join(", ")}</dd>
                    </div>
                  ) : null}
                  {candidate.jobPreferences.preferredLocations?.length ? (
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Preferred locations</dt>
                      <dd className="mt-1 font-semibold text-slate-800">{candidate.jobPreferences.preferredLocations.join(", ")}</dd>
                    </div>
                  ) : null}
                  {candidate.jobPreferences.jobTypes?.length ? (
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Job types</dt>
                      <dd className="mt-1 font-semibold text-slate-800">{candidate.jobPreferences.jobTypes.map(humanize).join(", ")}</dd>
                    </div>
                  ) : null}
                  {candidate.jobPreferences.shiftTypes?.length ? (
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Preferred shifts</dt>
                      <dd className="mt-1 font-semibold text-slate-800">{candidate.jobPreferences.shiftTypes.map(humanize).join(", ")}</dd>
                    </div>
                  ) : null}
                  {formatSalary(candidate.jobPreferences.expectedSalaryMin, candidate.jobPreferences.salaryPeriod) ? (
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Expected salary</dt>
                      <dd className="mt-1 font-semibold text-slate-800">
                        {formatSalary(candidate.jobPreferences.expectedSalaryMin, candidate.jobPreferences.salaryPeriod)}
                        {candidate.jobPreferences.expectedSalaryMax
                          ? ` – ${formatSalary(candidate.jobPreferences.expectedSalaryMax, candidate.jobPreferences.salaryPeriod)}`
                          : ""}
                      </dd>
                    </div>
                  ) : null}
                  {candidate.jobPreferences.noticePeriod ? (
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Notice period</dt>
                      <dd className="mt-1 font-semibold text-slate-800">{candidate.jobPreferences.noticePeriod}</dd>
                    </div>
                  ) : null}
                  </dl>
                ) : (
                  <p className="text-slate-500">No job preferences added yet.</p>
                )}
              </ResumeSection>
            ) : null}

            {true ? (
              <ResumeSection title="Screening Answers">
                {application.screeningAnswers?.length ? (
                  <div className="space-y-5">
                  {application.screeningAnswers.map((item, index) => (
                    <div key={item.questionId || `${item.question}-${index}`}>
                      <p className="font-bold text-slate-900">{item.question || `Question ${index + 1}`}</p>
                      <p className="mt-1 whitespace-pre-line text-slate-600">{formatAnswer(item.answer)}</p>
                    </div>
                  ))}
                  </div>
                ) : (
                  <p className="text-slate-500">No screening answers submitted.</p>
                )}
              </ResumeSection>
            ) : null}
          </article>

          {false ? (
          <Card
            title="Automated Match Scoring"
            action={
              <button
                type="button"
                onClick={generateAiInsight}
                disabled={aiLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60"
              >
                {aiLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {aiLoading ? "Generating..." : "Generate match insight"}
              </button>
            }
          >
            {!aiInsight ? (
              <div className="rounded-2xl border border-dashed border-orange-200 bg-[#FFFCFA] p-5 text-sm leading-6 text-slate-500">
                Uses one automated match credit for deterministic candidate scoring,
                role-fit ranking and skill gaps.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="rounded-2xl bg-orange-50 p-5">
                  <p className="text-xs font-black uppercase tracking-wide text-[#F97316]">
                    Match Score
                  </p>
                  <p className="mt-2 text-4xl font-black text-slate-950">
                    {aiInsight.matchScore}%
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {aiInsight.resumeSummary}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <InsightList title="Strengths" items={aiInsight.strengths} />
                  <InsightList title="Skill gaps" items={aiInsight.skillGaps} />
                  <InsightList title="Ranking reasons" items={aiInsight.rankingReasons} />
                </div>
              </div>
            )}
          </Card>
          ) : null}

        </main>

        <aside className="space-y-6">
          <Card title="Quick Actions">
            <div className="grid gap-2">
              <button type="button" onClick={() => setActionModal("chat")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-black text-slate-700 hover:border-orange-200 hover:text-orange-600">
                <MessageSquare className="h-4 w-4" />
                Chat
              </button>
              <button type="button" onClick={() => openStatusModal("interview_scheduled")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-black text-slate-700 hover:border-orange-200 hover:text-orange-600">
                <CalendarDays className="h-4 w-4" />
                Interview
              </button>
              <button type="button" onClick={() => setActionModal("assignment")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-black text-slate-700 hover:border-orange-200 hover:text-orange-600">
                <ClipboardCheck className="h-4 w-4" />
                Assignment
              </button>
              <button type="button" onClick={() => openStatusModal("hired")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-black text-white hover:bg-emerald-700">
                <UserCheck className="h-4 w-4" />
                Hire
              </button>
              <button type="button" onClick={() => openStatusModal("rejected")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-black text-red-600 hover:bg-red-50">
                <UserX className="h-4 w-4" />
                Reject
              </button>
            </div>
          </Card>

          {false ? (
          <Card title="Move Candidate">
            <form onSubmit={updateStatus} className="space-y-4">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-800">Next status</span>
                <select
                  value={selectedStatus}
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                  className="w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                >
                  {!application?.allowedNextStatuses?.length ? (
                    <option value="">No further status changes</option>
                  ) : null}
                  {statusOptions
                    .filter(([value]) => application?.allowedNextStatuses?.includes(value))
                    .map(([value, label]) => (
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
                disabled={saving || !selectedStatus}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 text-sm font-black text-white shadow-lg shadow-orange-200 disabled:opacity-70"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {saving ? "Updating..." : "Update Status"}
              </button>
            </form>
          </Card>
          ) : null}

          {hasScheduledInterview ? (
            <Card title="Interview Management">
              <div className="space-y-5">
                <div className="rounded-2xl bg-[#FFFCFA] p-4 text-sm text-slate-600">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">
                        {formatDate(interview.scheduledAt, true)}
                      </p>
                      <p className="mt-1 capitalize">
                        {(interview.status || "scheduled").replace("_", " ")} ·{" "}
                        {(interview.mode || "online").replace("_", " ")}
                      </p>
                    </div>
                    {interview.feedback?.rating ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">
                        <Star className="h-3.5 w-3.5" />
                        {interview.feedback.rating}/5
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-orange-100 bg-orange-50/40 p-4">
                  <p className="text-sm font-black text-slate-900">
                    Reschedule Interview
                  </p>
                  <select
                    value={form.rescheduleMode}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        rescheduleMode: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm outline-none"
                  >
                    <option value="online">Online</option>
                    <option value="in_person">In person</option>
                    <option value="phone">Phone</option>
                  </select>
                  <input
                    type="datetime-local"
                    value={form.rescheduleAt}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        rescheduleAt: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm outline-none"
                  />
                  <input
                    value={
                      form.rescheduleMode === "online"
                        ? form.rescheduleMeetingLink
                        : form.rescheduleLocation
                    }
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        [form.rescheduleMode === "online"
                          ? "rescheduleMeetingLink"
                          : "rescheduleLocation"]: event.target.value,
                      }))
                    }
                    placeholder={
                      form.rescheduleMode === "online"
                        ? "Meeting link"
                        : "Interview location"
                    }
                    className="w-full rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm outline-none"
                  />
                  <textarea
                    value={form.rescheduleNotes}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        rescheduleNotes: event.target.value,
                      }))
                    }
                    maxLength={1000}
                    placeholder="Notes for candidate"
                    className="min-h-20 w-full rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm outline-none"
                  />
                  <button
                    type="button"
                    disabled={interviewAction === "reschedule"}
                    onClick={() => manageInterview("reschedule")}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-black text-white shadow-lg shadow-orange-100 disabled:opacity-70"
                  >
                    {interviewAction === "reschedule" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CalendarDays className="h-4 w-4" />
                    )}
                    Reschedule
                  </button>
                </div>

                <div className="space-y-3 rounded-2xl border border-orange-100 bg-white p-4">
                  <p className="text-sm font-black text-slate-900">
                    Interview Feedback
                  </p>
                  <select
                    value={form.feedbackRating}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feedbackRating: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 py-2 text-sm outline-none"
                  >
                    <option value="0">Rating not selected</option>
                    <option value="1">1 - Poor</option>
                    <option value="2">2 - Average</option>
                    <option value="3">3 - Good</option>
                    <option value="4">4 - Very good</option>
                    <option value="5">5 - Excellent</option>
                  </select>
                  <select
                    value={form.feedbackRecommendation}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feedbackRecommendation: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 py-2 text-sm outline-none"
                  >
                    <option value="">Recommendation</option>
                    <option value="strong_hire">Strong hire</option>
                    <option value="hire">Hire</option>
                    <option value="hold">Hold</option>
                    <option value="reject">Reject</option>
                  </select>
                  <textarea
                    value={form.feedbackStrengths}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feedbackStrengths: event.target.value,
                      }))
                    }
                    maxLength={1000}
                    placeholder="Strengths"
                    className="min-h-16 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 py-2 text-sm outline-none"
                  />
                  <textarea
                    value={form.feedbackConcerns}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feedbackConcerns: event.target.value,
                      }))
                    }
                    maxLength={1000}
                    placeholder="Concerns"
                    className="min-h-16 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 py-2 text-sm outline-none"
                  />
                  <textarea
                    value={form.feedbackNotes}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feedbackNotes: event.target.value,
                      }))
                    }
                    maxLength={1500}
                    placeholder="Internal feedback notes"
                    className="min-h-20 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-3 py-2 text-sm outline-none"
                  />
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.feedbackMarkCompleted}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          feedbackMarkCompleted: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#F97316]"
                    />
                    Mark interview as completed
                  </label>
                  <button
                    type="button"
                    disabled={interviewAction === "feedback"}
                    onClick={() => manageInterview("feedback")}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 text-sm font-black text-[#F97316] hover:bg-orange-50 disabled:opacity-70"
                  >
                    {interviewAction === "feedback" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Feedback
                  </button>
                </div>

                <div className="space-y-3 rounded-2xl border border-red-100 bg-red-50 p-4">
                  <p className="text-sm font-black text-red-700">
                    Cancel Interview
                  </p>
                  <textarea
                    value={form.cancelReason}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        cancelReason: event.target.value,
                      }))
                    }
                    maxLength={500}
                    placeholder="Reason for cancellation"
                    className="min-h-16 w-full rounded-xl border border-red-100 bg-white px-3 py-2 text-sm outline-none"
                  />
                  <button
                    type="button"
                    disabled={interviewAction === "cancel"}
                    onClick={() => manageInterview("cancel")}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-black text-white hover:bg-red-700 disabled:opacity-70"
                  >
                    {interviewAction === "cancel" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    Cancel Interview
                  </button>
                </div>
              </div>
            </Card>
          ) : null}
        </aside>
      </div>
      {actionModal === "chat" || actionModal === "assignment" ? (
        <div className="fixed inset-0 z-[10000] overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="mx-auto my-6 max-w-2xl">
            <RecruiterHiringWorkspace
              applicationId={applicationId}
              initialPanel={actionModal === "assignment" ? "assignments" : "messages"}
              onClose={() => setActionModal("")}
              compact
              candidateName={candidate.name || "Candidate"}
            />
          </div>
        </div>
      ) : null}

      {["interview_scheduled", "hired", "rejected"].includes(actionModal) ? (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm" role="dialog" aria-modal="true">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (actionModal === "interview_scheduled") {
                manageInterview("schedule");
              } else {
                updateStatus(event);
              }
            }}
            className="w-full max-w-md rounded-2xl bg-white p-4 shadow-2xl sm:p-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-orange-600">Candidate action</p>
                <h2 className="mt-1 text-lg font-black text-slate-950">
                  {actionModal === "interview_scheduled"
                    ? `Schedule interview with ${candidate.name || "candidate"}`
                    : actionModal === "hired"
                      ? `Hire ${candidate.name || "candidate"}`
                      : `Reject ${candidate.name || "candidate"}`}
                </h2>
              </div>
              <button type="button" onClick={() => setActionModal("")} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            {actionModal === "interview_scheduled" ? (
              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-800">Interview mode</span>
                  <select
                    value={form.interviewMode}
                    onChange={(event) => setForm((current) => ({ ...current, interviewMode: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  >
                    <option value="online">Online</option>
                    <option value="in_person">In person</option>
                    <option value="phone">Phone</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-800">Date and time</span>
                  <input
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={(event) => setForm((current) => ({ ...current, scheduledAt: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-800">
                    {form.interviewMode === "online" ? "Meeting link" : "Location"}
                  </span>
                  <input
                    value={form.interviewMode === "online" ? form.meetingLink : form.location}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        [form.interviewMode === "online" ? "meetingLink" : "location"]: event.target.value,
                      }))
                    }
                    placeholder={form.interviewMode === "online" ? "Google Meet, Zoom, or Teams link" : "Interview address"}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-800">Notes</span>
                  <textarea
                    value={form.interviewNotes}
                    onChange={(event) => setForm((current) => ({ ...current, interviewNotes: event.target.value }))}
                    maxLength={1000}
                    placeholder="Share instructions for the candidate."
                    className="min-h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-800">Contact person</span>
                    <input value={form.interviewContactName} onChange={(event) => setForm((current) => ({ ...current, interviewContactName: event.target.value }))} maxLength={120} placeholder="Name candidate can ask for" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-800">Arrival instructions</span>
                    <input value={form.interviewContactInstructions} onChange={(event) => setForm((current) => ({ ...current, interviewContactInstructions: event.target.value }))} maxLength={500} placeholder="Reception, floor, landmark, or call instructions" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100" />
                  </label>
                </div>
              </div>
            ) : (
              <label className="mt-4 block">
                <span className="mb-2 block text-sm font-semibold text-slate-800">Note to candidate</span>
                <textarea
                  value={form.note}
                  onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                  maxLength={500}
                  placeholder={actionModal === "hired" ? "Add joining or next-step details." : "Add a short rejection note."}
                  className="min-h-24 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                />
              </label>
            )}

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setActionModal("")} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-black text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-5 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-70">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {saving ? "Saving..." : "Confirm"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
