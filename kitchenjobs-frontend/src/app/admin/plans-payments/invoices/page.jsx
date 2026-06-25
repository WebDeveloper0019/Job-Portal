import {
  Search,
  Filter,
  Download,
  Eye,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock3,
  FileText,
  ReceiptText,
  IndianRupee,
  Mail,
  Phone,
  CalendarClock,
  Crown,
  BadgeCheck,
  Send,
} from "lucide-react";
import Link from "next/link";

const stats = [
  { title: "Total Invoices", value: "4,826", change: "+22.4%", icon: FileText },
  { title: "Paid Invoices", value: "4,412", change: "+19.8%", icon: CheckCircle2 },
  { title: "Pending Invoices", value: "186", change: "+6.2%", icon: Clock3 },
  { title: "Invoice Revenue", value: "₹8.74L", change: "+24.6%", icon: IndianRupee },
];

const invoices = [
  {
    invoiceNo: "INV-KJ-2026-00124",
    transactionId: "TXN-KJ-24062101",
    user: "Rahul Sharma",
    email: "rahul.sharma@example.com",
    phone: "+91 98765 43210",
    plan: "Premium",
    billing: "Yearly",
    amount: "₹4,999",
    issueDate: "21 Jun 2026",
    dueDate: "21 Jun 2026",
    paymentStatus: "Paid",
    invoiceStatus: "Generated",
  },
  {
    invoiceNo: "INV-KJ-2026-00125",
    transactionId: "TXN-KJ-24062102",
    user: "Priya Mehta",
    email: "priya.mehta@example.com",
    phone: "+91 98765 11223",
    plan: "Pro",
    billing: "Monthly",
    amount: "₹199",
    issueDate: "21 Jun 2026",
    dueDate: "21 Jun 2026",
    paymentStatus: "Paid",
    invoiceStatus: "Sent",
  },
  {
    invoiceNo: "INV-KJ-2026-00126",
    transactionId: "TXN-KJ-24062103",
    user: "Aman Verma",
    email: "aman.verma@example.com",
    phone: "+91 99887 76655",
    plan: "Premium",
    billing: "Monthly",
    amount: "₹499",
    issueDate: "20 Jun 2026",
    dueDate: "20 Jun 2026",
    paymentStatus: "Failed",
    invoiceStatus: "Pending",
  },
  {
    invoiceNo: "INV-KJ-2026-00127",
    transactionId: "TXN-KJ-24062104",
    user: "Neha Kapoor",
    email: "neha.kapoor@example.com",
    phone: "+91 91234 56780",
    plan: "Pro",
    billing: "Yearly",
    amount: "₹1,499",
    issueDate: "19 Jun 2026",
    dueDate: "19 Jun 2026",
    paymentStatus: "Refunded",
    invoiceStatus: "Cancelled",
  },
];

export default function AdminInvoicesPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">
            Plans & Payments
          </p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Invoices</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Manage subscription invoices, payment receipts, billing records,
            invoice delivery and transaction-linked tax documents for Pro and
            Premium candidate plans.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <Send size={14} />
            Send Pending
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
                    item.title === "Pending Invoices"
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
              Invoice Management
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Review invoice numbers, transaction references, plan billing,
              payment state and delivery status.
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
                placeholder="Search invoices..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-60"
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
                <th className="px-3 py-3 font-semibold">Invoice</th>
                <th className="px-3 py-3 font-semibold">User</th>
                <th className="px-3 py-3 font-semibold">Contact</th>
                <th className="px-3 py-3 font-semibold">Plan</th>
                <th className="px-3 py-3 font-semibold">Billing</th>
                <th className="px-3 py-3 font-semibold">Amount</th>
                <th className="px-3 py-3 font-semibold">Issue Date</th>
                <th className="px-3 py-3 font-semibold">Due Date</th>
                <th className="px-3 py-3 font-semibold">Payment</th>
                <th className="px-3 py-3 font-semibold">Invoice</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {invoices.map((item) => (
                <tr
                  key={item.invoiceNo}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <p className="text-xs font-semibold text-gray-900">
                      {item.invoiceNo}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {item.transactionId}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 font-bold text-orange-700">
                        {item.user.charAt(0)}
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-gray-900">
                          {item.user}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          Candidate
                        </p>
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

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.plan === "Premium"
                          ? "bg-orange-50 text-orange-600"
                          : "bg-blue-50 text-blue-600"
                      }`}
                    >
                      {item.plan === "Premium" ? (
                        <Crown size={12} />
                      ) : (
                        <BadgeCheck size={12} />
                      )}
                      {item.plan}
                    </span>
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">
                    {item.billing}
                  </td>

                  <td className="px-3 py-3 text-xs font-semibold text-gray-900">
                    {item.amount}
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <CalendarClock size={12} className="text-gray-400" />
                      {item.issueDate}
                    </p>
                  </td>

                  <td className="px-3 py-3 text-xs text-gray-700">
                    {item.dueDate}
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.paymentStatus === "Paid"
                          ? "bg-green-50 text-green-600"
                          : item.paymentStatus === "Failed"
                          ? "bg-red-50 text-red-600"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {item.paymentStatus}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.invoiceStatus === "Generated" ||
                        item.invoiceStatus === "Sent"
                          ? "bg-green-50 text-green-600"
                          : item.invoiceStatus === "Pending"
                          ? "bg-yellow-50 text-yellow-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      <ReceiptText size={12} />
                      {item.invoiceStatus}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                       <Link href={`/admin/plans-payments/invoices/${invoices.id}`}>
                        <FileText size={14} />
                      </Link>
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-green-600 transition hover:bg-green-50">
                        <Download size={13} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-blue-600 transition hover:bg-blue-50">
                        <Send size={13} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-500 transition hover:bg-gray-50">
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
          <h3 className="text-sm font-bold text-gray-900">Invoice Rule</h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Generate invoices only after successful subscription payments and
            link every invoice with its transaction reference.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Payment Dependency
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Failed payments should keep invoice status pending until the
            transaction is completed or retried successfully.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Delivery Tracking
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Paid invoices should be available for download and also sent by
            email after successful payment confirmation.
          </p>
        </div>
      </div>
    </div>
  );
}