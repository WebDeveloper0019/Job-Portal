import {
  Search,
  Filter,
  Download,
  Eye,
  Edit3,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Crown,
  Sparkles,
  IndianRupee,
  Users,
  CalendarDays,
  BriefcaseBusiness,
  FileText,
  BadgeCheck,
} from "lucide-react";

const stats = [
  { title: "Active Plans", value: "3", change: "Free / Pro / Premium", icon: Crown },
  { title: "Paid Users", value: "1,286", change: "+18.4%", icon: Users },
  { title: "Monthly Revenue", value: "₹3.42L", change: "+21.6%", icon: IndianRupee },
  { title: "Yearly Renewals", value: "428", change: "+12.8%", icon: CalendarDays },
];

const plans = [
  {
    name: "Free",
    monthly: "₹0",
    yearly: "₹0",
    users: "8,420",
    applications: "50",
    aiResume: "No",
    atsScore: "No",
    coverLetter: "No",
    priority: "No",
    badge: "No",
    status: "Active",
  },
  {
    name: "Pro",
    monthly: "₹199",
    yearly: "₹1,499",
    users: "924",
    applications: "Unlimited",
    aiResume: "Yes",
    atsScore: "Yes",
    coverLetter: "No",
    priority: "Yes",
    badge: "No",
    status: "Active",
  },
  {
    name: "Premium",
    monthly: "₹499",
    yearly: "₹4,999",
    users: "362",
    applications: "Unlimited",
    aiResume: "Yes",
    atsScore: "Yes",
    coverLetter: "Yes",
    priority: "Yes",
    badge: "Yes",
    status: "Active",
  },
];

export default function AdminPlansPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">
            Plans & Payments
          </p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Plans</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Manage candidate subscription plans, AI resume features, application
            limits, pricing, yearly billing and premium visibility benefits.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <Sparkles size={14} />
            Create Plan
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
              Candidate Plan Management
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Review pricing, feature access, AI tools and usage limits for all
              live candidate plans.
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
                placeholder="Search plans..."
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
          <table className="w-full min-w-[1120px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">Plan</th>
                <th className="px-3 py-3 font-semibold">Pricing</th>
                <th className="px-3 py-3 font-semibold">Users</th>
                <th className="px-3 py-3 font-semibold">Applications</th>
                <th className="px-3 py-3 font-semibold">AI Resume</th>
                <th className="px-3 py-3 font-semibold">ATS Score</th>
                <th className="px-3 py-3 font-semibold">Cover Letter</th>
                <th className="px-3 py-3 font-semibold">Priority</th>
                <th className="px-3 py-3 font-semibold">Badge</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {plans.map((plan) => (
                <tr
                  key={plan.name}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-orange-700">
                        {plan.name === "Premium" ? (
                          <Crown size={18} />
                        ) : plan.name === "Pro" ? (
                          <Sparkles size={18} />
                        ) : (
                          <Users size={18} />
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-gray-900">
                          {plan.name}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          Candidate Plan
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <p className="text-xs font-semibold text-gray-900">
                      {plan.monthly}/month
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {plan.yearly}/year
                    </p>
                  </td>

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">
                    {plan.users}
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                      <BriefcaseBusiness size={12} />
                      {plan.applications}
                    </span>
                  </td>

                  {[
                    plan.aiResume,
                    plan.atsScore,
                    plan.coverLetter,
                    plan.priority,
                    plan.badge,
                  ].map((value, index) => (
                    <td key={index} className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          value === "Yes"
                            ? "bg-green-50 text-green-600"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {value === "Yes" ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}
                        {value}
                      </span>
                    </td>
                  ))}

                  <td className="px-3 py-3">
                    <span className="inline-flex rounded-full bg-green-50 px-2.5 py-0.5 text-[10px] font-semibold text-green-600">
                      {plan.status}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                        <Eye size={13} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-blue-600 transition hover:bg-blue-50">
                        <Edit3 size={13} />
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
          <h3 className="text-sm font-bold text-gray-900">Plan Strategy</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Free plan supports limited applications, while Pro and Premium
            unlock AI resume builder, ATS scoring and unlimited applications.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Premium Advantage</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Premium includes cover letter generator, interview prep AI, career
            guidance AI and verification badge for stronger candidate visibility.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Billing Note</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Yearly pricing should be promoted with savings: Pro at ₹1,499/year
            and Premium at ₹4,999/year.
          </p>
        </div>
      </div>
    </div>
  );
}