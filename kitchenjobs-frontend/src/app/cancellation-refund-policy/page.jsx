import {
  AlertTriangle,
  Clock3,
  CreditCard,
  FileText,
  Mail,
  RefreshCcw,
  ShieldCheck,
} from "lucide-react";

export const metadata = {
  title: "Cancellation & Refund Policy | KitchenJobs.in",
  description:
    "Read KitchenJobs.in cancellation and refund policy for eligible candidate and recruiter paid services.",
};

export default function CancellationRefundPolicy() {
  const policyCards = [
    {
      icon: RefreshCcw,
      title: "7-Day Refund Window",
      text: "Eligible paid services may be refunded when a valid refund request is raised within 7 calendar days from the payment date.",
    },
    {
      icon: CreditCard,
      title: "Original Payment Method",
      text: "Approved refunds are processed back to the original payment method, subject to bank and payment gateway timelines.",
    },
    {
      icon: Clock3,
      title: "Processing Timeline",
      text: "After approval, refunds are usually initiated within 7-10 business days. Bank settlement may take additional time.",
    },
    {
      icon: ShieldCheck,
      title: "Fair Usage",
      text: "Refund eligibility may be affected if paid credits, candidate unlocks, resume downloads, or premium services have already been used.",
    },
  ];

  const cancellationRules = [
    "Candidate and recruiter plans sold on KitchenJobs.in are currently prepaid, one-time purchases. They do not renew automatically and no future payment is taken unless you make another purchase.",
    "Recording a cancellation confirms that the current plan will end on its displayed expiry date. Paid access remains available through that date.",
    "Cancellation does not automatically refund a completed payment. A refund must be requested separately within the eligibility window below.",
    "If cancellation is requested within 7 calendar days of payment and the service is eligible, the refund request will be reviewed under this policy.",
  ];

  const refundRules = [
    "Refund requests must be raised within 7 calendar days from the payment date.",
    "The request must include the registered email or phone number, payment/order ID, plan name, payment date, and reason for refund.",
    "Refunds are available only for eligible paid plans or services purchased directly through KitchenJobs.in.",
    "KitchenJobs may verify usage history before approving a refund, including job posts used, candidate profiles unlocked, resume downloads, featured listings, interview credits, or other consumed services.",
  ];

  const nonRefundableItems = [
    "Payments where the 7-day refund window has expired.",
    "Used job credits, featured job credits, candidate unlocks, resume downloads, interview credits, or consumed premium features.",
    "Custom enterprise services, manual onboarding, bulk hiring campaigns, integrations, or branding work once started, unless a written agreement says otherwise.",
    "Accounts suspended or restricted for policy violation, misuse, fraud, spam, or unlawful activity.",
    "Taxes, gateway fees, bank charges, or third-party deductions where they are not reversible by the payment provider.",
  ];

  return (
    <main className="body-font bg-[#FFFBF7] text-[#111827]">
      <section className="relative overflow-hidden bg-[#FFF7ED]">
        <div className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/20 blur-[120px]" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
            <RefreshCcw size={16} />
            Payments & Refunds
          </span>

          <h1 className="heading-font mt-6 text-4xl font-extrabold tracking-tight md:text-5xl">
            Cancellation & Refund Policy
          </h1>

          <p className="mt-5 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
            This policy explains how cancellations and refunds work for paid
            KitchenJobs.in candidate plans, recruiter plans, credits, premium
            listings, and related paid services.
          </p>

          <p className="mt-4 text-sm font-semibold text-gray-700">
            Last updated: July 17, 2026
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="rounded-[2rem] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(249,115,22,0.08)] md:p-10">
          <div className="rounded-3xl border border-orange-100 bg-orange-50/70 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#F97316] shadow-sm">
                <FileText size={22} />
              </div>
              <div>
                <h2 className="heading-font text-2xl font-bold">
                  Simple policy: 7-day refund window
                </h2>
                <p className="mt-3 text-sm leading-8 text-gray-600 md:text-base">
                  If you purchase an eligible paid service from KitchenJobs.in,
                  you can request a refund within 7 calendar days from the
                  payment date. Refund approval depends on plan usage, service
                  consumption, account status, and payment verification.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {policyCards.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-orange-100 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_20px_45px_rgba(249,115,22,0.10)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                    <Icon size={22} />
                  </div>
                  <h3 className="heading-font mt-5 text-lg font-bold">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 space-y-10">
            <PolicySection title="1. Cancellation Policy" items={cancellationRules} />

            <PolicySection title="2. Refund Eligibility" items={refundRules} />

            <PolicySection
              title="3. Non-Refundable Cases"
              items={nonRefundableItems}
            />

            <div className="rounded-3xl border border-gray-200 bg-gray-50 p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-start">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#F97316] shadow-sm">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h2 className="heading-font text-xl font-bold">
                    4. Payment Gateway & Bank Timelines
                  </h2>
                  <p className="mt-3 text-sm leading-8 text-gray-600 md:text-base">
                    KitchenJobs.in may use payment gateway providers such as
                    CCAvenue to process payments. Once a refund is approved and
                    initiated, final credit to your bank account, card, UPI, or
                    wallet depends on the payment gateway and your bank or
                    payment provider.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-orange-100 bg-white p-6">
              <h2 className="heading-font text-xl font-bold">
                5. How to Request a Refund
              </h2>
              <p className="mt-3 text-sm leading-8 text-gray-600 md:text-base">
                To request a refund, email us within 7 calendar days of payment
                with your registered account details and payment information.
              </p>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-orange-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F97316]">
                    Required Details
                  </p>
                  <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-600">
                    <li>Registered email or phone number</li>
                    <li>Payment/order ID</li>
                    <li>Plan or service purchased</li>
                    <li>Payment date</li>
                    <li>Reason for refund request</li>
                  </ul>
                </div>

                <div className="rounded-2xl bg-gray-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500">
                    Contact
                  </p>
                  <a
                    href="mailto:support@kitchenjobs.in"
                    className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#F97316] hover:text-orange-700"
                  >
                    <Mail size={16} />
                    support@kitchenjobs.in
                  </a>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    Please use the same email address linked to your
                    KitchenJobs.in account whenever possible.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-6">
              <h2 className="heading-font text-xl font-bold">
                6. Business & Billing Entity
              </h2>
              <div className="mt-4 space-y-2 text-sm leading-7 text-gray-600 md:text-base">
                <p>
                  <span className="font-semibold text-gray-900">
                    BRAND COEUS c/o Rajeev Goyal
                  </span>
                </p>
                <p>
                  199-A East Azad Nagar, Street No-10, Delhi 110051, India.
                </p>
                <p>
                  <span className="font-semibold text-gray-900">GST:</span>{" "}
                  07AKJPG8100A3ZQ
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function PolicySection({ title, items }) {
  return (
    <section>
      <h2 className="heading-font text-xl font-bold">{title}</h2>
      <ul className="mt-4 space-y-3 text-sm leading-7 text-gray-600 md:text-base">
        {items.map((item) => (
          <li key={item} className="flex gap-3">
            <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#F97316]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

