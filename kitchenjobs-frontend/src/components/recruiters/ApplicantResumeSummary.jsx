"use client";

import Link from "next/link";
import { CalendarDays, MapPin, Sparkles, UserRound } from "lucide-react";

const formatMonthYear = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(date);
};

const formatPeriod = (item) => {
  const start = formatMonthYear(item?.startDate);
  const end = item?.currentlyWorking ? "Present" : formatMonthYear(item?.endDate);
  return [start, end].filter(Boolean).join(" - ");
};

const formatEducationYears = (item) => {
  const end = item?.currentlyStudying ? "Present" : item?.endYear;
  return [item?.startYear, end].filter(Boolean).join(" - ");
};

const humanize = (value) => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const displayStatusLabel = (application) =>
  application?.status === "under_review" ? "Viewed" : application?.statusLabel || humanize(application?.status);

const formatAnswer = (answer) => {
  if (Array.isArray(answer)) return answer.join(", ");
  if (answer === true) return "Yes";
  if (answer === false) return "No";
  return String(answer ?? "Not answered");
};

function SummaryRow({ label, children, shaded = false }) {
  return (
    <section className={`grid border-t border-slate-200 sm:grid-cols-[165px_minmax(0,1fr)] ${shaded ? "bg-slate-50/80" : "bg-white"}`}>
      <h4 className="border-b border-slate-200 px-5 py-4 text-xs font-black uppercase tracking-[0.08em] text-slate-500 sm:border-b-0 sm:border-r">
        {label}
      </h4>
      <div className="min-w-0 px-5 py-4 text-sm leading-6 text-slate-700">{children}</div>
    </section>
  );
}

export default function ApplicantResumeSummary({ application, statusClass, formattedExperience, formattedAppliedAt, updating, statusOptions, onStatusChange, ranking }) {
  const candidate = application.candidate || {};
  const experience = (candidate.experience || []).filter((item) => item?.title || item?.company);
  const education = candidate.education || [];
  const skills = [...new Set((candidate.skills || []).filter(Boolean))];
  const answers = application.screeningAnswers || [];

  return (
    <article className="overflow-hidden border border-slate-200 bg-white shadow-[0_5px_18px_rgba(15,23,42,0.05)]">
      <header className="flex flex-col gap-4 px-5 py-5 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-xl font-black tracking-tight text-slate-950">{candidate.name || "Candidate"}</h3>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass}`}>{displayStatusLabel(application)}</span>
            {application.resume?.aiAssisted ? <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-black text-violet-700"><Sparkles className="h-3.5 w-3.5" />Created with KitchenJobs AI</span> : null}
            {ranking ? <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-600">Match #{ranking.rank} - {ranking.matchScore}%</span> : null}
          </div>
          <p className="mt-1 font-semibold text-slate-600">{candidate.headline || "Applicant profile"}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-slate-500 sm:text-sm">
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{candidate.currentCity || "City not added"}</span>
            <span className="inline-flex items-center gap-1.5"><UserRound className="h-4 w-4" />{formattedExperience}</span>
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />Applied {formattedAppliedAt}</span>
          </div>
        </div>
        <Link href={`/recruiter/applications/${application.id}`} className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-orange-300 px-4 text-sm font-black text-orange-600 hover:bg-orange-50">
          View full application
        </Link>
      </header>

      {experience.length ? (
        <SummaryRow label="Experience">
          <div className="space-y-3">{experience.map((item, index) => <div key={item._id || `${item.title}-${index}`} className="flex flex-col gap-0.5 md:flex-row md:items-start md:justify-between md:gap-4"><div><p className="font-black text-slate-900">{item.title || "Role not added"}</p><p className="text-slate-600">{[item.company, item.city].filter(Boolean).join(" - ") || "Company not added"}</p></div>{formatPeriod(item) ? <p className="shrink-0 text-xs font-bold text-slate-400">{formatPeriod(item)}</p> : null}</div>)}</div>
        </SummaryRow>
      ) : null}

      <SummaryRow label="Education">
        {education.length ? <div className="space-y-3">{education.map((item, index) => <div key={item._id || `${item.course}-${index}`} className="flex flex-col gap-0.5 md:flex-row md:items-start md:justify-between md:gap-4"><div><p className="font-black text-slate-900">{item.course || humanize(item.level) || "Education"}</p><p className="text-slate-600">{[item.institute, item.city].filter(Boolean).join(" - ") || "Institute not added"}{item.score ? ` - ${item.score}` : ""}</p></div>{formatEducationYears(item) ? <p className="shrink-0 text-xs font-bold text-slate-400">{formatEducationYears(item)}</p> : null}</div>)}</div> : <p className="text-slate-500">Education not added.</p>}
      </SummaryRow>

      <SummaryRow label="Skills">
        {skills.length ? <div className="flex flex-wrap gap-2">{skills.map((skill) => <span key={skill} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700">{skill}</span>)}</div> : <p className="text-slate-500">Skills not added.</p>}
      </SummaryRow>

      {(answers.length || application.coverNote) ? (
        <SummaryRow label="Application Answers" shaded>
          <div className="space-y-4">
            {answers.map((item, index) => <div key={item.questionId || `${item.question}-${index}`}><p className="text-xs font-black uppercase tracking-wide text-slate-500">{item.question || "Screening question"}</p><p className="mt-1 whitespace-pre-line font-medium text-slate-800">{formatAnswer(item.answer)}</p></div>)}
            {application.coverNote ? <div><p className="text-xs font-black uppercase tracking-wide text-slate-500">Cover note</p><p className="mt-1 whitespace-pre-line font-medium text-slate-800">{application.coverNote}</p></div> : null}
          </div>
        </SummaryRow>
      ) : null}

      <footer className="flex flex-col gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap gap-2">
          <Link href={`/recruiter/applications/${application.id}?action=chat`} className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-3 text-sm font-black text-slate-700 hover:bg-slate-50">Chat</Link>
          <Link href={`/recruiter/applications/${application.id}?action=assignment`} className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-3 text-sm font-black text-slate-700 hover:bg-slate-50">Assignment</Link>
          <Link href={`/recruiter/applications/${application.id}?action=interview_scheduled`} className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-3 text-sm font-black text-slate-700 hover:bg-slate-50">Interview</Link>
          <Link href={`/recruiter/applications/${application.id}`} className="inline-flex h-10 items-center rounded-xl border border-orange-300 px-3 text-sm font-black text-orange-600 hover:bg-orange-50">View</Link>
        </div>
        <select disabled={updating} defaultValue="" onChange={(event) => { onStatusChange(event.target.value); event.target.value = ""; }} className="h-10 min-w-[170px] rounded-xl border border-orange-200 bg-white px-3 text-sm font-bold text-slate-700 outline-none focus:border-orange-400 disabled:opacity-60">
          <option value="" disabled>Hire / Reject</option>
          {statusOptions.filter(([value]) => ["hired", "rejected", "shortlisted", "viewed"].includes(value)).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </footer>
    </article>
  );
}
