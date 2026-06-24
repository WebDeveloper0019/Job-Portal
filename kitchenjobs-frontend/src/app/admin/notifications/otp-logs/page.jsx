import {
  Search,
  Filter,
  Download,
  Eye,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock3,
  ShieldCheck,
  RefreshCw,
  Send,
  Smartphone,
  Mail,
  UserPlus,
  KeyRound,
  LockKeyhole,
  AlertTriangle,
} from "lucide-react";

const stats = [
  { title: "OTP Sent Today", value: "3,428", change: "+19.6%", icon: ShieldCheck },
  { title: "Verified OTP", value: "2,984", change: "87.1%", icon: CheckCircle2 },
  { title: "Failed / Expired", value: "214", change: "+6.4%", icon: XCircle },
  { title: "Pending Attempts", value: "96", change: "+12", icon: Clock3 },
];

const otpLogs = [
  {
    recipient: "+91 98765 43210",
    channel: "SMS",
    userType: "Candidate",
    purpose: "Registration OTP",
    template: "KJ_ACCOUNT_VERIFY_OTP",
    provider: "MSG91",
    attempts: "1",
    requestedAt: "2 Minutes Ago",
    expiresIn: "08:42",
    status: "Verified",
    icon: UserPlus,
  },
  {
    recipient: "priya.mehta@gmail.com",
    channel: "Email",
    userType: "Candidate",
    purpose: "Password Reset OTP",
    template: "password_reset_otp",
    provider: "Resend",
    attempts: "2",
    requestedAt: "9 Minutes Ago",
    expiresIn: "01:12",
    status: "Pending",
    icon: LockKeyhole,
  },
  {
    recipient: "+91 99887 76655",
    channel: "SMS",
    userType: "Recruiter",
    purpose: "Login OTP",
    template: "KJ_LOGIN_OTP",
    provider: "MSG91",
    attempts: "1",
    requestedAt: "18 Minutes Ago",
    expiresIn: "Expired",
    status: "Expired",
    icon: KeyRound,
  },
  {
    recipient: "neha.kapoor@gmail.com",
    channel: "Email",
    userType: "Admin",
    purpose: "Admin Login OTP",
    template: "admin_login_otp",
    provider: "Resend",
    attempts: "3",
    requestedAt: "35 Minutes Ago",
    expiresIn: "Expired",
    status: "Failed",
    icon: ShieldCheck,
  },
  {
    recipient: "+91 90000 44556",
    channel: "SMS",
    userType: "Candidate",
    purpose: "Phone Verification OTP",
    template: "KJ_PHONE_VERIFY_OTP",
    provider: "MSG91",
    attempts: "1",
    requestedAt: "1 Hour Ago",
    expiresIn: "Verified",
    status: "Verified",
    icon: Smartphone,
  },
];

export default function AdminOtpLogsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Notifications</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">OTP Logs</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Track KitchenJobs OTP activity across SMS and email channels for
            registration, login, password reset, phone verification and admin
            security verification.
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
                    item.title === "Failed / Expired"
                      ? "bg-red-50 text-red-600"
                      : item.title === "Pending Attempts"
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
              OTP Verification Log
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Monitor OTP channel, purpose, provider, attempts, expiry time and
              verification result.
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
                placeholder="Search recipient, purpose or template..."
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
          <table className="w-full min-w-[1140px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">Recipient</th>
                <th className="px-3 py-3 font-semibold">Channel</th>
                <th className="px-3 py-3 font-semibold">Purpose</th>
                <th className="px-3 py-3 font-semibold">Template</th>
                <th className="px-3 py-3 font-semibold">Provider</th>
                <th className="px-3 py-3 font-semibold">Attempts</th>
                <th className="px-3 py-3 font-semibold">Requested</th>
                <th className="px-3 py-3 font-semibold">Expires</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {otpLogs.map((log) => {
                const Icon = log.icon;

                return (
                  <tr
                    key={`${log.recipient}-${log.purpose}`}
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
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          log.channel === "SMS"
                            ? "bg-blue-50 text-blue-600"
                            : "bg-purple-50 text-purple-600"
                        }`}
                      >
                        {log.channel === "SMS" ? (
                          <Smartphone size={12} />
                        ) : (
                          <Mail size={12} />
                        )}
                        {log.channel}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <span className="inline-flex rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold text-orange-600">
                        {log.purpose}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[10px] font-semibold text-gray-600">
                        {log.template}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-xs font-semibold text-gray-800">
                      {log.provider}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          Number(log.attempts) >= 3
                            ? "bg-red-50 text-red-600"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {log.attempts}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-xs text-gray-700">
                      {log.requestedAt}
                    </td>

                    <td className="px-3 py-3 text-xs text-gray-700">
                      {log.expiresIn}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          log.status === "Verified"
                            ? "bg-green-50 text-green-600"
                            : log.status === "Pending"
                            ? "bg-yellow-50 text-yellow-600"
                            : log.status === "Expired"
                            ? "bg-gray-100 text-gray-600"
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
          <h3 className="text-sm font-bold text-gray-900">
            OTP Security Health
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            OTPs should expire within 10 minutes and repeated failed attempts
            should trigger temporary verification lock.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Channel Performance
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            SMS OTP handles phone verification while email OTP supports password
            reset and admin login security.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Fraud Monitoring</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Multiple OTP attempts from the same account should be monitored for
            abuse, bot activity or credential takeover attempts.
          </p>
        </div>
      </div>
    </div>
  );
}