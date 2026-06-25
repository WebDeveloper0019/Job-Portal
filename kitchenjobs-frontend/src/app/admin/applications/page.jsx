import {
  Search, Filter, Download, Eye, CheckCircle2, XCircle, MoreVertical,
  FileText, Clock3, UserCheck, CalendarCheck, BriefcaseBusiness, MapPin, Mail, Phone,
} from "lucide-react";
import Link from "next/link";
import { adminApplications } from "@/data/adminApplications";

const stats = [
  { title: "Total Applications", value: "18,420", change: "+21.5%", icon: FileText },
  { title: "Pending Review", value: "2,846", change: "+9.2%", icon: Clock3 },
  { title: "Shortlisted", value: "4,392", change: "+14.8%", icon: UserCheck },
  { title: "Interviews Scheduled", value: "1,128", change: "+11.4%", icon: CalendarCheck },
];

// const applications = [
//   { candidate: "Rahul Sharma", email: "rahul.sharma@example.com", phone: "+91 98765 43210", job: "Sous Chef", company: "Taj Hotels", location: "Delhi", applied: "2 Hours Ago", experience: "6 Years", match: "92%", status: "Shortlisted" },
//   { candidate: "Priya Mehta", email: "priya.mehta@example.com", phone: "+91 98765 11223", job: "Pastry Chef", company: "The Oberoi", location: "Mumbai", applied: "Today", experience: "4 Years", match: "86%", status: "Pending" },
//   { candidate: "Aman Verma", email: "aman.verma@example.com", phone: "+91 99887 76655", job: "Commis Chef", company: "Barbeque Nation", location: "Bengaluru", applied: "Yesterday", experience: "2 Years", match: "78%", status: "Reviewed" },
//   { candidate: "Neha Kapoor", email: "neha.kapoor@example.com", phone: "+91 91234 56780", job: "Kitchen Supervisor", company: "Spice Villa", location: "Jaipur", applied: "2 Days Ago", experience: "7 Years", match: "64%", status: "Rejected" },
// ];

export default function AdminApplicationsPage() {
  return (
    <div className="space-y-4 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Applications</p>
          <h1 className="mt-1 text-lg font-bold text-gray-900">Job Applications</h1>
          <p className="mt-1 max-w-xl text-xs text-gray-500">
            Track applications, recruiter responses, interviews, resume match score and hiring pipeline activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:border-orange-200 hover:text-orange-600">
            <Download size={14} /> Export
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-600">
            <CheckCircle2 size={14} /> Mark Reviewed
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon size={17} />
                </div>
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-600">
                  {item.change}
                </span>
              </div>
              <p className="mt-4 text-xs font-medium text-gray-500">{item.title}</p>
              <h3 className="mt-1 text-lg font-bold text-gray-900">{item.value}</h3>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">Application Pipeline</h2>
            <p className="mt-1 text-xs text-gray-500">
              Monitor candidate progress from applied stage to final hiring decision.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search applications..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-56"
              />
            </div>
            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              <Filter size={14} /> Filter
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                {["Candidate", "Contact", "Job", "Company", "Location", "Exp.", "Match", "Applied", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-3 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {adminApplications.map((item) => (
                <tr key={`${item.candidate}-${item.job}`} className="border-b border-gray-100 hover:bg-orange-50/40">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-xs font-bold text-orange-700">
                        {item.candidate.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-900">{item.candidate}</p>
                        <p className="text-[11px] text-gray-500">Candidate</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-[11px] font-medium text-gray-800">
                      <Mail size={12} className="text-gray-400" /> {item.email}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-500">
                      <Phone size={12} className="text-gray-400" /> {item.phone}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs font-semibold text-gray-900">
                      <BriefcaseBusiness size={13} className="text-orange-500" /> {item.job}
                    </p>
                  </td>

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">{item.company}</td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <MapPin size={13} className="text-gray-400" /> {item.location}
                    </p>
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">{item.experience}</td>

                  <td className="px-3 py-3 text-xs font-semibold text-gray-800">{item.match}</td>

                  <td className="px-3 py-3 text-xs text-gray-700">{item.applied}</td>

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.status === "Shortlisted"
                          ? "bg-green-50 text-green-600"
                          : item.status === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : item.status === "Reviewed"
                          ? "bg-blue-50 text-blue-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-600 hover:border-orange-200 hover:text-orange-600">
                       <Link
 href={`/admin/applications/${item.id}`}
>
  <Eye size={13} />
</Link>
                      </button>
                      <button className="rounded-md border border-gray-200 p-1.5 text-green-600 hover:bg-green-50">
                        <CheckCircle2 size={13} />
                      </button>
                      <button className="rounded-md border border-gray-200 p-1.5 text-red-500 hover:bg-red-50">
                        <XCircle size={13} />
                      </button>
                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-50">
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
        {[
          ["Hiring Conversion", "23.8% of reviewed applications moved to shortlist or interview stage this month."],
          ["Recruiter Response", "Average recruiter response time is 14.6 hours after receiving a new application."],
          ["Top Application Source", "61% of applications came from job search results and featured listings."],
        ].map(([title, desc]) => (
          <div key={title} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900">{title}</h3>
            <p className="mt-1.5 text-xs text-gray-500">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}