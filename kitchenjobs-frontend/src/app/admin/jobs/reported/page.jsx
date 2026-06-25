import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Flag,
  AlertTriangle,
  ShieldAlert,
  BriefcaseBusiness,
  MapPin,
  Ban,
} from "lucide-react";

const stats = [
  { title: "Reported Jobs", value: "37", change: "+6.8%", icon: Flag },
  { title: "High Risk Reports", value: "9", change: "+2", icon: ShieldAlert },
  { title: "Resolved Reports", value: "128", change: "+14.2%", icon: CheckCircle2 },
  { title: "Policy Violations", value: "21", change: "+4.5%", icon: AlertTriangle },
];

const reportedJobs = [
  {
    title: "Head Chef",
    company: "Royal Kitchen",
    recruiter: "Rahul Mehta",
    location: "Delhi",
    reason: "Misleading Salary",
    reports: "8",
    reportedBy: "Candidates",
    lastReported: "1 Hour Ago",
    severity: "High",
    status: "Under Review",
  },
  {
    title: "Commis Chef",
    company: "Urban Dine",
    recruiter: "Priya Sharma",
    location: "Mumbai",
    reason: "Fake Company Details",
    reports: "5",
    reportedBy: "Candidate + Admin",
    lastReported: "4 Hours Ago",
    severity: "High",
    status: "Action Required",
  },
  {
    title: "Kitchen Helper",
    company: "Food Express",
    recruiter: "Aman Verma",
    location: "Bengaluru",
    reason: "Incorrect Job Location",
    reports: "3",
    reportedBy: "Candidates",
    lastReported: "Yesterday",
    severity: "Medium",
    status: "Under Review",
  },
  {
    title: "Pastry Chef",
    company: "Bake House",
    recruiter: "Neha Kapoor",
    location: "Jaipur",
    reason: "Duplicate Listing",
    reports: "2",
    reportedBy: "System",
    lastReported: "2 Days Ago",
    severity: "Low",
    status: "Resolved",
  },
];

export default function AdminReportedJobsPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Jobs</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">
            Reported Jobs
          </h1>
          <p className="mt-2 max-w-2xl text-xs text-gray-500">
            Review job reports submitted by candidates, admins and system checks.
            Investigate misleading salary, fake company details, duplicate posts
            and policy violations before taking action.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>

          <button className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <ShieldAlert size={14} />
            Review High Risk
          </button>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <Icon size={22} />
                </div>

                <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-600">
                  {item.change}
                </span>
              </div>

              <p className="mt-4 text-xs font-medium text-gray-500">
                {item.title}
              </p>

              <h3 className="mt-1 text-xl font-bold text-gray-900">
                {item.value}
              </h3>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Reported Job Queue
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Investigate reports, verify job authenticity and resolve harmful
              or incorrect job listings.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search reported jobs..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-xs outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-72"
              />
            </div>

            <button className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 transition hover:border-orange-200 hover:text-orange-600">
              <Filter size={16} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-4 font-semibold">Job</th>
                <th className="px-4 py-4 font-semibold">Company</th>
                <th className="px-4 py-4 font-semibold">Report Reason</th>
                <th className="px-4 py-4 font-semibold">Reports</th>
                <th className="px-4 py-4 font-semibold">Reported By</th>
                <th className="px-4 py-4 font-semibold">Last Reported</th>
                <th className="px-4 py-4 font-semibold">Severity</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {reportedJobs.map((job) => (
                <tr
                  key={`${job.title}-${job.company}`}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-red-50 to-orange-100 text-red-600">
                        <BriefcaseBusiness size={20} />
                      </div>

                      <div>
                        <p className="font-semibold text-gray-900">
                          {job.title}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-gray-500">
                          <MapPin size={14} />
                          {job.location}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-xs font-medium text-gray-800">
                      {job.company}
                    </p>
                    <p className="text-xs text-gray-500">{job.recruiter}</p>
                  </td>

                  <td className="px-4 py-4 text-xs font-medium text-gray-800">
                    {job.reason}
                  </td>

                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                      <Flag size={13} />
                      {job.reports}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-xs text-gray-700">
                    {job.reportedBy}
                  </td>

                  <td className="px-4 py-4 text-xs text-gray-700">
                    {job.lastReported}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        job.severity === "High"
                          ? "bg-red-50 text-red-600"
                          : job.severity === "Medium"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {job.severity}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        job.status === "Resolved"
                          ? "bg-green-50 text-green-600"
                          : job.status === "Action Required"
                          ? "bg-red-50 text-red-600"
                          : "bg-yellow-50 text-yellow-600"
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                        <Eye size={16} />
                      </button>

                      <button className="rounded-lg border border-gray-200 p-2 text-green-600 transition hover:bg-green-50">
                        <CheckCircle2 size={16} />
                      </button>

                      <button className="rounded-lg border border-gray-200 p-2 text-red-500 transition hover:bg-red-50">
                        <Ban size={16} />
                      </button>

                      <button className="rounded-lg border border-gray-200 p-2 text-red-500 transition hover:bg-red-50">
                        <XCircle size={16} />
                      </button>

                      <button className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-50">
                        <MoreVertical size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            High Risk Reports
          </h3>
          <p className="mt-2 text-xs text-gray-500">
            9 reported jobs need urgent review due to fake company, payment
            demand, misleading salary or suspicious recruiter activity.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Resolution Summary
          </h3>
          <p className="mt-2 text-xs text-gray-500">
            128 reports were resolved this month after admin review, recruiter
            verification and content correction.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Common Report Reason
          </h3>
          <p className="mt-2 text-xs text-gray-500">
            Misleading salary and incorrect company details are the most common
            reasons candidates report job listings.
          </p>
        </div>
      </div>
    </div>
  );
}