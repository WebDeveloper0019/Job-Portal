import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  BadgeCheck,
  Clock3,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  Building2,
  BriefcaseBusiness,
  CalendarDays,
} from "lucide-react";

const stats = [
  { title: "Total Endorsements", value: "3,842", change: "+18.4%", icon: BadgeCheck },
  { title: "Pending Review", value: "124", change: "+7.2%", icon: Clock3 },
  { title: "Verified", value: "3,511", change: "+16.9%", icon: ShieldCheck },
  { title: "Flagged / Rejected", value: "207", change: "+3.8%", icon: ShieldAlert },
];

const endorsements = [
  {
    candidate: "Rahul Sharma",
    company: "Taj Hotels",
    role: "Sous Chef",
    endorsedBy: "Anjali Verma",
    designation: "HR Manager",
    period: "Jan 2023 - Mar 2025",
    submitted: "2 Hours Ago",
    source: "Verified Employer",
    status: "Pending",
  },
  {
    candidate: "Priya Mehta",
    company: "The Oberoi Group",
    role: "Pastry Chef",
    endorsedBy: "Rakesh Sharma",
    designation: "Executive Chef",
    period: "Jun 2021 - Apr 2024",
    submitted: "Today",
    source: "Company Admin",
    status: "Verified",
  },
  {
    candidate: "Aman Verma",
    company: "Barbeque Nation",
    role: "Commis Chef",
    endorsedBy: "Vikram Singh",
    designation: "Kitchen Manager",
    period: "2022 - 2024",
    submitted: "Yesterday",
    source: "Verified Employer",
    status: "Under Review",
  },
  {
    candidate: "Neha Kapoor",
    company: "Urban Dine Pvt. Ltd.",
    role: "Kitchen Supervisor",
    endorsedBy: "Not Verified",
    designation: "Unverified Contact",
    period: "2020 - 2023",
    submitted: "2 Days Ago",
    source: "Manual Request",
    status: "Rejected",
  },
];

export default function EndorsementsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Verification</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">
            Endorsements
          </h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Review employment endorsements submitted by verified employers to
            validate candidate work history, job roles and experience claims.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <CheckCircle2 size={14} />
            Approve Selected
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon size={18} />
                </div>

                <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-600">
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

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Endorsement Review Queue
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Validate candidate experience against verified employer records
              and company verification status.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search endorsements..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-60"
              />
            </div>

            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-orange-200 hover:text-orange-600">
              <Filter size={14} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">Candidate</th>
                <th className="px-3 py-3 font-semibold">Company</th>
                <th className="px-3 py-3 font-semibold">Job Role</th>
                <th className="px-3 py-3 font-semibold">Endorsed By</th>
                <th className="px-3 py-3 font-semibold">Period</th>
                <th className="px-3 py-3 font-semibold">Source</th>
                <th className="px-3 py-3 font-semibold">Submitted</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {endorsements.map((item) => (
                <tr
                  key={`${item.candidate}-${item.company}`}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 font-bold text-orange-700">
                        {item.candidate.charAt(0)}
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-gray-900">
                          {item.candidate}
                        </p>
                        <p className="inline-flex items-center gap-1 text-[11px] text-gray-500">
                          <UserCheck size={12} />
                          Candidate Profile
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs font-medium text-gray-800">
                      <Building2 size={13} className="text-orange-500" />
                      {item.company}
                    </p>
                    <p className="text-[11px] text-green-600">
                      Company verified
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold text-orange-600">
                      <BriefcaseBusiness size={12} />
                      {item.role}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <p className="text-xs font-medium text-gray-800">
                      {item.endorsedBy}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {item.designation}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <CalendarDays size={12} className="text-gray-400" />
                      {item.period}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                      {item.source}
                    </span>
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">
                    {item.submitted}
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.status === "Verified"
                          ? "bg-green-50 text-green-600"
                          : item.status === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : item.status === "Under Review"
                          ? "bg-blue-50 text-blue-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                        <Eye size={13} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-green-600 transition hover:bg-green-50">
                        <CheckCircle2 size={13} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-red-500 transition hover:bg-red-50">
                        <XCircle size={13} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-500 transition hover:bg-gray-50">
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
          <h3 className="text-sm font-bold text-gray-900">
            Endorsement Accuracy
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            94.2% of endorsements submitted by verified employers were
            successfully validated against company records.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Most Endorsed Role
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Sous Chef remains the most endorsed hospitality role on KitchenJobs.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Fraud Detection
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            17 endorsement requests were flagged due to mismatched company
            records or unverified endorsers.
          </p>
        </div>
      </div>
    </div>
  );
}