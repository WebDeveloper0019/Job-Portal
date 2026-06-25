import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  IndianRupee,
  Mail,
  ReceiptText,
  Send,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

const invoices = [
  {
    id: "inv-kj-1024",
    number: "INV-KJ-1024",
    buyer: "Taj Hotels",
    recruiterId: "taj-hotels",
    contact: "Amit Malhotra",
    email: "hr@tajhotels.com",
    gst: "07AAACT1234F1Z5",
    address: "Connaught Place, New Delhi, India",
    plan: "Growth Plan",
    status: "Paid",
    gateway: "Razorpay",
    transactionId: "TXN-KJ-982341",
    invoiceDate: "24 Jun 2026",
    paidDate: "24 Jun 2026",
    subtotal: 4999,
    gstAmount: 900,
    total: 5899,
  },
  {
    id: "inv-kj-0988",
    number: "INV-KJ-0988",
    buyer: "The Oberoi",
    recruiterId: "the-oberoi",
    contact: "Priya HR Team",
    email: "hr@theoberoi.com",
    gst: "27AAACO1234F1Z8",
    address: "Nariman Point, Mumbai, India",
    plan: "Featured Job Boost",
    status: "Paid",
    gateway: "Razorpay",
    transactionId: "TXN-KJ-782112",
    invoiceDate: "22 Jun 2026",
    paidDate: "22 Jun 2026",
    subtotal: 1499,
    gstAmount: 270,
    total: 1769,
  },
];

const timeline = [
  ["Invoice Generated", "Invoice was generated after successful checkout.", "24 Jun 2026, 10:10 AM"],
  ["Payment Received", "Payment confirmed through Razorpay gateway.", "24 Jun 2026, 10:12 AM"],
  ["Invoice Emailed", "Invoice copy sent to recruiter billing email.", "24 Jun 2026, 10:13 AM"],
  ["Marked Paid", "Finance status updated as paid.", "24 Jun 2026, 10:15 AM"],
];

function money(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

function StatCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <Icon size={17} />
        </div>
        <div>
          <p className="text-[11px] font-medium text-gray-500">{title}</p>
          <h3 className="mt-0.5 text-sm font-bold text-gray-900">{value}</h3>
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, description, children, action }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          {description && <p className="mt-1 text-xs text-gray-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export default async function ViewInvoicePage({ params }) {
  const { id } = await params;
  const invoice = invoices.find((item) => item.id === id) || invoices[0];

  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <Link
          href="/admin/plans-payments/invoices"
          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
        >
          <ArrowLeft size={14} />
          Back to Invoices
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-medium text-orange-600">Invoice Details</p>
            <h1 className="mt-1 text-xl font-bold text-gray-900">{invoice.number}</h1>
            <p className="mt-1 text-xs text-gray-500">
              {invoice.buyer} • {invoice.plan} • Generated {invoice.invoiceDate}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-600">
                {invoice.status}
              </span>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-600">
                {invoice.gateway}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              <Download size={14} />
              Download PDF
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600">
              <Send size={14} />
              Email Invoice
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ReceiptText} title="Invoice No." value={invoice.number} />
        <StatCard icon={IndianRupee} title="Total Amount" value={money(invoice.total)} />
        <StatCard icon={CreditCard} title="Payment Status" value={invoice.status} />
        <StatCard icon={CalendarDays} title="Paid Date" value={invoice.paidDate} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          title="Buyer Information"
          description="Recruiter billing and GST details."
          action={
            <Link
              href={`/admin/users/recruiters/${invoice.recruiterId}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Recruiter →
            </Link>
          }
        >
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700">
              <Building2 size={13} className="text-gray-400" /> {invoice.buyer}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <UserCheck size={13} className="text-gray-400" /> {invoice.contact}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Mail size={13} className="text-gray-400" /> {invoice.email}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <ShieldCheck size={13} className="text-green-500" /> GST: {invoice.gst}
            </p>
            <p className="text-xs text-gray-600">{invoice.address}</p>
          </div>
        </SectionCard>

        <SectionCard title="Plan Details" description="Purchased subscription or paid service.">
          <div className="rounded-lg border border-orange-100 bg-orange-50 p-3">
            <p className="text-[11px] font-medium text-orange-600">Purchased Item</p>
            <h3 className="mt-1 text-base font-bold text-gray-900">{invoice.plan}</h3>
            <p className="mt-1 text-xs text-gray-600">
              Includes job credits, featured listing visibility and recruiter analytics.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Payment Information" description="Gateway and transaction reference.">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Gateway</span>
              <span className="text-xs font-bold text-gray-900">{invoice.gateway}</span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Transaction ID</span>
              <span className="text-xs font-bold text-gray-900">{invoice.transactionId}</span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Status</span>
              <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-600">
                {invoice.status}
              </span>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Invoice Breakdown" description="Taxable amount, GST and final invoice total.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                {["Item", "Qty", "Taxable Amount", "GST", "Total"].map((h) => (
                  <th key={h} className="px-3 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              <tr className="border-b border-gray-100">
                <td className="px-3 py-3 text-xs font-semibold text-gray-900">{invoice.plan}</td>
                <td className="px-3 py-3 text-xs text-gray-700">1</td>
                <td className="px-3 py-3 text-xs text-gray-700">{money(invoice.subtotal)}</td>
                <td className="px-3 py-3 text-xs text-gray-700">{money(invoice.gstAmount)}</td>
                <td className="px-3 py-3 text-xs font-bold text-gray-900">{money(invoice.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end">
          <div className="w-full max-w-xs space-y-2 rounded-lg border border-gray-100 bg-gray-50 p-3">
            <div className="flex justify-between text-xs text-gray-600">
              <span>Subtotal</span>
              <span>{money(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-600">
              <span>GST</span>
              <span>{money(invoice.gstAmount)}</span>
            </div>
            <div className="border-t border-gray-200 pt-2">
              <div className="flex justify-between text-sm font-bold text-gray-900">
                <span>Total</span>
                <span>{money(invoice.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Invoice Timeline" description="Finance activity history.">
          <div className="space-y-3">
            {timeline.map(([title, desc, time]) => (
              <div key={title} className="flex gap-3 rounded-lg border border-gray-100 p-3">
                <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                  <CheckCircle2 size={14} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-900">{title}</h4>
                  <p className="mt-1 text-xs text-gray-500">{desc}</p>
                  <p className="mt-1 text-[11px] font-medium text-gray-400">{time}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Admin Finance Notes" description="Internal finance notes and tax remarks.">
          <textarea
            rows={7}
            defaultValue={`${invoice.number} payment received successfully. GST invoice emailed to ${invoice.email}. No refund or dispute raised.`}
            className="w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
        </SectionCard>
      </div>

      <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
        <h3 className="text-sm font-bold text-gray-900">Connected Finance Flow</h3>
        <p className="mt-1 text-xs text-gray-600">
          Invoice page connects Plans & Payments → Recruiter → Subscription → Transaction, so admin can review complete billing history.
        </p>
      </div>
    </div>
  );
}