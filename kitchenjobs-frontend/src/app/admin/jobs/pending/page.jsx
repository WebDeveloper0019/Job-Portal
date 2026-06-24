import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Clock3,
  BriefcaseBusiness,
  ShieldCheck,
  AlertTriangle,
  MapPin,
} from "lucide-react";

const stats = [
  { title: "Pending Approval", value: "286", change: "+12.4%", icon: Clock3 },
  { title: "Submitted Today", value: "42", change: "+8.1%", icon: BriefcaseBusiness },
  { title: "Verified Companies", value: "198", change: "+15.3%", icon: ShieldCheck },
  { title: "High Priority", value: "18", change: "+4.2%", icon: AlertTriangle },
];

const pendingJobs = [
  {
    title: "Sous Chef",
    company: "Taj Hotels",
    recruiter: "Rahul Mehta",
    location: "Delhi",
    salary: "₹35k - ₹50k",
    submitted: "2 Hours Ago",
    verification: "Verified",
    priority: "High",
  },
  {
    title: "Pastry Chef",
    company: "The Oberoi",
    recruiter: "Priya Sharma",
    location: "Mumbai",
    salary: "₹30k - ₹45k",
    submitted: "5 Hours Ago",
    verification: "Pending",
    priority: "Medium",
  },
  {
    title: "Commis Chef",
    company: "Barbeque Nation",
    recruiter: "Aman Verma",
    location: "Bengaluru",
    salary: "₹18k - ₹25k",
    submitted: "Yesterday",
    verification: "Verified",
    priority: "Normal",
  },
  {
    title: "Kitchen Supervisor",
    company: "Spice Villa",
    recruiter: "Neha Kapoor",
    location: "Jaipur",
    salary: "₹28k - ₹42k",
    submitted: "1 Day Ago",
    verification: "Rejected",
    priority: "High",
  },
];

export default function AdminPendingJobsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-medium text-orange-600">Jobs</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Pending Jobs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            Review employer job submissions, verify company details, approve
            quality listings and reject jobs that do not follow platform
            policies.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={16} />
            Export
          </button>

          <button className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <CheckCircle2 size={16} />
            Approve Selected
          </button>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <Icon size={22} />
                </div>

                <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-600">
                  {item.change}
                </span>
              </div>

              <p className="mt-5 text-sm font-medium text-gray-500">
                {item.title}
              </p>

              <h3 className="mt-1 text-2xl font-bold text-gray-900">
                {item.value}
              </h3>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Pending Approval Queue
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Check salary, job details, company verification and recruiter
              authenticity before publishing.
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
                placeholder="Search pending jobs..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-72"
              />
            </div>

            <button className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-orange-200 hover:text-orange-600">
              <Filter size={16} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-4 font-semibold">Job</th>
                <th className="px-4 py-4 font-semibold">Company</th>
                <th className="px-4 py-4 font-semibold">Recruiter</th>
                <th className="px-4 py-4 font-semibold">Location</th>
                <th className="px-4 py-4 font-semibold">Salary</th>
                <th className="px-4 py-4 font-semibold">Submitted</th>
                <th className="px-4 py-4 font-semibold">Verification</th>
                <th className="px-4 py-4 font-semibold">Priority</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {pendingJobs.map((job) => (
                <tr
                  key={`${job.title}-${job.company}`}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-orange-700">
                        <BriefcaseBusiness size={20} />
                      </div>

                      <div>
                        <p className="font-semibold text-gray-900">
                          {job.title}
                        </p>
                        <p className="text-sm text-gray-500">
                          Awaiting admin review
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-sm font-medium text-gray-800">
                    {job.company}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {job.recruiter}
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1 text-sm text-gray-700">
                      <MapPin size={15} className="text-gray-400" />
                      {job.location}
                    </div>
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {job.salary}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {job.submitted}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        job.verification === "Verified"
                          ? "bg-green-50 text-green-600"
                          : job.verification === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {job.verification}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        job.priority === "High"
                          ? "bg-red-50 text-red-600"
                          : job.priority === "Medium"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {job.priority}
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
          <h3 className="text-base font-bold text-gray-900">Approval Queue</h3>
          <p className="mt-2 text-sm text-gray-500">
            286 jobs are currently waiting for admin review before publishing.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Fastest Reviewer
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Anjali Sharma approved 48 jobs today with an average review time of
            2.4 hours.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">Rejected Jobs</h3>
          <p className="mt-2 text-sm text-gray-500">
            32 jobs were rejected this week because of duplicate, incomplete or
            policy-violating job details.
          </p>
        </div>
      </div>
    </div>
  );
}