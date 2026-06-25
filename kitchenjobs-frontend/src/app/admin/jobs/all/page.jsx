import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  BriefcaseBusiness,
  Clock3,
  Star,
  Flag,
  Plus,
  MapPin,
} from "lucide-react";
import Link from "next/link";

const stats = [
  {
    title: "Total Jobs",
    value: "3,842",
    change: "+16.4%",
    icon: BriefcaseBusiness,
  },
  {
    title: "Pending Jobs",
    value: "286",
    change: "+8.2%",
    icon: Clock3,
  },
  {
    title: "Featured Jobs",
    value: "124",
    change: "+12.1%",
    icon: Star,
  },
  {
    title: "Reported Jobs",
    value: "37",
    change: "-4.5%",
    icon: Flag,
  },
];

const jobs = [
  {
    title: "Head Chef",
    company: "The Grand Kitchen",
    location: "Delhi",
    type: "Full Time",
    salary: "₹45k - ₹70k",
    applications: "248",
    posted: "Today",
    status: "Active",
  },
  {
    title: "Commis Chef",
    company: "Taj Hotels",
    location: "Mumbai",
    type: "Full Time",
    salary: "₹18k - ₹28k",
    applications: "134",
    posted: "Yesterday",
    status: "Pending",
  },
  {
    title: "Pastry Chef",
    company: "Urban Bakehouse",
    location: "Bengaluru",
    type: "Part Time",
    salary: "₹25k - ₹40k",
    applications: "96",
    posted: "2 Days Ago",
    status: "Featured",
  },
  {
    title: "Kitchen Supervisor",
    company: "Spice Villa",
    location: "Jaipur",
    type: "Full Time",
    salary: "₹30k - ₹45k",
    applications: "61",
    posted: "5 Days Ago",
    status: "Reported",
  },
];

export default function AdminAllJobsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-medium text-orange-600">Jobs</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Job Management
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            Manage all job posts, approval requests, featured listings,
            reported jobs, employer activity and application performance from
            one professional admin view.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={16} />
            Export
          </button>

          <button className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <Plus size={16} />
            Add Job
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

                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    item.change.startsWith("-")
                      ? "bg-red-50 text-red-600"
                      : "bg-green-50 text-green-600"
                  }`}
                >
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
            <h2 className="text-lg font-bold text-gray-900">Jobs Database</h2>
            <p className="mt-1 text-sm text-gray-500">
              Review job posts and take quick approval, feature or moderation
              actions.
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
                placeholder="Search jobs..."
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
          <table className="w-full min-w-[1050px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-4 font-semibold">Job</th>
                <th className="px-4 py-4 font-semibold">Company</th>
                <th className="px-4 py-4 font-semibold">Location</th>
                <th className="px-4 py-4 font-semibold">Type</th>
                <th className="px-4 py-4 font-semibold">Salary</th>
                <th className="px-4 py-4 font-semibold">Applications</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {jobs.map((job) => (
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
                          Posted {job.posted}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-sm font-medium text-gray-800">
                    {job.company}
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1 text-sm text-gray-700">
                      <MapPin size={15} className="text-gray-400" />
                      {job.location}
                    </div>
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {job.type}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {job.salary}
                  </td>

                  <td className="px-4 py-4 text-sm font-semibold text-gray-800">
                    {job.applications}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        job.status === "Active"
                          ? "bg-green-50 text-green-600"
                          : job.status === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : job.status === "Featured"
                          ? "bg-blue-50 text-blue-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                        
                        <Link href={`/admin/jobs/all/${job.id}`}><Eye size={16} /></Link>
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
          <h3 className="text-base font-bold text-gray-900">
            Approval Queue
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            286 jobs are waiting for admin review before going live.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Featured Revenue
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Featured job listings generated ₹1.84L revenue this month.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Moderation Alerts
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            37 reported jobs need verification for salary, company or content
            issues.
          </p>
        </div>
      </div>
    </div>
  );
}