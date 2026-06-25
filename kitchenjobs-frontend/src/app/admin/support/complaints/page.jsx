import {
  Search,
  Filter,
  Download,
  Eye,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock3,
  AlertTriangle,
  ShieldAlert,
  User,
  Building2,
  Mail,
  Phone,
  Flag,
  Ban,
} from "lucide-react";
import Link from "next/link";

const stats = [
  { title: "Total Complaints", value: "428", change: "+7.8%", icon: AlertTriangle },
  { title: "Open Cases", value: "86", change: "+12", icon: Clock3 },
  { title: "Resolved Cases", value: "312", change: "+18.4%", icon: CheckCircle2 },
  { title: "High Risk", value: "19", change: "+4", icon: ShieldAlert },
];

const complaints = [
  {
    complainant: "Rahul Sharma",
    email: "rahul.sharma@example.com",
    phone: "+91 98765 43210",
    userType: "Candidate",
    against: "Royal Kitchen Services",
    category: "Fake Job Listing",
    issue: "Company asked for registration payment before interview.",
    submitted: "20 Minutes Ago",
    severity: "High",
    status: "Open",
  },
  {
    complainant: "Priya Mehta",
    email: "priya.mehta@example.com",
    phone: "+91 98765 11223",
    userType: "Candidate",
    against: "Urban Dine Pvt. Ltd.",
    category: "Misleading Salary",
    issue: "Salary shown in job post was different during recruiter call.",
    submitted: "1 Hour Ago",
    severity: "Medium",
    status: "Under Review",
  },
  {
    complainant: "Aman Verma",
    email: "aman.verma@urbandine.in",
    phone: "+91 99887 76655",
    userType: "Recruiter",
    against: "Candidate Profile",
    category: "Fake Candidate Profile",
    issue: "Candidate submitted incorrect experience and duplicate resume.",
    submitted: "Yesterday",
    severity: "Medium",
    status: "In Progress",
  },
  {
    complainant: "Neha Kapoor",
    email: "neha.kapoor@example.com",
    phone: "+91 91234 56780",
    userType: "Candidate",
    against: "Spice Villa",
    category: "Interview Issue",
    issue: "Interview was cancelled without update after confirmation.",
    submitted: "2 Days Ago",
    severity: "Low",
    status: "Resolved",
  },
];

export default function AdminComplaintsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Support</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Complaints</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Review candidate and recruiter complaints related to fake jobs,
            misleading salary, payment demands, duplicate profiles, recruiter
            behavior and interview issues.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-600">
            <ShieldAlert size={14} />
            Review High Risk
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div key={item.title} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon size={18} />
                </div>

                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    item.title === "High Risk" || item.title === "Open Cases"
                      ? "bg-red-50 text-red-600"
                      : "bg-green-50 text-green-600"
                  }`}
                >
                  {item.change}
                </span>
              </div>

              <p className="mt-4 text-xs font-medium text-gray-500">{item.title}</p>
              <h3 className="mt-1 text-xl font-bold text-gray-900">{item.value}</h3>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Complaint Resolution Queue
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Investigate complaints, protect candidates and keep recruiter
              quality high.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search complaints..."
                className="rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <button className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700">
              <Filter size={14} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase text-gray-500">
                <th className="px-3 py-3">Complainant</th>
                <th className="px-3 py-3">Contact</th>
                <th className="px-3 py-3">Against</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Issue</th>
                <th className="px-3 py-3">Submitted</th>
                <th className="px-3 py-3">Severity</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {complaints.map((item) => (
                <tr key={`${item.email}-${item.category}`} className="border-b border-gray-100 hover:bg-orange-50/40">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                        {item.userType === "Recruiter" ? <Building2 size={16} /> : <User size={16} />}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-900">{item.complainant}</p>
                        <p className="text-[11px] text-gray-500">{item.userType}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-[11px] font-medium text-gray-800">
                      <Mail size={12} className="text-gray-400" />
                      {item.email}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-500">
                      <Phone size={12} className="text-gray-400" />
                      {item.phone}
                    </p>
                  </td>

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">{item.against}</td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-semibold text-red-600">
                      <Flag size={12} />
                      {item.category}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <p className="max-w-[240px] text-xs text-gray-700">{item.issue}</p>
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">{item.submitted}</td>

                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.severity === "High"
                          ? "bg-red-50 text-red-600"
                          : item.severity === "Medium"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {item.severity}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.status === "Resolved"
                          ? "bg-green-50 text-green-600"
                          : item.status === "Under Review"
                          ? "bg-blue-50 text-blue-600"
                          : item.status === "In Progress"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <button className="rounded-md border border-gray-200 p-1.5 hover:border-orange-200 hover:text-orange-600">
                       <Link href={`/admin/support/complaints/${complaints.id}`}>
                        <Eye size={14} />
                      </Link>
                      </button>
                      <button className="rounded-md border border-gray-200 p-1.5 text-green-600 hover:bg-green-50">
                        <CheckCircle2 size={13} />
                      </button>
                      <button className="rounded-md border border-gray-200 p-1.5 text-red-500 hover:bg-red-50">
                        <Ban size={13} />
                      </button>
                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-50">
                        <MoreVertical size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Safety Priority</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Complaints related to payment demands or fake jobs should be handled
            as high-risk cases immediately.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Quality Control</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Complaint patterns help identify recruiters that need verification
            review or posting restrictions.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Resolution SLA</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            High-risk complaints should be reviewed within 2 business hours and
            resolved with documented action.
          </p>
        </div>
      </div>
    </div>
  );
}