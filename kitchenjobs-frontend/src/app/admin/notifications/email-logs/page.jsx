import {
  Search,
  Filter,
  Download,
  Eye,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock3,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  BriefcaseBusiness,
  CreditCard,
  UserPlus,
} from "lucide-react";

const stats = [
  { title: "Emails Sent Today", value: "1,284", change: "+18.2%", icon: Mail },
  { title: "Delivery Success", value: "98.7%", change: "+0.6%", icon: CheckCircle2 },
  { title: "Failed Emails", value: "17", change: "-12%", icon: XCircle },
  { title: "Pending Queue", value: "43", change: "+5", icon: Clock3 },
];

const emailLogs = [
  {
    recipient: "rahul.sharma@gmail.com",
    userType: "Candidate",
    type: "Account Verification",
    subject: "Verify Your KitchenJobs Account",
    provider: "Resend",
    template: "candidate_account_verification",
    sentAt: "2 Minutes Ago",
    status: "Delivered",
    icon: UserPlus,
  },
  {
    recipient: "priya.mehta@gmail.com",
    userType: "Candidate",
    type: "Password Reset",
    subject: "Reset Your KitchenJobs Password",
    provider: "Resend",
    template: "password_reset_otp",
    sentAt: "10 Minutes Ago",
    status: "Delivered",
    icon: ShieldCheck,
  },
  {
    recipient: "aman.verma@gmail.com",
    userType: "Candidate",
    type: "Application Confirmation",
    subject: "Application Submitted Successfully",
    provider: "Resend",
    template: "job_application_submitted",
    sentAt: "25 Minutes Ago",
    status: "Opened",
    icon: BriefcaseBusiness,
  },
  {
    recipient: "neha.kapoor@gmail.com",
    userType: "Candidate",
    type: "Interview Invitation",
    subject: "Interview Scheduled By Recruiter",
    provider: "Resend",
    template: "interview_scheduled",
    sentAt: "1 Hour Ago",
    status: "Failed",
    icon: Mail,
  },
  {
    recipient: "billing@tajhotels.com",
    userType: "Recruiter",
    type: "Invoice Email",
    subject: "KitchenJobs Payment Invoice",
    provider: "Resend",
    template: "invoice_generated",
    sentAt: "2 Hours Ago",
    status: "Pending",
    icon: CreditCard,
  },
];

export default function AdminEmailLogsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Notifications</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Email Logs</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Track outgoing KitchenJobs emails including account verification,
            password reset, applications, interviews, subscriptions, invoices
            and recruiter notifications.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export Logs
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <RefreshCw size={14} />
            Retry Failed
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

                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    item.title === "Failed Emails"
                      ? "bg-red-50 text-red-600"
                      : item.title === "Pending Queue"
                      ? "bg-yellow-50 text-yellow-600"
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
              Email Delivery Log
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Review provider status, template name, recipient, delivery result
              and retry failed transactional emails.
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
                placeholder="Search recipient, subject or type..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-64"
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
                <th className="px-3 py-3 font-semibold">Recipient</th>
                <th className="px-3 py-3 font-semibold">Email Type</th>
                <th className="px-3 py-3 font-semibold">Subject</th>
                <th className="px-3 py-3 font-semibold">Template</th>
                <th className="px-3 py-3 font-semibold">Provider</th>
                <th className="px-3 py-3 font-semibold">Sent At</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {emailLogs.map((log) => {
                const Icon = log.icon;

                return (
                  <tr
                    key={`${log.recipient}-${log.template}`}
                    className="border-b border-gray-100 transition hover:bg-orange-50/40"
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-orange-700">
                          <Icon size={18} />
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-gray-900">
                            {log.recipient}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {log.userType}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                        {log.type}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-xs font-medium text-gray-800">
                      {log.subject}
                    </td>

                    <td className="px-3 py-3">
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[10px] font-semibold text-gray-600">
                        {log.template}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-xs font-semibold text-gray-800">
                      {log.provider}
                    </td>

                    <td className="px-3 py-3 text-xs text-gray-700">
                      {log.sentAt}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          log.status === "Delivered"
                            ? "bg-green-50 text-green-600"
                            : log.status === "Opened"
                            ? "bg-blue-50 text-blue-600"
                            : log.status === "Pending"
                            ? "bg-yellow-50 text-yellow-600"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <button className="rounded-md border border-gray-200 p-1.5 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                          <Eye size={13} />
                        </button>

                        <button className="rounded-md border border-gray-200 p-1.5 text-blue-600 transition hover:bg-blue-50">
                          <RefreshCw size={13} />
                        </button>

                        <button className="rounded-md border border-gray-200 p-1.5 text-green-600 transition hover:bg-green-50">
                          <Send size={13} />
                        </button>

                        <button className="rounded-md border border-gray-200 p-1.5 text-gray-500 transition hover:bg-gray-50">
                          <MoreVertical size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Most Sent Email</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Account verification emails account for 42% of all outgoing
            transactional emails.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Delivery Health</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Resend delivery success rate remains above 98% during the last 30
            days.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Queue Monitoring</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            43 emails are waiting in the notification queue and will be
            processed automatically.
          </p>
        </div>
      </div>
    </div>
  );
}