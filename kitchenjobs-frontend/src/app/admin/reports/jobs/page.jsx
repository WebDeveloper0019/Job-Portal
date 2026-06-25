import {
  Search,
  Filter,
  Download,
  Eye,
  BriefcaseBusiness,
  Clock3,
  Star,
  Flag,
  TrendingUp,
  MapPin,
  Building2,
  Users,
  CheckCircle2,
} from "lucide-react";

const stats = [
  { title: "Total Jobs", value: "3,842", change: "+16.4%", icon: BriefcaseBusiness },
  { title: "Active Jobs", value: "2,940", change: "+14.8%", icon: CheckCircle2 },
  { title: "Featured Jobs", value: "124", change: "+12.1%", icon: Star },
  { title: "Reported Jobs", value: "37", change: "-4.5%", icon: Flag },
];

const jobReports = [
  {
    category: "Chef Jobs",
    totalJobs: "1,284",
    activeJobs: "986",
    applications: "8,420",
    topCity: "Delhi",
    topCompany: "Taj Hotels",
    avgSalary: "₹42k",
    conversion: "28.4%",
    growth: "+18.2%",
  },
  {
    category: "Commis Chef Jobs",
    totalJobs: "842",
    activeJobs: "618",
    applications: "5,126",
    topCity: "Mumbai",
    topCompany: "The Oberoi Group",
    avgSalary: "₹24k",
    conversion: "21.8%",
    growth: "+14.6%",
  },
  {
    category: "Bakery Jobs",
    totalJobs: "426",
    activeJobs: "342",
    applications: "2,184",
    topCity: "Bengaluru",
    topCompany: "Urban Bakehouse",
    avgSalary: "₹31k",
    conversion: "19.7%",
    growth: "+12.4%",
  },
  {
    category: "Kitchen Helper Jobs",
    totalJobs: "612",
    activeJobs: "486",
    applications: "3,742",
    topCity: "Jaipur",
    topCompany: "Spice Villa",
    avgSalary: "₹18k",
    conversion: "17.2%",
    growth: "+9.8%",
  },
];

export default function JobReportsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Reports</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">
            Job Reports
          </h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Track KitchenJobs job performance, active listings, applications,
            featured jobs, reported jobs, city demand and hiring conversion.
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

                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    item.change.startsWith("-")
                      ? "bg-red-50 text-red-600"
                      : "bg-green-50 text-green-600"
                  }`}
                >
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
              Job Category Performance
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Compare job categories by applications, active jobs, salary range
              and hiring conversion.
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
                placeholder="Search job category..."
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
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Total Jobs</th>
                <th className="px-3 py-3">Active Jobs</th>
                <th className="px-3 py-3">Applications</th>
                <th className="px-3 py-3">Top City</th>
                <th className="px-3 py-3">Top Company</th>
                <th className="px-3 py-3">Avg Salary</th>
                <th className="px-3 py-3">Conversion</th>
                <th className="px-3 py-3">Growth</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {jobReports.map((item) => (
                <tr
                  key={item.category}
                  className="border-b border-gray-100 hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                        <BriefcaseBusiness size={16} />
                      </div>

                      <span className="text-xs font-semibold text-gray-900">
                        {item.category}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">
                    {item.totalJobs}
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">
                    {item.activeJobs}
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                      <Users size={12} />
                      {item.applications}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <MapPin size={12} className="text-gray-400" />
                      {item.topCity}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <Building2 size={12} className="text-gray-400" />
                      {item.topCompany}
                    </p>
                  </td>

                  <td className="px-3 py-3 text-xs font-semibold text-gray-900">
                    {item.avgSalary}
                  </td>

                  <td className="px-3 py-3">
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold text-orange-600">
                      {item.conversion}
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
          <h3 className="text-sm font-bold text-gray-900">Top Job Demand</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Chef and Commis Chef roles generate the highest application volume
            across Delhi, Mumbai and Bengaluru.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Featured Job Impact
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Featured jobs receive stronger visibility and higher application
            conversion than standard listings.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Moderation Insight
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Reported jobs are decreasing as recruiter verification and document
            checks improve listing quality.
          </p>
        </div>
      </div>
    </div>
  );
}