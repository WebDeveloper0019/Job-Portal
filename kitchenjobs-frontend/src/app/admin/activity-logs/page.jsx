import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Filter,
  LockKeyhole,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

const stats = [
  { title: "Total Logs", value: "18,420", icon: Activity },
  { title: "Admin Actions", value: "4,286", icon: ShieldCheck },
  { title: "Security Alerts", value: "126", icon: AlertTriangle },
  { title: "Blocked Actions", value: "38", icon: Ban },
];

const logs = [
  {
    id: "log-1001",
    action: "Recruiter Approved",
    module: "Verification",
    user: "Super Admin",
    target: "Taj Hotels",
    severity: "Info",
    ip: "103.48.12.90",
    time: "2 mins ago",
    link: "/admin/users/recruiters/taj-hotels",
  },
  {
    id: "log-1002",
    action: "Job Suspended",
    module: "Jobs",
    user: "Operations Admin",
    target: "Kitchen Supervisor",
    severity: "High",
    ip: "103.48.12.91",
    time: "18 mins ago",
    link: "/admin/jobs/all/kitchen-supervisor",
  },
  {
    id: "log-1003",
    action: "Complaint Resolved",
    module: "Support",
    user: "Support Admin",
    target: "CMP-1001",
    severity: "Medium",
    ip: "103.48.12.92",
    time: "35 mins ago",
    link: "/admin/support/complaints/cmp-1001",
  },
  {
    id: "log-1004",
    action: "Invoice Emailed",
    module: "Payments",
    user: "Finance Admin",
    target: "INV-KJ-1024",
    severity: "Info",
    ip: "103.48.12.93",
    time: "1 hour ago",
    link: "/admin/plans-payments/invoices/inv-kj-1024",
  },
  {
    id: "log-1005",
    action: "Candidate Blocked",
    module: "Users",
    user: "Trust Admin",
    target: "Neha Kapoor",
    severity: "High",
    ip: "103.48.12.94",
    time: "2 hours ago",
    link: "/admin/users/candidates/neha-kapoor",
  },
];

function severityClass(severity) {
  if (severity === "High") return "bg-red-50 text-red-700";
  if (severity === "Medium") return "bg-yellow-50 text-yellow-700";
  return "bg-green-50 text-green-700";
}

export default function AdminActivityLogsPage() {
  return (
    <div className="space-y-4 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Security & Audit</p>
          <h1 className="mt-1 text-lg font-bold text-gray-900">Activity Logs</h1>
          <p className="mt-1 max-w-xl text-xs text-gray-500">
            Track admin actions, user changes, job moderation, payments,
            support actions and security-sensitive platform events.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-600">
            <LockKeyhole size={14} />
            Security Review
          </button>
        </div>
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
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon size={17} />
                </div>
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-600">
                  Live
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
            <h2 className="text-base font-bold text-gray-900">Platform Activity</h2>
            <p className="mt-1 text-xs text-gray-500">
              Search and filter activity by module, severity, admin and date range.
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
                placeholder="Search logs..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-56"
              />
            </div>

            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              <Filter size={14} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                {["Action", "Module", "Performed By", "Target", "Severity", "IP Address", "Time", "View"].map((h) => (
                  <th key={h} className="px-3 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-gray-100 hover:bg-orange-50/40">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                        <Activity size={14} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-900">{log.action}</p>
                        <p className="text-[11px] text-gray-500">{log.id}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">
                    {log.module}
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <UserCheck size={13} className="text-gray-400" />
                      {log.user}
                    </p>
                  </td>

                  <td className="px-3 py-3 text-xs font-medium text-gray-800">
                    {log.target}
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${severityClass(
                        log.severity
                      )}`}
                    >
                      {log.severity}
                    </span>
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">{log.ip}</td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <CalendarDays size={13} className="text-gray-400" />
                      {log.time}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <Link
                      href={log.link}
                      className="inline-flex rounded-md border border-gray-200 p-1.5 text-gray-600 hover:border-orange-200 hover:text-orange-600"
                    >
                      <Eye size={13} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <ShieldCheck size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Security Tracking</h3>
          <p className="mt-1 text-xs text-gray-500">
            Track login attempts, blocked actions, suspicious activity and admin access.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <FileText size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Audit Trail</h3>
          <p className="mt-1 text-xs text-gray-500">
            Keep history for user changes, recruiter approvals, refunds and CMS updates.
          </p>
        </div>

        <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
          <CheckCircle2 size={18} className="text-orange-600" />
          <h3 className="mt-3 text-sm font-bold text-gray-900">Connected Flow</h3>
          <p className="mt-1 text-xs text-gray-600">
            Activity logs connect with users, recruiters, jobs, complaints and invoices.
          </p>
        </div>
      </div>
    </div>
  );
}