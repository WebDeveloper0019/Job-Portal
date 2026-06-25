import {
  Search,
  Filter,
  Download,
  Eye,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock3,
  MessageCircle,
  Mail,
  Phone,
  User,
  Building2,
  BriefcaseBusiness,
  Send,
} from "lucide-react";
import Link from "next/link";

const stats = [
  { title: "Total Enquiries", value: "1,284", change: "+16.8%", icon: MessageCircle },
  { title: "Open Enquiries", value: "246", change: "+8.4%", icon: Clock3 },
  { title: "Resolved", value: "918", change: "+18.2%", icon: CheckCircle2 },
  { title: "Employer Leads", value: "120", change: "+12.6%", icon: Building2 },
];

const enquiries = [
  {
    name: "Rahul Sharma",
    email: "rahul.sharma@example.com",
    phone: "+91 98765 43210",
    userType: "Candidate",
    subject: "Need help with resume upload",
    category: "Candidate Support",
    source: "Help Center",
    received: "10 Minutes Ago",
    priority: "Normal",
    status: "Open",
  },
  {
    name: "Priya Mehta",
    email: "priya.mehta@example.com",
    phone: "+91 98765 11223",
    userType: "Candidate",
    subject: "Unable to apply for chef job",
    category: "Job Application",
    source: "Contact Page",
    received: "35 Minutes Ago",
    priority: "High",
    status: "In Progress",
  },
  {
    name: "Aman Verma",
    email: "aman.verma@urbandine.in",
    phone: "+91 99887 76655",
    userType: "Recruiter",
    subject: "Want to post bulk kitchen jobs",
    category: "Employer Sales",
    source: "Contact Sales",
    received: "1 Hour Ago",
    priority: "High",
    status: "Open",
  },
  {
    name: "Neha Kapoor",
    email: "neha.kapoor@example.com",
    phone: "+91 91234 56780",
    userType: "Candidate",
    subject: "Question about Premium plan",
    category: "Plans & Payments",
    source: "Pricing Page",
    received: "2 Hours Ago",
    priority: "Normal",
    status: "Resolved",
  },
];

export default function AdminEnquiriesPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Support</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Enquiries</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Manage candidate questions, recruiter sales enquiries, help center
            requests, pricing queries and job application support messages.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-600">
            <Send size={14} />
            Reply Selected
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div key={item.title} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon size={18} />
                </div>
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-600">
                  {item.change}
                </span>
              </div>

              <p className="mt-4 text-xs font-medium text-gray-500">{item.title}</p>
              <h3 className="mt-1 text-xl font-bold text-gray-900">{item.value}</h3>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">Enquiry Inbox</h2>
            <p className="mt-1 text-xs text-gray-500">
              Track incoming support enquiries and route them to support, sales
              or billing teams.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search enquiries..."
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
          <table className="w-full min-w-[1080px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase text-gray-500">
                <th className="px-3 py-3">User</th>
                <th className="px-3 py-3">Contact</th>
                <th className="px-3 py-3">Subject</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Source</th>
                <th className="px-3 py-3">Received</th>
                <th className="px-3 py-3">Priority</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {enquiries.map((item) => (
                <tr key={`${item.email}-${item.subject}`} className="border-b border-gray-100 hover:bg-orange-50/40">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                        {item.userType === "Recruiter" ? <Building2 size={16} /> : <User size={16} />}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-900">{item.name}</p>
                        <p className="text-[11px] text-gray-500">{item.userType}</p>
                      </div>
                    </div>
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

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">{item.subject}</td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                      <BriefcaseBusiness size={12} />
                      {item.category}
                    </span>
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">{item.source}</td>
                  <td className="px-3 py-3 text-xs text-gray-700">{item.received}</td>

                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.priority === "High"
                          ? "bg-red-50 text-red-600"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {item.priority}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.status === "Resolved"
                          ? "bg-green-50 text-green-600"
                          : item.status === "In Progress"
                          ? "bg-blue-50 text-blue-600"
                          : "bg-yellow-50 text-yellow-600"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <button className="rounded-md border border-gray-200 p-1.5 hover:border-orange-200 hover:text-orange-600">
                        <Link href={`/admin/support/enquiries/${enquiries.id}`}>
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
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Common Enquiry</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Resume upload, application status and recruiter job posting queries
            are the most common support topics.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Sales Opportunity</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Employer enquiries from Contact Sales should be routed to recruiter
            onboarding and plan conversion workflows.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Support SLA</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            High-priority enquiries should receive a first response within 4
            business hours.
          </p>
        </div>
      </div>
    </div>
  );
}