import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Users,
  UserCheck,
  FileText,
  BriefcaseBusiness,
} from "lucide-react";
import Link from "next/link";

const stats = [
  {
    title: "Total Candidates",
    value: "12,480",
    change: "+18.2%",
    icon: Users,
  },
  {
    title: "Verified Candidates",
    value: "8,940",
    change: "+12.5%",
    icon: UserCheck,
  },
  {
    title: "Resume Uploaded",
    value: "9,326",
    change: "+9.8%",
    icon: FileText,
  },
  {
    title: "Open To Work",
    value: "6,218",
    change: "+15.1%",
    icon: BriefcaseBusiness,
  },
];

const candidates = [
  {
    name: "Rahul Sharma",
    role: "Senior Chef",
    email: "rahul.sharma@example.com",
    phone: "+91 98765 43210",
    city: "Delhi",
    experience: "6 Years",
    skills: "Indian Cuisine, Tandoor",
    status: "Verified",
    profile: "92%",
  },
  {
    name: "Priya Mehta",
    role: "Pastry Chef",
    email: "priya.mehta@example.com",
    phone: "+91 98765 11223",
    city: "Mumbai",
    experience: "4 Years",
    skills: "Bakery, Desserts",
    status: "Pending",
    profile: "76%",
  },
  {
    name: "Aman Verma",
    role: "Commis Chef",
    email: "aman.verma@example.com",
    phone: "+91 99887 76655",
    city: "Bengaluru",
    experience: "2 Years",
    skills: "Continental, Prep",
    status: "Verified",
    profile: "84%",
  },
  {
    name: "Neha Kapoor",
    role: "Kitchen Supervisor",
    email: "neha.kapoor@example.com",
    phone: "+91 91234 56780",
    city: "Jaipur",
    experience: "7 Years",
    skills: "Operations, Team Handling",
    status: "Blocked",
    profile: "68%",
  },
];

export default function AdminCandidatesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-medium text-orange-600">User Management</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Candidates
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            Manage candidate profiles, verification status, resumes, skills,
            experience and hiring activity from one professional admin view.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={16} />
            Export
          </button>
          <button className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <UserCheck size={16} />
            Verify Selected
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
              Candidate Database
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Review candidate details and take quick admin actions.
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
                placeholder="Search candidates..."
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
          <table className="w-full min-w-[1000px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-4 font-semibold">Candidate</th>
                <th className="px-4 py-4 font-semibold">Contact</th>
                <th className="px-4 py-4 font-semibold">Location</th>
                <th className="px-4 py-4 font-semibold">Experience</th>
                <th className="px-4 py-4 font-semibold">Skills</th>
                <th className="px-4 py-4 font-semibold">Profile</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {candidates.map((candidate) => (
                <tr
                  key={candidate.email}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 font-bold text-orange-700">
                        {candidate.name.charAt(0)}
                      </div>
                      <div>
                       <Link
  href={`/admin/users/candidates/${candidate.id}`}
  className="font-semibold text-gray-900 hover:text-orange-600"
>
  {candidate.name}
</Link>
                        <p className="text-sm text-gray-500">
                          {candidate.role}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-gray-800">
                      {candidate.email}
                    </p>
                    <p className="text-sm text-gray-500">{candidate.phone}</p>
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {candidate.city}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {candidate.experience}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {candidate.skills}
                  </td>

                  <td className="px-4 py-4">
                    <div className="w-28">
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-gray-500">Complete</span>
                        <span className="font-semibold text-gray-800">
                          {candidate.profile}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100">
                        <div
                          className="h-2 rounded-full bg-orange-500"
                          style={{ width: candidate.profile }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        candidate.status === "Verified"
                          ? "bg-green-50 text-green-600"
                          : candidate.status === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {candidate.status}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                       <Link
  href={`/admin/users/candidates/${candidate.id}`}
  className="rounded-md border border-gray-200 p-1.5 text-gray-600 hover:border-orange-200 hover:text-orange-600"
>
  <Eye size={13} />
</Link>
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
            Pending Review
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            246 candidate profiles need admin verification.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Resume Quality
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            78% candidates have uploaded complete resumes.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Hiring Activity
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            1,284 candidates applied for jobs this month.
          </p>
        </div>
      </div>
    </div>
  );
}