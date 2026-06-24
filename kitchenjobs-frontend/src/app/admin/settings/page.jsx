import {
  Save,
  ShieldCheck,
  Bell,
  Mail,
  MessageSquareText,
  Globe,
  LockKeyhole,
  Database,
  CreditCard,
  UserCog,
  Building2,
  KeyRound,
} from "lucide-react";

const settingsSections = [
  {
    title: "Platform Settings",
    description: "Manage KitchenJobs public platform configuration.",
    icon: Globe,
    fields: [
      ["Platform Name", "KitchenJobs"],
      ["Website URL", "https://kitchenjobs.in"],
      ["Support Email", "support@kitchenjobs.in"],
    ],
  },
  {
    title: "Recruiter Settings",
    description: "Control employer verification and job posting rules.",
    icon: Building2,
    fields: [
      ["Recruiter Verification", "Required before posting jobs"],
      ["Company Documents", "GST / PAN / FSSAI where applicable"],
      ["Job Approval", "Admin approval required"],
    ],
  },
  {
    title: "Notification Settings",
    description: "Configure email, SMS and OTP delivery providers.",
    icon: Bell,
    fields: [
      ["Email Provider", "Resend"],
      ["SMS Provider", "MSG91"],
      ["OTP Expiry", "10 minutes"],
    ],
  },
  {
    title: "Payment Settings",
    description: "Manage subscription and invoice payment configuration.",
    icon: CreditCard,
    fields: [
      ["Payment Gateway", "Razorpay"],
      ["Currency", "INR"],
      ["Invoice Prefix", "INV-KJ"],
    ],
  },
];

export default function AdminSettingsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Admin Panel</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Settings</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Manage KitchenJobs platform rules, security controls, notification
            providers, recruiter verification, payment settings and admin access.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
          <Save size={14} />
          Save Changes
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <ShieldCheck size={20} className="text-orange-600" />
          <p className="mt-3 text-xs font-medium text-gray-500">
            Security Status
          </p>
          <h3 className="mt-1 text-xl font-bold text-gray-900">Protected</h3>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <Mail size={20} className="text-orange-600" />
          <p className="mt-3 text-xs font-medium text-gray-500">
            Email Service
          </p>
          <h3 className="mt-1 text-xl font-bold text-gray-900">Resend</h3>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <MessageSquareText size={20} className="text-orange-600" />
          <p className="mt-3 text-xs font-medium text-gray-500">
            SMS Service
          </p>
          <h3 className="mt-1 text-xl font-bold text-gray-900">MSG91</h3>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <Database size={20} className="text-orange-600" />
          <p className="mt-3 text-xs font-medium text-gray-500">
            Database
          </p>
          <h3 className="mt-1 text-xl font-bold text-gray-900">MongoDB</h3>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {settingsSections.map((section) => {
          const Icon = section.icon;

          return (
            <div
              key={section.title}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon size={18} />
                </div>

                <div>
                  <h2 className="text-base font-bold text-gray-900">
                    {section.title}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {section.description}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {section.fields.map(([label, value]) => (
                  <div key={label}>
                    <label className="text-xs font-semibold text-gray-700">
                      {label}
                    </label>
                    <input
                      type="text"
                      defaultValue={value}
                      className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <LockKeyhole size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Security Controls
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Configure admin security and account protection.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {[
              "Require 2FA for admin users",
              "Enable login OTP for sensitive actions",
              "Lock account after 5 failed login attempts",
              "Notify admin on suspicious activity",
            ].map((item) => (
              <label
                key={item}
                className="flex items-center justify-between rounded-lg border border-gray-100 p-3"
              >
                <span className="text-xs font-medium text-gray-700">
                  {item}
                </span>
                <input type="checkbox" defaultChecked className="h-4 w-4" />
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <UserCog size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Admin Access Rules
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Control admin permissions and audit rules.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-700">
                Default Admin Role
              </label>
              <select className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100">
                <option>Support Admin</option>
                <option>Verification Admin</option>
                <option>Content Manager</option>
                <option>Super Admin</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700">
                Activity Log Retention
              </label>
              <select className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100">
                <option>90 Days</option>
                <option>180 Days</option>
                <option>1 Year</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700">
                Permission Change Approval
              </label>
              <select className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100">
                <option>Super Admin Approval Required</option>
                <option>Allowed For Admin Manager</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Verification Rule
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Recruiters should be allowed to post jobs only after company
            verification and document approval.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Notification Rule
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            OTP, email and SMS logs should be stored for support, audit and
            delivery troubleshooting.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Security Rule
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Admin actions like user block, refund, plan change and verification
            approval should be logged.
          </p>
        </div>
      </div>
    </div>
  );
}