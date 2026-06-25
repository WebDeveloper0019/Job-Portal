import Link from "next/link";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  User,
  Wallet,
  Bookmark,
  Activity,
  Ban,
  MessageSquareText,
} from "lucide-react";

const candidates = [
  {
    id: "rahul-sharma",
    name: "Rahul Sharma",
    email: "rahul.sharma@example.com",
    phone: "+91 98765 43210",
    location: "Delhi",
    experience: "6 Years",
    role: "Senior Sous Chef",
    status: "Active",
    verified: "Verified",
    profileCompletion: 92,
    atsScore: 92,
    registered: "12 Jun 2026",
    lastActive: "2 Hours Ago",
    resume: "Rahul-Sharma-Resume.pdf",
    applications: 18,
    savedJobs: 12,
    shortlisted: 6,
  },
  {
    id: "priya-mehta",
    name: "Priya Mehta",
    email: "priya.mehta@example.com",
    phone: "+91 98765 11223",
    location: "Mumbai",
    experience: "4 Years",
    role: "Pastry Chef",
    status: "Active",
    verified: "Email Verified",
    profileCompletion: 86,
    atsScore: 86,
    registered: "18 Jun 2026",
    lastActive: "Today",
    resume: "Priya-Mehta-Resume.pdf",
    applications: 11,
    savedJobs: 8,
    shortlisted: 3,
  },
  {
    id: "aman-verma",
    name: "Aman Verma",
    email: "aman.verma@example.com",
    phone: "+91 99887 76655",
    location: "Bengaluru",
    experience: "2 Years",
    role: "Commis Chef",
    status: "Under Review",
    verified: "Phone Verified",
    profileCompletion: 78,
    atsScore: 78,
    registered: "20 Jun 2026",
    lastActive: "Yesterday",
    resume: "Aman-Verma-Resume.pdf",
    applications: 7,
    savedJobs: 5,
    shortlisted: 2,
  },
  {
    id: "neha-kapoor",
    name: "Neha Kapoor",
    email: "neha.kapoor@example.com",
    phone: "+91 91234 56780",
    location: "Jaipur",
    experience: "7 Years",
    role: "Kitchen Supervisor",
    status: "Blocked",
    verified: "Verified",
    profileCompletion: 64,
    atsScore: 64,
    registered: "08 Jun 2026",
    lastActive: "2 Days Ago",
    resume: "Neha-Kapoor-Resume.pdf",
    applications: 9,
    savedJobs: 4,
    shortlisted: 1,
  },
];

const skills = [
  "Kitchen Operations",
  "Indian Cuisine",
  "Food Safety",
  "Menu Planning",
  "Team Coordination",
  "Inventory Handling",
];

const applicationHistory = [
  {
    id: "rahul-sharma",
    job: "Sous Chef",
    company: "Taj Hotels",
    status: "Shortlisted",
    date: "24 Jun 2026",
  },
  {
    id: "priya-mehta",
    job: "Pastry Chef",
    company: "The Oberoi",
    status: "Pending",
    date: "24 Jun 2026",
  },
  {
    id: "aman-verma",
    job: "Commis Chef",
    company: "Barbeque Nation",
    status: "Reviewed",
    date: "23 Jun 2026",
  },
];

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
          {description && (
            <p className="mt-1 text-xs text-gray-500">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export default async function ViewCandidatePage({ params }) {
  const { id } = await params;
  const candidate = candidates.find((item) => item.id === id) || candidates[0];

  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <Link
          href="/admin/users/candidates"
          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
        >
          <ArrowLeft size={14} />
          Back to Candidates
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-xl font-bold text-orange-700">
              {candidate.name.charAt(0)}
            </div>

            <div>
              <p className="text-xs font-medium text-orange-600">
                Candidate Profile
              </p>
              <h1 className="mt-1 text-xl font-bold text-gray-900">
                {candidate.name}
              </h1>
              <p className="mt-1 text-xs text-gray-500">
                {candidate.role} • {candidate.experience} • {candidate.location}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              <Download size={14} />
              Resume
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600">
              <Mail size={14} />
              Send Email
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600">
              <Ban size={14} />
              Block
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FileText} title="Applications" value={candidate.applications} />
        <StatCard icon={Bookmark} title="Saved Jobs" value={candidate.savedJobs} />
        <StatCard icon={Star} title="ATS Score" value={`${candidate.atsScore}%`} />
        <StatCard icon={CheckCircle2} title="Shortlisted" value={candidate.shortlisted} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard title="Personal Information" description="Candidate contact and profile details.">
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700">
              <User size={13} className="text-gray-400" /> {candidate.name}
            </p>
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
              <CalendarDays size={13} className="text-gray-400" /> Registered {candidate.registered}
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Verification & Security" description="OTP, email and account status.">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Account Status</span>
              <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-600">
                {candidate.status}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Verification</span>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600">
                {candidate.verified}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Last Active</span>
              <span className="text-xs font-semibold text-gray-900">
                {candidate.lastActive}
              </span>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Resume Summary" description="Resume score and profile completion.">
          <div>
            <div className="mb-2 flex justify-between text-xs font-semibold">
              <span className="text-gray-700">Profile Completion</span>
              <span className="text-orange-600">
                {candidate.profileCompletion}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-gray-100">
              <div
                className="h-2 rounded-full bg-orange-500"
                style={{ width: `${candidate.profileCompletion}%` }}
              />
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-gray-100 bg-gray-50 p-3">
            <div className="flex items-center gap-2">
              <FileText size={17} className="text-orange-600" />
              <div>
                <p className="text-xs font-bold text-gray-900">
                  {candidate.resume}
                </p>
                <p className="text-[11px] text-gray-500">
                  Latest resume uploaded
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Skills" description="Skills extracted from candidate resume.">
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-orange-50 px-3 py-1 text-[11px] font-semibold text-orange-600"
              >
                {skill}
              </span>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Admin Notes" description="Internal notes visible only to admin team.">
          <textarea
            rows={5}
            defaultValue={`${candidate.name} is suitable for hospitality kitchen roles. Review latest resume and application history before taking account action.`}
            className="w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Application History"
        description="Candidate applications connected with admin application module."
        action={
          <Link
            href={`/admin/applications?candidate=${candidate.id}`}
            className="text-xs font-semibold text-orange-600 hover:text-orange-700"
          >
            View All Applications →
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                {["Job", "Company", "Status", "Applied Date", "Action"].map((h) => (
                  <th key={h} className="px-3 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {applicationHistory.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-orange-50/40">
                  <td className="px-3 py-3 text-xs font-semibold text-gray-900">
                    {item.job}
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-700">
                    {item.company}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-600">
                      {item.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-700">
                    {item.date}
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/admin/applications/${item.id}`}
                      className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                    >
                      View Application
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <ShieldCheck size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Security Logs</h3>
          <p className="mt-1 text-xs text-gray-500">
            OTP verification, login activity and suspicious attempts can be connected here.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <Wallet size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Payments</h3>
          <p className="mt-1 text-xs text-gray-500">
            Candidate resume builder usage, premium services and future transactions.
          </p>
        </div>

        <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
          <MessageSquareText size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Connected Flow</h3>
          <p className="mt-1 text-xs text-gray-600">
            Candidate page connects with Applications, Jobs, OTP Logs, Email Logs and Support.
          </p>
        </div>
      </div>
    </div>
  );
}