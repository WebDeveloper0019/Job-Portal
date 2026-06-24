import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  ShieldCheck,
  Clock3,
  Building2,
  FileCheck2,
  AlertTriangle,
  Mail,
  Phone,
  MapPin,
  BadgeCheck,
} from "lucide-react";

const stats = [
  {
    title: "Pending Verification",
    value: "148",
    change: "+9.4%",
    icon: Clock3,
  },
  {
    title: "Verified Recruiters",
    value: "2,816",
    change: "+16.8%",
    icon: ShieldCheck,
  },
  {
    title: "Documents Submitted",
    value: "1,924",
    change: "+12.2%",
    icon: FileCheck2,
  },
  {
    title: "Flagged Profiles",
    value: "23",
    change: "+3",
    icon: AlertTriangle,
  },
];

const recruiters = [
  {
    company: "Taj Hotels",
    recruiter: "Rahul Mehta",
    email: "rahul.mehta@tajhotels.com",
    phone: "+91 98765 43210",
    city: "Delhi",
    type: "Hotel Chain",
    documents: "GST, PAN, CIN",
    submitted: "2 Hours Ago",
    risk: "Low",
    status: "Pending",
  },
  {
    company: "The Oberoi Group",
    recruiter: "Priya Sharma",
    email: "priya.sharma@oberoigroup.com",
    phone: "+91 98765 11223",
    city: "Mumbai",
    type: "Hospitality Group",
    documents: "GST, PAN, Website",
    submitted: "Today",
    risk: "Low",
    status: "Under Review",
  },
  {
    company: "Urban Dine Pvt. Ltd.",
    recruiter: "Aman Verma",
    email: "aman.verma@urbandine.in",
    phone: "+91 99887 76655",
    city: "Bengaluru",
    type: "Restaurant Chain",
    documents: "GST, PAN",
    submitted: "Yesterday",
    risk: "Medium",
    status: "Need Info",
  },
  {
    company: "Royal Kitchen Services",
    recruiter: "Neha Kapoor",
    email: "neha.kapoor@royalkitchen.co.in",
    phone: "+91 91234 56780",
    city: "Jaipur",
    type: "Cloud Kitchen",
    documents: "PAN Only",
    submitted: "2 Days Ago",
    risk: "High",
    status: "Flagged",
  },
];

export default function RecruiterVerificationPage() {
  return (
    <div className="space-y-4 text-[12px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-[11px] font-medium text-orange-600">Verification</p>
          <h1 className="mt-1 text-sm font-bold text-gray-900">
            Recruiter Verification
          </h1>
          <p className="mt-1.5 max-w-xl text-[11px] text-gray-500">
            Review recruiter identity, company authenticity, submitted documents,
            contact details and risk signals before approving employer access.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={13} />
            Export
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-[11px] font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <CheckCircle2 size={13} />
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
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon size={16} />
                </div>

                <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-600">
                  {item.change}
                </span>
              </div>

              <p className="mt-3 text-[11px] font-medium text-gray-500">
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
            <h2 className="text-[11px] font-bold text-gray-900">
              Recruiter Verification Queue
            </h2>
            <p className="mt-1 text-[11px] text-gray-500">
              Validate company documents, recruiter contact details and employer
              authenticity before enabling job posting permissions.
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
                placeholder="Search recruiters..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-8 pr-3 text-[11px] outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-60"
              />
            </div>

            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-gray-700 transition hover:border-orange-200 hover:text-orange-600">
              <Filter size={14} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[800px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">Company</th>
                <th className="px-3 py-3 font-semibold">Recruiter</th>
                <th className="px-3 py-3 font-semibold">Contact</th>
                <th className="px-3 py-3 font-semibold">Location</th>
                <th className="px-3 py-3 font-semibold">Documents</th>
                <th className="px-3 py-3 font-semibold">Submitted</th>
                <th className="px-3 py-3 font-semibold">Risk</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {recruiters.map((item) => (
                <tr
                  key={item.email}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-orange-700">
                        <Building2 size={16} />
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-gray-900">
                          {item.company}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {item.type}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <p className="text-[11px] font-medium text-gray-800">
                      {item.recruiter}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-green-600">
                      <BadgeCheck size={12} />
                      Email OTP verified
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-[11px] font-medium text-gray-800">
                      <Mail size={12} className="text-gray-400" />
                      {item.email}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-500">
                      <Phone size={12} className="text-gray-400" />
                      {item.phone}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-[11px] text-gray-700">
                      <MapPin size={13} className="text-gray-400" />
                      {item.city}
                    </p>
                  </td>

                  <td className="px-3 py-3 text-[11px] text-gray-700">
                    {item.documents}
                  </td>

                  <td className="px-3 py-3 text-[11px] text-gray-700">
                    {item.submitted}
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.risk === "Low"
                          ? "bg-green-50 text-green-600"
                          : item.risk === "Medium"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {item.risk}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.status === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : item.status === "Under Review"
                          ? "bg-blue-50 text-blue-600"
                          : item.status === "Need Info"
                          ? "bg-orange-50 text-orange-600"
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
            Verification SLA
          </h3>
          <p className="mt-1.5 text-[11px] text-gray-500">
            82% recruiter verifications are completed within 24 hours after
            document submission.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Common Rejection Reason
          </h3>
          <p className="mt-1.5 text-[11px] text-gray-500">
            Incomplete GST/PAN details and unmatched company email domains are
            the most common verification blockers.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Employer Access Rule
          </h3>
          <p className="mt-1.5 text-[11px] text-gray-500">
            Recruiters can post jobs only after company verification and admin
            approval are completed.
          </p>
        </div>
      </div>
    </div>
  );
}