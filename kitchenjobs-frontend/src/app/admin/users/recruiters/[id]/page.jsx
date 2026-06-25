import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  TrendingUp,
  UserCheck,
  XCircle,
} from "lucide-react";

const recruiters = [
  {
    id: "taj-hotels",
    company: "Taj Hotels",
    recruiter: "Amit Malhotra",
    email: "hr@tajhotels.com",
    phone: "+91 98765 99887",
    location: "Delhi",
    industry: "Luxury Hotel",
    status: "Active",
    verification: "Verified",
    plan: "Growth Plan",
    gst: "07AAACT1234F1Z5",
    pan: "AAACT1234F",
    registered: "12 Jun 2026",
    lastActive: "2 Hours Ago",
    activeJobs: 18,
    totalApplications: 1248,
    revenue: "₹42,500",
    invoices: 6,
  },
  {
    id: "the-oberoi",
    company: "The Oberoi",
    recruiter: "Priya HR Team",
    email: "hr@theoberoi.com",
    phone: "+91 98765 11223",
    location: "Mumbai",
    industry: "Hospitality",
    status: "Active",
    verification: "Pending Review",
    plan: "Starter Plan",
    gst: "27AAACO1234F1Z8",
    pan: "AAACO1234F",
    registered: "18 Jun 2026",
    lastActive: "Today",
    activeJobs: 9,
    totalApplications: 642,
    revenue: "₹14,999",
    invoices: 3,
  },
  {
    id: "barbeque-nation",
    company: "Barbeque Nation",
    recruiter: "Recruitment Manager",
    email: "jobs@barbequenation.com",
    phone: "+91 99887 76655",
    location: "Bengaluru",
    industry: "Restaurant Chain",
    status: "Active",
    verification: "Verified",
    plan: "Enterprise Plan",
    gst: "29AAACB1234F1Z2",
    pan: "AAACB1234F",
    registered: "20 Jun 2026",
    lastActive: "Yesterday",
    activeJobs: 26,
    totalApplications: 2310,
    revenue: "₹89,999",
    invoices: 11,
  },
  {
    id: "spice-villa",
    company: "Spice Villa",
    recruiter: "Operations HR",
    email: "hr@spicevilla.com",
    phone: "+91 91234 56780",
    location: "Jaipur",
    industry: "Restaurant",
    status: "Under Review",
    verification: "Documents Pending",
    plan: "Free Plan",
    gst: "08AAACS1234F1Z4",
    pan: "AAACS1234F",
    registered: "08 Jun 2026",
    lastActive: "2 Days Ago",
    activeJobs: 4,
    totalApplications: 218,
    revenue: "₹0",
    invoices: 0,
  },
];

const jobs = [
  {
    id: "sous-chef",
    title: "Sous Chef",
    location: "Delhi",
    status: "Active",
    applications: 248,
    posted: "20 Jun 2026",
  },
  {
    id: "pastry-chef",
    title: "Pastry Chef",
    location: "Mumbai",
    status: "Pending",
    applications: 186,
    posted: "24 Jun 2026",
  },
  {
    id: "commis-chef",
    title: "Commis Chef",
    location: "Bengaluru",
    status: "Active",
    applications: 132,
    posted: "23 Jun 2026",
  },
];

const documents = [
  ["GST Certificate", "Verified", "20 Jun 2026"],
  ["Company PAN", "Verified", "20 Jun 2026"],
  ["Address Proof", "Pending Review", "24 Jun 2026"],
  ["Shop License", "Not Uploaded", "-"],
];

const invoices = [
  ["INV-KJ-1024", "Growth Plan", "₹4,999", "Paid"],
  ["INV-KJ-0988", "Featured Job Boost", "₹1,499", "Paid"],
  ["INV-KJ-0912", "Resume Access Credits", "₹2,999", "Paid"],
];

const timeline = [
  ["Recruiter Registered", "Company account was created on KitchenJobs.", "12 Jun 2026, 09:30 AM"],
  ["Documents Submitted", "GST, PAN and address proof were uploaded.", "13 Jun 2026, 11:20 AM"],
  ["Company Verified", "Admin approved recruiter verification.", "14 Jun 2026, 03:15 PM"],
  ["Subscription Purchased", "Recruiter upgraded to Growth Plan.", "15 Jun 2026, 10:00 AM"],
];

function slugify(value = "") {
  return value.toLowerCase().trim().replaceAll(" ", "-");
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

export default async function ViewRecruiterPage({ params }) {
  const { id } = await params;

  const recruiter =
    recruiters.find((item) => item.id === id || slugify(item.company) === id) ||
    recruiters[0];

  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <Link
          href="/admin/users/recruiters"
          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
        >
          <ArrowLeft size={14} />
          Back to Recruiters
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-orange-200 text-xl font-bold text-orange-700">
              {recruiter.company.charAt(0)}
            </div>

            <div>
              <p className="text-xs font-medium text-orange-600">
                Recruiter Profile
              </p>
              <h1 className="mt-1 text-xl font-bold text-gray-900">
                {recruiter.company}
              </h1>
              <p className="mt-1 text-xs text-gray-500">
                {recruiter.industry} • {recruiter.location} • {recruiter.plan}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-600">
                  {recruiter.status}
                </span>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-600">
                  {recruiter.verification}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              <Download size={14} />
              Export
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700">
              <CheckCircle2 size={14} />
              Approve
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600">
              <Ban size={14} />
              Suspend
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BriefcaseBusiness} title="Active Jobs" value={recruiter.activeJobs} />
        <StatCard icon={UserCheck} title="Applications" value={recruiter.totalApplications} />
        <StatCard icon={IndianRupee} title="Revenue" value={recruiter.revenue} />
        <StatCard icon={FileText} title="Invoices" value={recruiter.invoices} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard title="Company Information" description="Registered company and recruiter details.">
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700">
              <Building2 size={13} className="text-gray-400" /> {recruiter.company}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <UserCheck size={13} className="text-gray-400" /> {recruiter.recruiter}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Mail size={13} className="text-gray-400" /> {recruiter.email}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Phone size={13} className="text-gray-400" /> {recruiter.phone}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <MapPin size={13} className="text-gray-400" /> {recruiter.location}
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Verification Details" description="GST, PAN and company verification state.">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">GST</span>
              <span className="text-xs font-bold text-gray-900">{recruiter.gst}</span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">PAN</span>
              <span className="text-xs font-bold text-gray-900">{recruiter.pan}</span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Status</span>
              <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-600">
                {recruiter.verification}
              </span>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Subscription Summary" description="Current plan and billing status.">
          <div className="space-y-3">
            <div className="rounded-lg border border-orange-100 bg-orange-50 p-3">
              <p className="text-[11px] font-medium text-orange-600">Current Plan</p>
              <h3 className="mt-1 text-base font-bold text-gray-900">
                {recruiter.plan}
              </h3>
              <p className="mt-1 text-xs text-gray-600">
                Includes featured jobs, resume access and application analytics.
              </p>
            </div>

            <Link
              href={`/admin/plans-payments/subscriptions?recruiter=${recruiter.id}`}
              className="inline-flex text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Subscription →
            </Link>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard
          title="Active Jobs"
          description="Jobs posted by this recruiter."
          action={
            <Link
              href={`/admin/jobs/all?recruiter=${recruiter.id}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View All Jobs →
            </Link>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                  {["Job", "Location", "Applications", "Status", "Action"].map((h) => (
                    <th key={h} className="px-3 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className="border-b border-gray-100 hover:bg-orange-50/40">
                    <td className="px-3 py-3 text-xs font-semibold text-gray-900">
                      {job.title}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">{job.location}</td>
                    <td className="px-3 py-3 text-xs text-gray-700">{job.applications}</td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-600">
                        {job.status}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        href={`/admin/jobs/all/${job.id}`}
                        className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                      >
                        View Job
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Company Documents"
          description="Documents submitted for compliance and verification."
          action={
            <Link
              href={`/admin/verification/documents?recruiter=${recruiter.id}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Documents →
            </Link>
          }
        >
          <div className="space-y-3">
            {documents.map(([name, status, date]) => (
              <div
                key={name}
                className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3"
              >
                <div className="flex items-center gap-2">
                  <FileCheck2 size={15} className="text-orange-600" />
                  <div>
                    <p className="text-xs font-semibold text-gray-900">{name}</p>
                    <p className="text-[11px] text-gray-500">{date}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    status === "Verified"
                      ? "bg-green-50 text-green-600"
                      : status === "Pending Review"
                      ? "bg-yellow-50 text-yellow-600"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  {status}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard
          title="Recent Invoices"
          description="Billing history and payment records."
          action={
            <Link
              href={`/admin/plans-payments/invoices?recruiter=${recruiter.id}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View All Invoices →
            </Link>
          }
        >
          <div className="space-y-3">
            {invoices.map(([invoice, plan, amount, status]) => (
              <div
                key={invoice}
                className="flex items-center justify-between rounded-lg border border-gray-100 p-3"
              >
                <div>
                  <Link
                    href={`/admin/plans-payments/invoices/${invoice.toLowerCase()}`}
                    className="text-xs font-bold text-gray-900 hover:text-orange-600"
                  >
                    {invoice}
                  </Link>
                  <p className="mt-1 text-[11px] text-gray-500">{plan}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-gray-900">{amount}</p>
                  <p className="text-[11px] font-semibold text-green-600">{status}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Admin Notes" description="Internal notes visible to admin team only.">
          <textarea
            rows={7}
            defaultValue={`${recruiter.company} is connected with multiple active job listings. Monitor verification status, payment activity and recruiter response time.`}
            className="w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
        </SectionCard>
      </div>

      <SectionCard title="Recruiter Activity Timeline" description="Important account and verification activity.">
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

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <BadgeCheck size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Verification Flow</h3>
          <p className="mt-1 text-xs text-gray-500">
            Connected with recruiter verification, company documents and approval history.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <CreditCard size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Payment Flow</h3>
          <p className="mt-1 text-xs text-gray-500">
            Connected with plans, subscriptions, transactions and invoices.
          </p>
        </div>

        <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
          <TrendingUp size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Hiring Flow</h3>
          <p className="mt-1 text-xs text-gray-600">
            Connected with jobs, applications, candidates and performance reports.
          </p>
        </div>
      </div>
    </div>
  );
}