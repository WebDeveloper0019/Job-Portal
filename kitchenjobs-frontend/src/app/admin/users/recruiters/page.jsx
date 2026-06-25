import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Building2,
  BriefcaseBusiness,
  ShieldCheck,
  CreditCard,
} from "lucide-react";

import Link from "next/link";

const stats = [
  {
    title: "Total Recruiters",
    value: "2,846",
    change: "+14.8%",
    icon: Building2,
  },
  {
    title: "Verified Companies",
    value: "1,972",
    change: "+10.4%",
    icon: ShieldCheck,
  },
  {
    title: "Active Job Posts",
    value: "5,428",
    change: "+21.6%",
    icon: BriefcaseBusiness,
  },
  {
    title: "Paid Recruiters",
    value: "684",
    change: "+8.7%",
    icon: CreditCard,
  },
];

const recruiters = [
  {
    company: "The Imperial Kitchen",
    contact: "Amit Malhotra",
    email: "amit@imperialkitchen.com",
    phone: "+91 98765 43210",
    city: "Delhi",
    industry: "Fine Dining",
    jobs: 18,
    plan: "Professional",
    status: "Verified",
    documents: "Approved",
  },
  {
    company: "Urban Tandoor Hospitality",
    contact: "Priya Kapoor",
    email: "hr@urbantandoor.in",
    phone: "+91 91234 56780",
    city: "Mumbai",
    industry: "Restaurant Chain",
    jobs: 11,
    plan: "Growth",
    status: "Pending",
    documents: "Under Review",
  },
  {
    company: "Blue Apron Hotels",
    contact: "Rohit Mehra",
    email: "talent@blueapronhotels.com",
    phone: "+91 99887 76655",
    city: "Bengaluru",
    industry: "Hotel",
    jobs: 26,
    plan: "Enterprise",
    status: "Verified",
    documents: "Approved",
  },
  {
    company: "Bakehouse Studio",
    contact: "Sneha Arora",
    email: "careers@bakehouse.in",
    phone: "+91 90123 45678",
    city: "Jaipur",
    industry: "Bakery",
    jobs: 4,
    plan: "Starter",
    status: "Suspended",
    documents: "Rejected",
  },
];

export default function AdminRecruitersPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-medium text-orange-600">
            User Management
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Recruiters
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            Manage recruiter accounts, company verification, hiring activity,
            job posting access, subscriptions and trust signals from one admin
            view.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={16} />
            Export
          </button>

          <button className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <CheckCircle2 size={16} />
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
              Recruiter Database
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Review company details, verification status and recruiter access.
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
                placeholder="Search recruiters..."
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
                <th className="px-4 py-4 font-semibold">Company</th>
                <th className="px-4 py-4 font-semibold">Contact</th>
                <th className="px-4 py-4 font-semibold">Location</th>
                <th className="px-4 py-4 font-semibold">Industry</th>
                <th className="px-4 py-4 font-semibold">Jobs</th>
                <th className="px-4 py-4 font-semibold">Plan</th>
                <th className="px-4 py-4 font-semibold">Documents</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            {/* <tbody>
              {recruiters.map((recruiter) => (
                <tr
                  key={recruiter.email}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 font-bold text-orange-700">
                        {recruiter.company.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {recruiter.company}
                        </p>
                        <p className="text-sm text-gray-500">
                          {recruiter.industry}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-gray-800">
                      {recruiter.contact}
                    </p>
                    <p className="text-sm text-gray-500">{recruiter.email}</p>
                    <p className="text-sm text-gray-500">{recruiter.phone}</p>
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {recruiter.city}
                  </td>

                  <td className="px-4 py-4 text-sm text-gray-700">
                    {recruiter.industry}
                  </td>

                  <td className="px-4 py-4 text-sm font-semibold text-gray-900">
                    {recruiter.jobs}
                  </td>

                  <td className="px-4 py-4">
                    <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                      {recruiter.plan}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        recruiter.documents === "Approved"
                          ? "bg-green-50 text-green-600"
                          : recruiter.documents === "Under Review"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {recruiter.documents}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        recruiter.status === "Verified"
                          ? "bg-green-50 text-green-600"
                          : recruiter.status === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {recruiter.status}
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
            </tbody> */}


             <tbody>
  {recruiters.map((recruiter) => (
    <tr
      key={recruiter.email}
      className="border-b border-gray-100 transition hover:bg-orange-50/40"
    >
      <td className="px-3 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-sm font-bold text-orange-700">
            {recruiter.company.charAt(0)}
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-900">
              {recruiter.company}
            </p>

            <p className="text-xs text-gray-500">
              {recruiter.industry}
            </p>
          </div>
        </div>
      </td>

      <td className="px-3 py-3">
        <p className="text-sm font-medium text-gray-800">
          {recruiter.contact}
        </p>

        <p className="text-xs text-gray-500">
          {recruiter.email}
        </p>

        <p className="text-xs text-gray-500">
          {recruiter.phone}
        </p>
      </td>

      <td className="px-3 py-3 text-xs text-gray-700">
        {recruiter.city}
      </td>

      <td className="px-3 py-3 text-xs text-gray-700">
        {recruiter.industry}
      </td>

      <td className="px-3 py-3 text-xs font-semibold text-gray-900">
        {recruiter.jobs}
      </td>

      <td className="px-3 py-3">
        <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600">
          {recruiter.plan}
        </span>
      </td>

      <td className="px-3 py-3">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            recruiter.documents === "Approved"
              ? "bg-green-50 text-green-600"
              : recruiter.documents === "Under Review"
              ? "bg-yellow-50 text-yellow-600"
              : "bg-red-50 text-red-600"
          }`}
        >
          {recruiter.documents}
        </span>
      </td>

      <td className="px-3 py-3">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            recruiter.status === "Verified"
              ? "bg-green-50 text-green-600"
              : recruiter.status === "Pending"
              ? "bg-yellow-50 text-yellow-600"
              : "bg-red-50 text-red-600"
          }`}
        >
          {recruiter.status}
        </span>
      </td>

      <td className="px-3 py-3">
        <div className="flex items-center gap-1">
          <button className="rounded-md border border-gray-200 p-1.5 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
            
            <Link href={`/admin/users/recruiters/${recruiter.id}`}>
  <Eye size={14} />
</Link>
             {/* <Eye size={14} /> */}
          </button>

          <button className="rounded-md border border-gray-200 p-1.5 text-green-600 transition hover:bg-green-50">
            <CheckCircle2 size={14} />
          </button>

          <button className="rounded-md border border-gray-200 p-1.5 text-red-500 transition hover:bg-red-50">
            <XCircle size={14} />
          </button>

          <button className="rounded-md border border-gray-200 p-1.5 text-gray-500 transition hover:bg-gray-50">
            <MoreVertical size={14} />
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
            Pending Verification
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            318 recruiter companies are waiting for admin document review.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Job Posting Quality
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Admin can monitor salary transparency, role clarity and hiring
            authenticity.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Subscription Access
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Control resume downloads, candidate search and AI screening based on
            recruiter plan.
          </p>
        </div>
      </div>
    </div>
  );
}