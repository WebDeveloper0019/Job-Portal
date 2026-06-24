import {
  Search,
  Filter,
  Download,
  Eye,
  Users,
  UserCheck,
  Building2,
  UserPlus,
  TrendingUp,
  MapPin,
  BriefcaseBusiness,
  Crown,
  BadgeCheck,
} from "lucide-react";

const stats = [
  { title: "Total Users", value: "24,860", change: "+18.4%", icon: Users },
  { title: "Candidates", value: "21,420", change: "+16.8%", icon: UserCheck },
  { title: "Recruiters", value: "3,216", change: "+14.2%", icon: Building2 },
  { title: "New This Month", value: "2,184", change: "+21.6%", icon: UserPlus },
];

const userReports = [
  {
    segment: "Candidates",
    totalUsers: "21,420",
    activeUsers: "15,860",
    newUsers: "1,842",
    topCity: "Delhi",
    topActivity: "Job Applications",
    paidUsers: "1,286",
    growth: "+16.8%",
  },
  {
    segment: "Recruiters",
    totalUsers: "3,216",
    activeUsers: "2,148",
    newUsers: "342",
    topCity: "Mumbai",
    topActivity: "Job Posting",
    paidUsers: "428",
    growth: "+14.2%",
  },
  {
    segment: "Verified Candidates",
    totalUsers: "8,940",
    activeUsers: "6,718",
    newUsers: "684",
    topCity: "Bengaluru",
    topActivity: "Resume Upload",
    paidUsers: "924",
    growth: "+12.5%",
  },
  {
    segment: "Verified Recruiters",
    totalUsers: "2,816",
    activeUsers: "1,964",
    newUsers: "268",
    topCity: "Delhi NCR",
    topActivity: "Candidate Shortlist",
    paidUsers: "362",
    growth: "+15.3%",
  },
];

export default function UserReportsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Reports</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">
            User Reports
          </h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Track KitchenJobs user growth, candidate activity, recruiter
            engagement, verified accounts, paid users and city-wise platform
            performance.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-600">
          <Download size={14} />
          Export Report
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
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
              User Growth & Activity Report
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Compare candidates, recruiters, verified users and paid user
              activity across KitchenJobs.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search user segment..."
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
          <table className="w-full min-w-[1050px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase text-gray-500">
                <th className="px-3 py-3">Segment</th>
                <th className="px-3 py-3">Total Users</th>
                <th className="px-3 py-3">Active Users</th>
                <th className="px-3 py-3">New Users</th>
                <th className="px-3 py-3">Top City</th>
                <th className="px-3 py-3">Top Activity</th>
                <th className="px-3 py-3">Paid Users</th>
                <th className="px-3 py-3">Growth</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {userReports.map((item) => (
                <tr
                  key={item.segment}
                  className="border-b border-gray-100 hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                        {item.segment.includes("Recruiter") ? (
                          <Building2 size={16} />
                        ) : (
                          <Users size={16} />
                        )}
                      </div>

                      <span className="text-xs font-semibold text-gray-900">
                        {item.segment}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">
                    {item.totalUsers}
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">
                    {item.activeUsers}
                  </td>

                  <td className="px-3 py-3">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                      {item.newUsers}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <MapPin size={12} className="text-gray-400" />
                      {item.topCity}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold text-orange-600">
                      <BriefcaseBusiness size={12} />
                      {item.topActivity}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-[10px] font-semibold text-green-600">
                      <Crown size={12} />
                      {item.paidUsers}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-[10px] font-semibold text-green-600">
                      <TrendingUp size={12} />
                      {item.growth}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <button className="rounded-md border border-gray-200 p-1.5 hover:border-orange-200 hover:text-orange-600">
                      <Eye size={13} />
                    </button>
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
            Candidate Growth
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Candidates are growing fastest in Delhi, Mumbai and Bengaluru with
            resume uploads and job applications as key activities.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Recruiter Quality
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Verified recruiters show higher job approval rates and better
            candidate response quality.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Paid User Insight
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Most paid users upgrade for AI resume builder, ATS score and
            priority applications.
          </p>
        </div>
      </div>
    </div>
  );
}