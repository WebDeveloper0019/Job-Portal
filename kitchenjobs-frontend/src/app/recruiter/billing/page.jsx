"use client";

import {
  BadgeCheck,
   Crown,
  Rocket,
  Star,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const plans = [
  {
    name: "Starter",
    price: "₹0",
    period: "forever",
    note: "For testing your first hiring workflow.",
    icon: Star,
    current: true,
    tone: "gray",
    features: ["1 active job post", "Basic applicant list", "Email alerts"],
  },
  {
    name: "Growth",
    price: "₹4,150",
    period: "per pack",
    note: "For recruiters hiring every month.",
    icon: Rocket,
    popular: true,
    tone: "orange",
    features: [
      "10 job post credits",
      "Smart candidate filters",
      "Featured job visibility",
      "Priority recruiter support",
    ],
  },
  {
    name: "Scale",
    price: "Custom",
    period: "team plan",
    note: "For businesses with frequent hiring needs.",
    icon: Crown,
    tone: "dark",
    features: [
      "Unlimited hiring campaigns",
      "Team member permissions",
      "Advanced hiring analytics",
      "Dedicated account manager",
    ],
  },
];

const creditPacks = [
  { label: "3 job posts", price: "₹1,499", badge: "Quick top-up" },
  { label: "10 job posts", price: "₹4,150", badge: "Best value" },
  { label: "25 job posts", price: "₹9,999", badge: "For teams" },
];

const invoices = [
  { id: "INV-2048", date: "10 Jun 2026", plan: "Growth", amount: "₹4,150", status: "Paid" },
  { id: "INV-1982", date: "15 May 2026", plan: "Growth", amount: "₹4,150", status: "Paid" },
  { id: "INV-1820", date: "16 Apr 2026", plan: "Starter", amount: "₹0", status: "Free" },
];

export default function RecruiterBillingPage() {
  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-lg border border-orange-100 bg-white">
        <div className="grid gap-6 bg-gradient-to-br from-orange-50 via-white to-white p-6 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-lg bg-[#F97316] text-white shadow-lg shadow-orange-200">
                <CreditCard size={24} />
              </span>
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">
                  Billing & Plans
                </h1>
                <p className="mt-1 text-sm text-gray-600">
                  Manage job credits, hiring plans, invoices, and payment details.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-orange-100 bg-white p-4">
                <p className="text-sm text-gray-500">Available credits</p>
                <p className="mt-2 text-3xl font-semibold text-gray-900">0</p>
                <p className="mt-1 text-xs text-red-500">
                  Buy credits to post jobs
                </p>
              </div>

              <div className="rounded-lg border border-orange-100 bg-white p-4">
                <p className="text-sm text-gray-500">Current plan</p>
                <p className="mt-2 text-3xl font-semibold text-gray-900">
                  Starter
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Basic recruiter access
                </p>
              </div>

              <div className="rounded-lg border border-orange-100 bg-white p-4">
                <p className="text-sm text-gray-500">Renewal</p>
                <p className="mt-2 text-3xl font-semibold text-gray-900">-</p>
                <p className="mt-1 text-xs text-gray-500">
                  No active paid plan
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-orange-100 bg-white p-5">
            <div className="flex items-center gap-3">
              <Sparkles className="text-[#F97316]" size={22} />
              <h2 className="text-lg font-semibold text-gray-900">
                Recommended next step
              </h2>
            </div>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              You have no job posting credits left. Buy a credit pack to continue
              posting jobs and receiving applications.
            </p>

            <button className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600">
              <Plus size={18} />
              Buy job credits
            </button>

            <button className="mt-3 w-full rounded-md border border-orange-200 px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50">
              Compare plans
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {creditPacks.map((pack) => (
          <div
            key={pack.label}
            className="rounded-lg border border-gray-200 bg-white p-5 transition hover:border-orange-200 hover:shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <BriefcaseBusiness className="text-[#F97316]" size={24} />
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316]">
                {pack.badge}
              </span>
            </div>

            <h2 className="mt-4 text-lg font-semibold text-gray-900">
              {pack.label}
            </h2>
            <p className="mt-2 text-3xl font-semibold text-gray-900">
              {pack.price}
            </p>

            <button className="mt-5 w-full rounded-md border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-[#F97316] hover:bg-orange-50 hover:text-[#F97316]">
              Buy pack
            </button>
          </div>
        ))}
      </section>

     <section className="rounded-lg border border-gray-200 bg-white">
  <div className="flex flex-col gap-3 border-b border-gray-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-[#F97316]">
        Hiring Plans
      </p>
      <h2 className="mt-1 text-xl font-semibold text-gray-900">
        Choose how you want to hire
      </h2>
      <p className="mt-1 text-sm text-gray-500">
        Pick a plan based on hiring volume, visibility, and team needs.
      </p>
    </div>

    <span className="w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
      Save more with bulk credits
    </span>
  </div>

  <div className="grid gap-5 p-6 lg:grid-cols-3">
    {plans.map((plan) => {
      const Icon = plan.icon;

      return (
        <div
          key={plan.name}
          className={`relative overflow-hidden rounded-xl border p-5 transition hover:-translate-y-1 hover:shadow-xl ${
            plan.popular
              ? "border-[#F97316] bg-gradient-to-b from-orange-50 to-white shadow-[0_20px_45px_rgba(249,115,22,0.14)]"
              : plan.tone === "dark"
              ? "border-gray-900 bg-gray-950 text-white"
              : "border-gray-200 bg-white"
          }`}
        >
          {plan.popular && (
            <div className="absolute right-4 top-4 rounded-full bg-[#F97316] px-3 py-1 text-xs font-semibold text-white">
              Most popular
            </div>
          )}

          {plan.current && (
            <div className="absolute right-4 top-4 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
              Current
            </div>
          )}

          <div
            className={`grid h-12 w-12 place-items-center rounded-xl ${
              plan.popular
                ? "bg-[#F97316] text-white shadow-lg shadow-orange-200"
                : plan.tone === "dark"
                ? "bg-white/10 text-orange-300"
                : "bg-orange-50 text-[#F97316]"
            }`}
          >
            <Icon size={22} />
          </div>

          <h3
            className={`mt-5 text-xl font-semibold ${
              plan.tone === "dark" ? "text-white" : "text-gray-900"
            }`}
          >
            {plan.name}
          </h3>

          <p
            className={`mt-2 text-sm leading-6 ${
              plan.tone === "dark" ? "text-gray-300" : "text-gray-500"
            }`}
          >
            {plan.note}
          </p>

          <div className="mt-6 flex items-end gap-2">
            <p
              className={`text-4xl font-semibold ${
                plan.tone === "dark" ? "text-white" : "text-gray-900"
              }`}
            >
              {plan.price}
            </p>
            <span
              className={`mb-1 text-sm ${
                plan.tone === "dark" ? "text-gray-400" : "text-gray-500"
              }`}
            >
              / {plan.period}
            </span>
          </div>

          <div
            className={`mt-6 h-px ${
              plan.tone === "dark" ? "bg-white/10" : "bg-gray-100"
            }`}
          />

          <div className="mt-6 space-y-3">
            {plan.features.map((feature) => (
              <div
                key={feature}
                className={`flex gap-2 text-sm ${
                  plan.tone === "dark" ? "text-gray-200" : "text-gray-600"
                }`}
              >
                <CheckCircle2
                  className={`mt-0.5 shrink-0 ${
                    plan.tone === "dark" ? "text-orange-300" : "text-green-600"
                  }`}
                  size={16}
                />
                {feature}
              </div>
            ))}
          </div>

          <button
            className={`mt-7 w-full rounded-lg px-4 py-3 text-sm font-semibold transition ${
              plan.current
                ? "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                : plan.tone === "dark"
                ? "bg-white text-gray-950 hover:bg-orange-50"
                : "bg-[#F97316] text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
            }`}
          >
            {plan.current ? "Current plan" : plan.price === "Custom" ? "Contact sales" : "Choose plan"}
          </button>
        </div>
      );
    })}
  </div>
</section>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="rounded-lg border border-gray-200 bg-white">
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Billing History
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                View and download previous invoices.
              </p>
            </div>

            <button className="inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]">
              <Download size={17} />
              Export
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-6 py-4">Invoice</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Plan</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {invoice.id}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{invoice.date}</td>
                    <td className="px-6 py-4 text-gray-600">{invoice.plan}</td>
                    <td className="px-6 py-4 text-gray-600">{invoice.amount}</td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        {invoice.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button className="text-sm font-semibold text-[#F97316]">
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <CreditCard className="text-[#F97316]" size={22} />
              <h2 className="text-lg font-semibold text-gray-900">
                Payment Method
              </h2>
            </div>

            <div className="mt-5 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4">
              <p className="text-sm font-semibold text-gray-900">
                No payment method added
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Add a card or UPI method for quicker checkout.
              </p>
            </div>

            <button className="mt-4 w-full rounded-md border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]">
              Add payment method
            </button>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <FileText className="text-[#F97316]" size={22} />
              <h2 className="text-lg font-semibold text-gray-900">
                Billing Details
              </h2>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div>
                <p className="text-gray-500">Company</p>
                <p className="mt-1 font-medium text-gray-900">
                  Hospitality Pvt Ltd
                </p>
              </div>
              <div>
                <p className="text-gray-500">GST Number</p>
                <p className="mt-1 font-medium text-gray-900">Not added</p>
              </div>
              <div>
                <p className="text-gray-500">Billing email</p>
                <p className="mt-1 font-medium text-gray-900">
                  recruiter@example.com
                </p>
              </div>
            </div>

            <button className="mt-4 w-full rounded-md border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]">
              Edit billing details
            </button>
          </div>

          <div className="rounded-lg border border-green-100 bg-green-50 p-5">
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 text-green-600" size={21} />
              <div>
                <h2 className="font-semibold text-gray-900">
                  Secure payments
                </h2>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  Your billing information is encrypted and used only for recruiter purchases.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}