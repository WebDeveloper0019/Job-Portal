import {
  IndianRupee,
  TrendingUp,
  CreditCard,
  ReceiptText,
  Search,
  Filter,
  Download,
  Eye,
  CalendarDays,
  Crown,
  BadgeCheck,
} from "lucide-react";

const stats = [
  {
    title: "Total Revenue",
    value: "₹8.74L",
    change: "+24.6%",
    icon: IndianRupee,
  },
  {
    title: "Monthly Revenue",
    value: "₹3.42L",
    change: "+18.2%",
    icon: TrendingUp,
  },
  {
    title: "Successful Payments",
    value: "4,412",
    change: "+19.8%",
    icon: CreditCard,
  },
  {
    title: "Paid Invoices",
    value: "4,298",
    change: "+17.1%",
    icon: ReceiptText,
  },
];

const revenueData = [
  {
    month: "June 2026",
    subscriptions: "682",
    premiumRevenue: "₹2,12,540",
    proRevenue: "₹94,327",
    totalRevenue: "₹3,06,867",
    growth: "+18.2%",
  },
  {
    month: "May 2026",
    subscriptions: "594",
    premiumRevenue: "₹1,86,240",
    proRevenue: "₹73,900",
    totalRevenue: "₹2,60,140",
    growth: "+14.4%",
  },
  {
    month: "April 2026",
    subscriptions: "518",
    premiumRevenue: "₹1,48,100",
    proRevenue: "₹62,230",
    totalRevenue: "₹2,10,330",
    growth: "+12.1%",
  },
  {
    month: "March 2026",
    subscriptions: "472",
    premiumRevenue: "₹1,29,400",
    proRevenue: "₹58,100",
    totalRevenue: "₹1,87,500",
    growth: "+10.8%",
  },
];

export default function RevenueReportsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Reports</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">
            Revenue Reports
          </h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Analyze KitchenJobs revenue performance from subscriptions,
            transactions, invoices and premium plan purchases.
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
              Monthly Revenue Performance
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Revenue generated through Premium and Pro subscriptions.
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
                placeholder="Search month..."
                className="rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-xs focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <button className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700">
              <Filter size={14} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase text-gray-500">
                <th className="px-3 py-3">Month</th>
                <th className="px-3 py-3">Subscriptions</th>
                <th className="px-3 py-3">Premium Revenue</th>
                <th className="px-3 py-3">Pro Revenue</th>
                <th className="px-3 py-3">Total Revenue</th>
                <th className="px-3 py-3">Growth</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {revenueData.map((item) => (
                <tr
                  key={item.month}
                  className="border-b border-gray-100 hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <CalendarDays size={14} className="text-orange-500" />
                      <span className="font-medium">{item.month}</span>
                    </div>
                  </td>

                  <td className="px-3 py-3">{item.subscriptions}</td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold text-orange-600">
                      <Crown size={12} />
                      {item.premiumRevenue}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                      <BadgeCheck size={12} />
                      {item.proRevenue}
                    </span>
                  </td>

                  <td className="px-3 py-3 font-semibold text-gray-900">
                    {item.totalRevenue}
                  </td>

                  <td className="px-3 py-3">
                    <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[10px] font-semibold text-green-600">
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
            Top Revenue Source
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Premium subscriptions contribute approximately 68% of total
            platform revenue.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Subscription Growth
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Paid subscriptions continue to grow month-over-month driven by AI
            Resume Builder and ATS Score features.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Revenue Forecast
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            At the current growth rate, KitchenJobs is projected to exceed ₹40L
            annual recurring revenue.
          </p>
        </div>
      </div>
    </div>
  );
}