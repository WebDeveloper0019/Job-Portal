import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  FileText,
  FileCheck2,
  FileWarning,
  Clock3,
  Building2,
  ShieldCheck,
  AlertTriangle,
  Mail,
  MapPin,
  CalendarClock,
} from "lucide-react";

const stats = [
  { title: "Total Documents", value: "2,456", change: "+15.2%", icon: FileText },
  { title: "Verified", value: "1,742", change: "+14.3%", icon: FileCheck2 },
  { title: "Pending Review", value: "214", change: "+8.6%", icon: Clock3 },
  { title: "Rejected / Expired", value: "86", change: "+3.1%", icon: FileWarning },
];

const documents = [
  {
    company: "Taj Hotels",
    recruiter: "Rahul Mehta",
    email: "rahul.mehta@tajhotels.com",
    city: "Delhi",
    document: "GST Certificate",
    documentNo: "07AABCT1234F1Z8",
    linkedModule: "Recruiter Verification",
    uploaded: "2 Hours Ago",
    expiry: "Not Applicable",
    risk: "Low",
    status: "Pending Review",
  },
  {
    company: "The Oberoi Group",
    recruiter: "Priya Sharma",
    email: "priya.sharma@oberoigroup.com",
    city: "Mumbai",
    document: "Company PAN",
    documentNo: "AABCO4567P",
    linkedModule: "Company Documents",
    uploaded: "Today",
    expiry: "Not Applicable",
    risk: "Low",
    status: "Verified",
  },
  {
    company: "Urban Dine Pvt. Ltd.",
    recruiter: "Aman Verma",
    email: "aman.verma@urbandine.in",
    city: "Bengaluru",
    document: "FSSAI License",
    documentNo: "11222333000456",
    linkedModule: "Company Documents",
    uploaded: "Yesterday",
    expiry: "18 Dec 2026",
    risk: "Medium",
    status: "Need Clarification",
  },
  {
    company: "Royal Kitchen Services",
    recruiter: "Neha Kapoor",
    email: "neha.kapoor@royalkitchen.co.in",
    city: "Jaipur",
    document: "Trade License",
    documentNo: "RJ-JPR-TL-88421",
    linkedModule: "Recruiter Verification",
    uploaded: "2 Days Ago",
    expiry: "04 Aug 2026",
    risk: "High",
    status: "Rejected",
  },
];

export default function DocumentsPage() {
  return (
<div className="space-y-4 text-[11px]">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-[11px] font-medium text-orange-600">Verification</p>
          <h1 className="mt-1 text-sm font-bold text-gray-900">Documents</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Central document review page for recruiter verification, company
            documents, GST, PAN, FSSAI, trade license and business proof records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <CheckCircle2 size={14} />
            Verify Selected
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
              Document Review Queue
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Review all uploaded documents and connect approval status with
              recruiter verification and company access.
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
                placeholder="Search documents..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-8 pr-3 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-60"
              />
            </div>

            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-orange-200 hover:text-orange-600">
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
                <th className="px-3 py-3 font-semibold">Document</th>
                <th className="px-3 py-3 font-semibold">Document No.</th>
                <th className="px-3 py-3 font-semibold">Linked Module</th>
                <th className="px-3 py-3 font-semibold">Uploaded</th>
                <th className="px-3 py-3 font-semibold">Expiry</th>
                {/* <th className="px-3 py-3 font-semibold">Risk</th> */}
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {documents.map((item) => (
                <tr
                  key={`${item.company}-${item.document}`}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-orange-700">
                        <Building2 size={16} />
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-gray-900">
                          {item.company}
                        </p>
                        <p className="flex items-center gap-1 text-[11px] text-gray-500">
                          <MapPin size={12} />
                          {item.city}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <p className="text-xs font-medium text-gray-800">
                      {item.recruiter}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-gray-500">
                      <Mail size={12} />
                      {item.email}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold text-orange-600">
                      <FileText size={12} />
                      {item.document}
                    </span>
                  </td>

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">
                    {item.documentNo}
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                      {item.linkedModule}
                    </span>
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">
                    {item.uploaded}
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <CalendarClock size={12} className="text-gray-400" />
                      {item.expiry}
                    </p>
                  </td>

                  {/* <td className="px-3 py-3">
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
                  </td> */}

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.status === "Verified"
                          ? "bg-green-50 text-green-600"
                          : item.status === "Pending Review"
                          ? "bg-yellow-50 text-yellow-600"
                          : item.status === "Need Clarification"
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
          <h3 className="text-sm font-bold text-gray-900">Document Policy</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            GST or PAN is required for business verification. FSSAI or trade
            license should be collected for food-service businesses where needed.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Verification Dependency
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Recruiter verification should remain pending until mandatory company
            documents are approved by the admin team.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Expiry Monitoring
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Expiring FSSAI and trade licenses should trigger renewal reminders
            before recruiters continue posting jobs.
          </p>
        </div>
      </div>
    </div>
  );
}