import Link from "next/link";

const jobs = [
  {
    id: "3175075",
    title: "Sales Executive",
    status: "Active",
    views: "13,725",
    applications: 93,
    date: "09 Jun 2026",
    expires: "09 Jul 2026",
    type: "Job",
  },
  {
    id: "3175076",
    title: "Junior Search Engine Optimization Specialist",
    status: "Draft",
    views: "-",
    applications: 0,
    date: "",
    expires: "-",
    type: "Job",
  },
  {
    id: "3175077",
    title: "Social Media Marketing Specialist",
    status: "Closed",
    views: "13,724",
    applications: 162,
    date: "25 Mar 2026",
    expires: "25 Apr 2026",
    type: "Internship",
  },
];

const stats = [
  { label: "Total Job Posts", value: 12 },
  { label: "Active", value: 4 },
  { label: "Draft", value: 2 },
  { label: "Closed", value: 6 },
  { label: "Applications", value: 349 },
];

const statusStyles = {
  Active: "bg-green-50 text-green-700",
  Draft: "bg-yellow-50 text-yellow-700",
  Closed: "bg-gray-100 text-gray-600",
};

export default function RecruiterDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Welcome, Recruiter
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your job posts, applications, and hiring activity.
        </p>
      </div>

      <div className="rounded-lg border border-red-100 bg-red-50 p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              No Job Posting requirement left
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Buy again to continue hiring and posting more jobs.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button className="rounded-md border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600">
              Buy again
            </button>
            <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white">
              View details
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-gray-900">
            You are eligible for posting a Free Job
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Start without any charges and upgrade later.
          </p>
          <button className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white">
            Post a free job
          </button>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">
              Recent Activity
            </h2>
            <span className="text-xs font-medium text-blue-600">View all</span>
          </div>
          <p className="mt-3 text-sm text-gray-600">
            35 new applications received for Sales Executive.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-gray-200 bg-white p-4"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-gray-200 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Job Posts</h2>
            <p className="mt-1 text-sm text-gray-500">
              Click any job post to open its inner dashboard.
            </p>
          </div>

          <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white">
            Create Job Post
          </button>
        </div>

        <div className="flex flex-col gap-4 border-b border-gray-200 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-6 text-sm font-medium">
            <button className="border-b-2 border-blue-600 pb-2 text-blue-600">
              Jobs
            </button>
            <button className="pb-2 text-gray-500">Internships</button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              placeholder="Search job posts"
              className="h-10 rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-blue-500"
            />

            <select className="h-10 rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-blue-500">
              <option>All Status</option>
              <option>Active</option>
              <option>Draft</option>
              <option>Closed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-6 py-4">Job Title</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Total Views</th>
                <th className="px-6 py-4">Applications</th>
                <th className="px-6 py-4">Posted Date</th>
                <th className="px-6 py-4">Closing Date</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-gray-50">
                  <td className="px-6 py-5">
                    <Link
                      href={`/recruiter/dashboard/${job.id}`}
                      className="font-medium text-gray-900 hover:text-blue-600"
                    >
                      {job.title}
                    </Link>
                    <p className="mt-1 text-xs text-gray-500">{job.type}</p>
                  </td>

                  <td className="px-6 py-5">
                    <span
                      className={`rounded-full px-4 py-1 text-xs font-medium ${
                        statusStyles[job.status]
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>

                  <td className="px-6 py-5 text-gray-600">{job.views}</td>

                  <td className="px-6 py-5 font-medium text-gray-900">
                    {job.applications}
                  </td>

                  <td className="px-6 py-5 text-gray-600">
                    {job.date || "-"}
                  </td>

                  <td className="px-6 py-5 text-gray-600">{job.expires}</td>

                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/recruiter/dashboard/${job.id}`}
                        className={`rounded-md px-4 py-2 text-sm font-medium text-white ${
                          job.status === "Closed"
                            ? "bg-gray-400"
                            : "bg-blue-600"
                        }`}
                      >
                        {job.status === "Draft"
                          ? "Review and post"
                          : `View applications (${job.applications})`}
                      </Link>

                      <button className="text-xl leading-none text-gray-400">
                        ⋮
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}