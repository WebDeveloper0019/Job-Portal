import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Flag,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  XCircle,
} from "lucide-react";

const complaints = [
  {
    id: "cmp-1001",
    title: "Fake salary mentioned in job post",
    type: "Misleading Salary",
    severity: "High",
    status: "Open",
    created: "24 Jun 2026",
    reporter: {
      id: "rahul-sharma",
      name: "Rahul Sharma",
      email: "rahul.sharma@example.com",
      phone: "+91 98765 43210",
      role: "Candidate",
      location: "Delhi",
    },
    against: {
      type: "Recruiter",
      id: "taj-hotels",
      name: "Taj Hotels",
      contact: "Amit Malhotra",
    },
    job: {
      id: "sous-chef",
      title: "Sous Chef",
      company: "Taj Hotels",
      location: "Delhi",
    },
    applicationId: "rahul-sharma",
    description:
      "Candidate reported that the salary range shown on the job listing does not match the salary discussed during recruiter call.",
  },
  {
    id: "cmp-1002",
    title: "Recruiter asked for payment before interview",
    type: "Payment Request",
    severity: "Critical",
    status: "Under Investigation",
    created: "23 Jun 2026",
    reporter: {
      id: "priya-mehta",
      name: "Priya Mehta",
      email: "priya.mehta@example.com",
      phone: "+91 98765 11223",
      role: "Candidate",
      location: "Mumbai",
    },
    against: {
      type: "Recruiter",
      id: "the-oberoi",
      name: "The Oberoi",
      contact: "Priya HR Team",
    },
    job: {
      id: "pastry-chef",
      title: "Pastry Chef",
      company: "The Oberoi",
      location: "Mumbai",
    },
    applicationId: "priya-mehta",
    description:
      "Candidate claims that someone pretending to be recruiter requested a registration fee before interview scheduling.",
  },
  {
    id: "cmp-1003",
    title: "Fake candidate profile detected",
    type: "Fake Candidate",
    severity: "Medium",
    status: "Pending Review",
    created: "22 Jun 2026",
    reporter: {
      id: "barbeque-nation",
      name: "Barbeque Nation",
      email: "jobs@barbequenation.com",
      phone: "+91 99887 76655",
      role: "Recruiter",
      location: "Bengaluru",
    },
    against: {
      type: "Candidate",
      id: "aman-verma",
      name: "Aman Verma",
      contact: "Candidate Profile",
    },
    job: {
      id: "commis-chef",
      title: "Commis Chef",
      company: "Barbeque Nation",
      location: "Bengaluru",
    },
    applicationId: "aman-verma",
    description:
      "Recruiter reported that candidate documents and work experience details appear inconsistent during screening.",
  },
];

const evidence = [
  ["Screenshot", "Salary discussion screenshot uploaded by candidate.", "Uploaded"],
  ["Call Note", "Recruiter call summary added by support admin.", "Reviewed"],
  ["Job Snapshot", "Original job post snapshot captured for investigation.", "Attached"],
];

const timeline = [
  ["Complaint Submitted", "Complaint was submitted from candidate support form.", "24 Jun 2026, 10:30 AM"],
  ["Auto Risk Flagged", "System flagged complaint as high priority due to trust & safety category.", "24 Jun 2026, 10:31 AM"],
  ["Assigned To Support", "Complaint assigned to Trust & Safety team.", "24 Jun 2026, 11:10 AM"],
  ["Investigation Started", "Admin started reviewing job, recruiter and application history.", "24 Jun 2026, 12:40 PM"],
];

function statusClass(status) {
  if (status === "Open") return "bg-yellow-50 text-yellow-700";
  if (status === "Under Investigation") return "bg-blue-50 text-blue-700";
  if (status === "Resolved") return "bg-green-50 text-green-700";
  return "bg-gray-50 text-gray-700";
}

function severityClass(severity) {
  if (severity === "Critical") return "bg-red-50 text-red-700";
  if (severity === "High") return "bg-orange-50 text-orange-700";
  if (severity === "Medium") return "bg-yellow-50 text-yellow-700";
  return "bg-gray-50 text-gray-700";
}

function StatCard({ icon: Icon, title, value }) {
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

export default async function ViewComplaintPage({ params }) {
  const { id } = await params;
  const complaint = complaints.find((item) => item.id === id) || complaints[0];

  const reporterProfileLink =
    complaint.reporter.role === "Recruiter"
      ? `/admin/users/recruiters/${complaint.reporter.id}`
      : `/admin/users/candidates/${complaint.reporter.id}`;

  const againstProfileLink =
    complaint.against.type === "Candidate"
      ? `/admin/users/candidates/${complaint.against.id}`
      : `/admin/users/recruiters/${complaint.against.id}`;

  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <Link
          href="/admin/support/complaints"
          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
        >
          <ArrowLeft size={14} />
          Back to Complaints
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-medium text-orange-600">Complaint Details</p>
            <h1 className="mt-1 text-xl font-bold text-gray-900">{complaint.title}</h1>
            <p className="mt-1 text-xs text-gray-500">
              Complaint ID: {complaint.id} • Created {complaint.created}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(complaint.status)}`}>
                {complaint.status}
              </span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${severityClass(complaint.severity)}`}>
                {complaint.severity} Severity
              </span>
              <span className="rounded-full bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700">
                {complaint.type}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700">
              <CheckCircle2 size={14} />
              Resolve
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600">
              <ShieldAlert size={14} />
              Escalate
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600">
              <Ban size={14} />
              Suspend
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Flag} title="Complaint Type" value={complaint.type} />
        <StatCard icon={AlertTriangle} title="Severity" value={complaint.severity} />
        <StatCard icon={Clock3} title="Status" value={complaint.status} />
        <StatCard icon={CalendarDays} title="Created" value={complaint.created} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          title="Reporter Information"
          description="User who submitted this complaint."
          action={
            <Link href={reporterProfileLink} className="text-xs font-semibold text-orange-600 hover:text-orange-700">
              View Reporter →
            </Link>
          }
        >
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700">
              <User size={13} className="text-gray-400" /> {complaint.reporter.name}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Mail size={13} className="text-gray-400" /> {complaint.reporter.email}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Phone size={13} className="text-gray-400" /> {complaint.reporter.phone}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <MapPin size={13} className="text-gray-400" /> {complaint.reporter.location}
            </p>
          </div>
        </SectionCard>

        <SectionCard
          title="Reported Entity"
          description="User, recruiter or company under investigation."
          action={
            <Link href={againstProfileLink} className="text-xs font-semibold text-orange-600 hover:text-orange-700">
              View Profile →
            </Link>
          }
        >
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700">
              {complaint.against.type === "Candidate" ? (
                <UserCheck size={13} className="text-gray-400" />
              ) : (
                <Building2 size={13} className="text-gray-400" />
              )}
              {complaint.against.name}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <ShieldCheck size={13} className="text-gray-400" /> {complaint.against.type}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <MessageSquareText size={13} className="text-gray-400" /> {complaint.against.contact}
            </p>
          </div>
        </SectionCard>

        <SectionCard
          title="Related Job"
          description="Job listing connected with this complaint."
          action={
            <Link
              href={`/admin/jobs/all/${complaint.job.id}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Job →
            </Link>
          }
        >
          <div className="space-y-2 text-xs">
            <h3 className="text-sm font-bold text-gray-900">{complaint.job.title}</h3>
            <p className="flex items-center gap-2 text-gray-700">
              <BriefcaseBusiness size={13} className="text-gray-400" /> {complaint.job.company}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <MapPin size={13} className="text-gray-400" /> {complaint.job.location}
            </p>
            <Link
              href={`/admin/applications/${complaint.applicationId}`}
              className="inline-flex text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Related Application →
            </Link>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Complaint Description" description="Original complaint message submitted by user.">
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
            <p className="text-xs leading-5 text-gray-700">{complaint.description}</p>
          </div>

          <div className="mt-4">
            <label className="text-xs font-semibold text-gray-700">Internal Investigation Note</label>
            <textarea
              rows={5}
              defaultValue="Review job post, recruiter communication, application history and evidence before taking final action."
              className="mt-1.5 w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>
        </SectionCard>

        <SectionCard title="Evidence & Attachments" description="Files and records connected with the complaint.">
          <div className="space-y-3">
            {evidence.map(([title, desc, status]) => (
              <div key={title} className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3">
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-orange-600" />
                  <div>
                    <p className="text-xs font-bold text-gray-900">{title}</p>
                    <p className="mt-1 text-[11px] text-gray-500">{desc}</p>
                  </div>
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600">
                  {status}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Investigation Timeline" description="Trust & safety action history.">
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
        <h3 className="text-sm font-bold text-gray-900">Connected Admin Flow</h3>
        <p className="mt-1 text-xs text-gray-600">
          Complaint page connects Support → Candidate → Recruiter → Job → Application, so admin can investigate the complete issue from one place.
        </p>
      </div>
    </div>
  );
}