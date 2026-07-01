"use client";

import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  FileUp,
  Mail,
  Phone,
  Save,
  ShieldCheck,
} from "lucide-react";

const verificationSteps = [
  {
    title: "Email verification",
    description: "Confirm your official work email address.",
    status: "Verified",
    icon: Mail,
  },
  {
    title: "Phone verification",
    description: "Verify your recruiter contact number.",
    status: "Verified",
    icon: Phone,
  },
  {
    title: "Company verification",
    description: "Submit company details for approval.",
    status: "Pending",
    icon: Building2,
  },
  {
    title: "Document review",
    description: "Upload proof of company registration or authorization.",
    status: "Required",
    icon: FileUp,
  },
];

export default function RecruiterVerificationPage() {
  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-lg border border-orange-100 bg-orange-50 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-[#F97316]" size={26} />
              <h1 className="text-2xl font-semibold text-gray-900">
                Recruiter Verification
              </h1>
            </div>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
              Complete verification to build trust with candidates and unlock
              full hiring features.
            </p>
          </div>

          <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-amber-700">
            Company approval pending
          </span>
        </div>
      </div>

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
        <main className="space-y-6">
          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Verification Checklist
              </h2>
            </div>

            <div className="divide-y divide-gray-100">
              {verificationSteps.map((step) => {
                const Icon = step.icon;
                const verified = step.status === "Verified";
                const pending = step.status === "Pending";

                return (
                  <div
                    key={step.title}
                    className="flex flex-col gap-4 px-6 py-5 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex gap-4">
                      <div
                        className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${
                          verified
                            ? "bg-green-50 text-green-600"
                            : pending
                            ? "bg-amber-50 text-amber-600"
                            : "bg-orange-50 text-[#F97316]"
                        }`}
                      >
                        <Icon size={21} />
                      </div>

                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                          {step.description}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                        verified
                          ? "bg-green-50 text-green-700"
                          : pending
                          ? "bg-amber-50 text-amber-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {step.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Company Details
              </h2>
            </div>

            <div className="grid gap-5 p-6 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Company legal name
                </label>
                <input
                  type="text"
                  defaultValue="Hospitality Pvt Ltd"
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Company website
                </label>
                <input
                  type="url"
                  defaultValue="https://company.com"
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  GST / registration number
                </label>
                <input
                  type="text"
                  placeholder="Enter registration number"
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Recruiter designation
                </label>
                <input
                  type="text"
                  defaultValue="HR Manager"
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700">
                  Company address
                </label>
                <textarea
                  rows={4}
                  placeholder="Enter company office address"
                  className="mt-2 w-full rounded-md border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Upload Documents
              </h2>
            </div>

            <div className="p-6">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-orange-200 bg-orange-50 px-6 py-10 text-center transition hover:bg-orange-100">
                <FileUp className="text-[#F97316]" size={34} />
                <span className="mt-3 text-sm font-semibold text-gray-900">
                  Upload company proof
                </span>
                <span className="mt-1 text-xs text-gray-500">
                  PDF, JPG or PNG up to 5MB
                </span>
                <input type="file" className="hidden" />
              </label>
            </div>
          </section>

          <div className="flex justify-end">
            <button className="inline-flex items-center gap-2 rounded-md bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600">
              <Save size={18} />
              Submit verification
            </button>
          </div>
        </main>

        <aside className="space-y-6">
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <BadgeCheck className="text-green-600" size={22} />
              <h2 className="text-lg font-semibold text-gray-900">
                Trust Score
              </h2>
            </div>

            <div className="mt-5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Profile strength</span>
                <span className="font-semibold text-gray-900">70%</span>
              </div>

              <div className="mt-3 h-2 rounded-full bg-gray-100">
                <div className="h-2 w-[70%] rounded-full bg-[#F97316]" />
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-gray-500">
              Upload company documents to improve trust and increase candidate
              response rates.
            </p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
            <div className="flex gap-3">
              <AlertCircle className="mt-0.5 text-amber-600" size={20} />
              <div>
                <h2 className="font-semibold text-gray-900">
                  Review usually takes 24-48 hours
                </h2>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  Make sure your company name and uploaded documents match.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-gray-900">
              Verified Benefits
            </h2>

            <div className="mt-4 space-y-3">
              {[
                "Higher candidate trust",
                "Better application quality",
                "Verified recruiter badge",
                "Faster job post approvals",
              ].map((item) => (
                <div key={item} className="flex gap-2 text-sm text-gray-600">
                  <CheckCircle2
                    className="mt-0.5 shrink-0 text-green-600"
                    size={16}
                  />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
