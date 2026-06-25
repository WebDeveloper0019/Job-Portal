import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  ShieldCheck,
  Star,
  User,
  UserCheck,
  XCircle,
} from "lucide-react";

import { adminApplications } from "@/data/adminApplications";

const timeline = [
  ["Application Submitted", "Candidate applied for this job.", "24 Jun 2026, 10:30 AM"],
  ["Resume Parsed", "ATS resume score generated successfully.", "24 Jun 2026, 10:32 AM"],
  ["Recruiter Viewed", "Recruiter opened candidate resume.", "24 Jun 2026, 01:15 PM"],
  ["Shortlisted", "Candidate moved to shortlisted stage.", "24 Jun 2026, 03:20 PM"],
];

const matchingSkills = ["Indian Cuisine", "Kitchen Operations", "Menu Planning", "Food Safety"];
const missingSkills = ["Inventory Control", "Team Training"];

function slugify(value = "") {
  return value.toLowerCase().trim().replaceAll(" ", "-");
}

function InfoCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <Icon size={17} />
        </div>
        <div>
          <p className="text-[11px] font-medium text-gray-500">{title}</p>
          <h3 className="mt-0.5 text-sm font-bold text-gray-900">{value}</h3>
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, description, children, action }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          {description && <p className="mt-1 text-xs text-gray-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export default async function ViewApplicationPage({ params }) {
  const { id } = await params;

  const application = adminApplications.find(
    (item) => item.id === id || slugify(item.candidate) === id
  );

  if (!application) {
    notFound();
  }

  const atsScore = Number(String(application.match || "0").replace("%", ""));

  const candidate = {
    id: slugify(application.candidate),
    name: application.candidate,
    email: application.email,
    phone: application.phone,
    location: application.location,
    experience: application.experience,
    role: application.job,
  };

  const job = {
    id: slugify(application.job),
    title: application.job,
    company: application.company,
    location: application.location,
    salary: "₹35k - ₹60k/month",
    department: "Kitchen Operations",
  };

  const recruiter = {
    id: slugify(application.company),
    company: application.company,
    name: "Recruiter Manager",
    email: `hr@${application.company.toLowerCase().replaceAll(" ", "")}.com`,
    verification: "Verified",
    plan: "Growth Plan",
  };

  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <Link
              href="/admin/applications"
              className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              <ArrowLeft size={14} />
              Back to Applications
            </Link>

            <p className="mt-3 text-xs font-medium text-orange-600">Application Details</p>
            <h1 className="mt-1 text-lg font-bold text-gray-900">
              {candidate.name} applied for {job.title}
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Application ID: {application.id} • Applied {application.applied}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              <Download size={14} />
              Download Resume
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700">
              <CheckCircle2 size={14} />
              Shortlist
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600">
              <XCircle size={14} />
              Reject
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InfoCard icon={FileText} title="Application Status" value={application.status} />
        <InfoCard icon={Star} title="ATS Match Score" value={`${atsScore}%`} />
        <InfoCard icon={Clock3} title="Recruiter Status" value="Resume Viewed" />
        <InfoCard icon={CalendarDays} title="Applied" value={application.applied} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          title="Candidate Information"
          description="Basic candidate profile and contact details."
          action={
            <Link
              href={`/admin/users/candidates/${candidate.id}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Candidate →
            </Link>
          }
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-sm font-bold text-orange-700">
              {candidate.name.charAt(0)}
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">{candidate.name}</h3>
              <p className="text-xs text-gray-500">{candidate.role}</p>
            </div>
          </div>

          <div className="mt-4 space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700">
              <Mail size={13} className="text-gray-400" /> {candidate.email}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Phone size={13} className="text-gray-400" /> {candidate.phone}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <MapPin size={13} className="text-gray-400" /> {candidate.location}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <User size={13} className="text-gray-400" /> {candidate.experience}
            </p>
          </div>
        </SectionCard>

        <SectionCard
          title="Applied Job"
          description="Job details connected with this application."
          action={
            <Link
              href={`/admin/jobs/all/${job.id}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Job →
            </Link>
          }
        >
          <div className="space-y-2 text-xs">
            <h3 className="text-sm font-bold text-gray-900">{job.title}</h3>
            <p className="flex items-center gap-2 text-gray-700">
              <Building2 size={13} className="text-gray-400" /> {job.company}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <BriefcaseBusiness size={13} className="text-gray-400" /> {job.department}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <MapPin size={13} className="text-gray-400" /> {job.location}
            </p>
            <p className="font-semibold text-gray-900">{job.salary}</p>
          </div>
        </SectionCard>

        <SectionCard
          title="Recruiter Information"
          description="Employer and company profile."
          action={
            <Link
              href={`/admin/users/recruiters/${recruiter.id}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Recruiter →
            </Link>
          }
        >
          <div className="space-y-2 text-xs">
            <h3 className="text-sm font-bold text-gray-900">{recruiter.company}</h3>
            <p className="flex items-center gap-2 text-gray-700">
              <UserCheck size={13} className="text-gray-400" /> {recruiter.name}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Mail size={13} className="text-gray-400" /> {recruiter.email}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <ShieldCheck size={13} className="text-green-500" /> {recruiter.verification}
            </p>
            <p className="font-semibold text-orange-600">{recruiter.plan}</p>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="ATS Analysis" description="Resume matching result against job requirements.">
          <div className="mb-4">
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span className="text-gray-700">ATS Match Score</span>
              <span className="text-orange-600">{atsScore}%</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100">
              <div className="h-2 rounded-full bg-orange-500" style={{ width: `${atsScore}%` }} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <h4 className="text-xs font-bold text-gray-900">Matching Skills</h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {matchingSkills.map((skill) => (
                  <span key={skill} className="rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-600">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-gray-900">Missing Skills</h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {missingSkills.map((skill) => (
                  <span key={skill} className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Resume & Notes" description="Admin review notes and resume actions.">
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-orange-600" />
                <div>
                  <p className="text-xs font-bold text-gray-900">
                    {candidate.name.replaceAll(" ", "-")}-Resume.pdf
                  </p>
                  <p className="text-[11px] text-gray-500">Uploaded 24 Jun 2026</p>
                </div>
              </div>
              <button className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-gray-700 hover:text-orange-600">
                Open
              </button>
            </div>
          </div>

          <div className="mt-4">
            <label className="text-xs font-semibold text-gray-700">Internal Admin Note</label>
            <textarea
              rows={4}
              defaultValue={`${candidate.name} profile looks suitable for ${job.title}. Recruiter should review resume and schedule next step if required.`}
              className="mt-1.5 w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Application Timeline" description="Complete activity history for this application.">
        <div className="space-y-3">
          {timeline.map(([title, desc, time]) => (
            <div key={title} className="flex gap-3 rounded-lg border border-gray-100 p-3">
              <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                <CheckCircle2 size={14} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">{title}</h4>
                <p className="mt-1 text-xs text-gray-500">{desc}</p>
                <p className="mt-1 text-[11px] font-medium text-gray-400">{time}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
        <div className="flex items-start gap-3">
          <MessageSquareText size={18} className="mt-0.5 text-orange-600" />
          <div>
            <h3 className="text-sm font-bold text-gray-900">Interlinked Admin Flow</h3>
            <p className="mt-1 text-xs text-gray-600">
              This page connects Application → Candidate → Job → Recruiter, so admin can review the full hiring context from one place.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}