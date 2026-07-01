"use client";

import { Bell, Lock, Mail, Save, ShieldCheck, UserCog } from "lucide-react";

export default function RecruiterAccountSettingsPage() {
  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your recruiter account, login security, and notifications.
        </p>
      </div>

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
        <main className="space-y-6">
          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-4">
              <UserCog className="text-[#F97316]" size={20} />
              <h2 className="text-lg font-semibold text-gray-900">
                Basic Account Details
              </h2>
            </div>

            <div className="grid gap-5 p-6 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Full name
                </label>
                <input
                  type="text"
                  defaultValue="Recruiter Name"
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Company name
                </label>
                <input
                  type="text"
                  defaultValue="Hospitality Pvt Ltd"
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Email address
                </label>
                <input
                  type="email"
                  defaultValue="recruiter@example.com"
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Phone number
                </label>
                <input
                  type="tel"
                  defaultValue="+91 98765 43210"
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-4">
              <Lock className="text-[#F97316]" size={20} />
              <h2 className="text-lg font-semibold text-gray-900">
                Password & Security
              </h2>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Current password
                  </label>
                  <input
                    type="password"
                    placeholder="Enter current password"
                    className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">
                    New password
                  </label>
                  <input
                    type="password"
                    placeholder="Enter new password"
                    className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-orange-50 px-4 py-4">
                <div>
                  <p className="font-medium text-gray-900">
                    Two-step verification
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Add extra protection to your recruiter account.
                  </p>
                </div>

                <button className="rounded-md border border-[#F97316] px-4 py-2 text-sm font-semibold text-[#F97316]">
                  Enable
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-4">
              <Bell className="text-[#F97316]" size={20} />
              <h2 className="text-lg font-semibold text-gray-900">
                Notifications
              </h2>
            </div>

            <div className="divide-y divide-gray-100">
              {[
                "New application alerts",
                "Interview reminders",
                "Job post expiry alerts",
                "Billing and plan updates",
              ].map((item) => (
                <label
                  key={item}
                  className="flex items-center justify-between px-6 py-4"
                >
                  <span className="text-sm font-medium text-gray-700">
                    {item}
                  </span>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-5 w-5 rounded border-gray-300 text-[#F97316]"
                  />
                </label>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <button className="inline-flex items-center gap-2 rounded-md bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600">
              <Save size={18} />
              Save changes
            </button>
          </div>
        </main>

        <aside className="space-y-6">
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-green-600" size={22} />
              <h2 className="text-lg font-semibold text-gray-900">
                Account Status
              </h2>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Email</span>
                <span className="font-medium text-green-600">Verified</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Company</span>
                <span className="font-medium text-amber-600">Pending</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Plan</span>
                <span className="font-medium text-gray-900">Free</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <Mail className="text-[#F97316]" size={22} />
              <h2 className="text-lg font-semibold text-gray-900">
                Support
              </h2>
            </div>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Need help with your recruiter account or company verification?
            </p>

            <button className="mt-4 w-full rounded-md border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]">
              Contact support
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
