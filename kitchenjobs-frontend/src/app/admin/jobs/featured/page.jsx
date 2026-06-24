import {
  Search,
  Filter,
  Download,
  Eye,
  MoreVertical,
  Star,
  TrendingUp,
  IndianRupee,
  CalendarClock,
  BriefcaseBusiness,
  MapPin,
  PauseCircle,
  XCircle,
} from "lucide-react";

const stats = [
  {
    title: "Featured Jobs",
    value: "124",
    change: "+12.1%",
    icon: Star,
  },
  {
    title: "Featured Revenue",
    value: "₹1.84L",
    change: "+18.6%",
    icon: IndianRupee,
  },
  {
    title: "Avg. Applications",
    value: "86/job",
    change: "+9.4%",
    icon: TrendingUp,
  },
  {
    title: "Expiring Soon",
    value: "17",
    change: "Next 3 Days",
    icon: CalendarClock,
  },
];

const featuredJobs = [
  {
    title: "Executive Chef",
    company: "Taj Hotels",
    recruiter: "Rahul Mehta",
    location: "Delhi",
    package: "Premium Boost",
    price: "₹2,999",
    applications: "342",
    views: "4,820",
    startDate: "20 Jun 2026",
    expiryDate: "30 Jun 2026",
    status: "Live",
  },
  {
    title: "Sous Chef",
    company: "The Oberoi",
    recruiter: "Priya Sharma",
    location: "Mumbai",
    package: "Top Listing",
    price: "₹1,499",
    applications: "214",
    views: "3,180",
    startDate: "18 Jun 2026",
    expiryDate: "28 Jun 2026",
    status: "Live",
  },
  {
    title: "Pastry Chef",
    company: "Urban Bakehouse",
    recruiter: "Aman Verma",
    location: "Bengaluru",
    package: "Homepage Featured",
    price: "₹3,999",
    applications: "128",
    views: "2,640",
    startDate: "15 Jun 2026",
    expiryDate: "25 Jun 2026",
    status: "Expiring Soon",
  },
  {
    title: "Kitchen Manager",
    company: "Spice Villa",
    recruiter: "Neha Kapoor",
    location: "Jaipur",
    package: "Premium Boost",
    price: "₹2,999",
    applications: "96",
    views: "1,940",
    startDate: "12 Jun 2026",
    expiryDate: "22 Jun 2026",
    status: "Paused",
  },
];

export default function AdminFeaturedJobsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-medium text-orange-600">Jobs</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Featured Jobs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            Manage paid featured job listings, promotion packages, visibility
            performance, expiry dates, revenue tracking and recruiter campaign
            activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={16} />
            Export
          </button>

          <button className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <Star size={16} />
            Add Featured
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
              Featured Job Campaigns
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Track promoted job visibility, paid package status, applications,
              views and campaign expiry.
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
                placeholder="Search featured jobs..."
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
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-4 font-semibold">Job</th>
                <th className="px-4 py-4 font-semibold">Company</th>
                <th className="px-4 py-4 font-semibold">Package</th>
                <th className="px-4 py-4 font-semibold">Revenue</th>
                <th className="px-4 py-4 font-semibold">Applications</th>
                <th className="px-4 py-4 font-semibold">Views</th>
                <th className="px-4 py-4 font-semibold">Duration</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {featuredJobs.map((job) => (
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
                        <p className="flex items-center gap-1 text-sm text-gray-500">
                          <MapPin size={14} />
                          {job.location}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-gray-800">
                      {job.company}
                    </p>
                    <p className="text-sm text-gray-500">{job.recruiter}</p>
                  </td>

                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-600">
                      <Star size={13} />
                      {job.package}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-sm font-semibold text-gray-900">
                    {job.price}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {job.applications}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {job.views}
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-gray-800">
                      {job.startDate}
                    </p>
                    <p className="text-sm text-gray-500">
                      Exp: {job.expiryDate}
                    </p>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        job.status === "Live"
                          ? "bg-green-50 text-green-600"
                          : job.status === "Expiring Soon"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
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

                      <button className="rounded-lg border border-gray-200 p-2 text-yellow-600 transition hover:bg-yellow-50">
                        <PauseCircle size={16} />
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
            Revenue Performance
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Featured listings generated ₹1.84L this month from premium boosts,
            top listings and homepage placements.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Visibility Growth
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Featured jobs received 3.6x more views and 2.1x more applications
            compared to normal job listings.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Expiry Reminder
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            17 featured campaigns will expire within the next 3 days. Notify
            recruiters for renewal opportunities.
          </p>
        </div>
      </div>
    </div>
  );
}