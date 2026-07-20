"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CreditCard, IndianRupee, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatCurrency = (amount = 0) => `₹${new Intl.NumberFormat("en-IN").format(Number(amount || 0) / 100)}`;
const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "-";

export default function AdminInvoiceDetailPage() {
  const params = useParams();
  const invoiceId = params?.id;
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInvoice = useCallback(async () => {
    if (!invoiceId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/admin/payments/invoices/${invoiceId}`);
      const result = await readApiJson(response, "Unable to load invoice.");
      setInvoice(result.data?.invoice || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load invoice.");
      setInvoice(null);
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    const timer = window.setTimeout(loadInvoice, 0);
    return () => window.clearTimeout(timer);
  }, [loadInvoice]);

  if (loading) {
    return <div className="grid min-h-[420px] place-items-center rounded-2xl bg-white"><Loader2 className="h-8 w-8 animate-spin text-orange-600" /></div>;
  }

  if (!invoice) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <Link href="/kj-ops-console/plans-payments/invoices" className="inline-flex items-center gap-2 text-sm font-bold text-red-700"><ArrowLeft size={16} /> Back to invoices</Link>
        <h1 className="mt-4 text-2xl font-black text-red-900">Invoice not found</h1>
        <p className="mt-2 text-sm text-red-700">{error || "This invoice is unavailable."}</p>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <Link href="/kj-ops-console/plans-payments/invoices" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600"><ArrowLeft size={16} /> Back to invoices</Link>
        <p className="mt-5 text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Invoice Detail</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">{invoice.invoice?.number || invoice.orderId}</h1>
        <p className="mt-2 text-sm text-gray-500">{invoice.planName || invoice.planKey} · {invoice.provider}</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><IndianRupee className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Amount</p><p className="text-2xl font-black">{formatCurrency(invoice.amount)}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><CreditCard className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Payment status</p><p className="text-2xl font-black">{invoice.status}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><CreditCard className="text-orange-600" /><p className="mt-4 text-sm text-gray-500">Invoice status</p><p className="text-2xl font-black">{invoice.invoiceStatus}</p></div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-gray-900">Billing information</h2>
          <div className="mt-5 space-y-3 text-sm text-gray-700">
            <p>Account: <span className="font-black capitalize">{invoice.accountType || "recruiter"}</span></p>
            <p>Customer: <span className="font-black">{invoice.user?.email || invoice.recruiter?.companyName || "-"}</span></p>
            <p>Order ID: <span className="font-black">{invoice.orderId || "-"}</span></p>
            <p>Payment reference: <span className="font-black">{invoice.paymentReference || "-"}</span></p>
            <p>Paid at: <span className="font-black">{formatDate(invoice.paidAt)}</span></p>
            <p>Created: <span className="font-black">{formatDate(invoice.createdAt)}</span></p>
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-gray-900">Refund information</h2>
          <div className="mt-5 space-y-3 text-sm text-gray-700">
            <p>Status: <span className="font-black">{invoice.refund?.reviewedAt ? "reviewed" : invoice.refund?.requestedAt ? "requested" : "none"}</span></p>
            <p>Reason: <span className="font-black">{invoice.refund?.reason || "-"}</span></p>
            <p>Admin note: <span className="font-black">{invoice.refund?.adminNote || "-"}</span></p>
            <p>Gateway ref: <span className="font-black">{invoice.refund?.gatewayReference || "-"}</span></p>
          </div>
        </div>
        {invoice.invoice?.details ? <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-2"><h2 className="text-lg font-black text-gray-900">Tax breakdown</h2><div className="mt-5 grid gap-3 text-sm text-gray-700 sm:grid-cols-2 lg:grid-cols-4"><p>Taxable value: <span className="font-black">{formatCurrency(invoice.invoice.details.totals?.taxableAmount)}</span></p><p>Discount: <span className="font-black">{formatCurrency(invoice.invoice.details.totals?.discount)}</span></p><p>CGST / SGST: <span className="font-black">{formatCurrency((invoice.invoice.details.totals?.cgst || 0) + (invoice.invoice.details.totals?.sgst || 0))}</span></p><p>IGST: <span className="font-black">{formatCurrency(invoice.invoice.details.totals?.igst)}</span></p><p>Customer GSTIN: <span className="font-black">{invoice.invoice.details.customer?.gstin || "B2C / unregistered"}</span></p><p>Place of supply: <span className="font-black">{invoice.invoice.details.placeOfSupply?.state || "-"}</span></p><p>SAC: <span className="font-black">{invoice.invoice.details.lineItems?.[0]?.sac || "-"}</span></p><p>PDF emailed: <span className="font-black">{invoice.invoice?.sentAt ? "Yes" : "Pending retry"}</span></p></div></div> : null}
      </div>
    </div>
  );
}
