"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  FileText,
  IndianRupee,
  Loader2,
  RefreshCcw,
  Search,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const statusOptions = [
  ["all", "All"],
  ["created", "Pending"],
  ["paid", "Paid"],
  ["failed", "Failed"],
  ["cancelled", "Cancelled"],
  ["refunded", "Refunded"],
  ["refund_pending", "Refund Pending Settlement"],
];

const statusStyles = {
  paid: "bg-green-50 text-green-700",
  created: "bg-yellow-50 text-yellow-700",
  failed: "bg-red-50 text-red-700",
  cancelled: "bg-gray-100 text-gray-700",
  refunded: "bg-purple-50 text-purple-700",
  refund_pending: "bg-orange-50 text-orange-700",
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const formatRupees = (amount) => {
  const paise = Number(amount || 0);
  const digits = Math.abs(paise) % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(paise / 100);
};

const formatStatus = (value = "") =>
  String(value || "").replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

function StatCard({ title, value, icon: Icon, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-green-50 text-green-700"
      : tone === "yellow"
        ? "bg-yellow-50 text-yellow-700"
        : "bg-orange-50 text-orange-700";

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className={`grid h-10 w-10 place-items-center rounded-lg ${toneClass}`}>
        <Icon size={18} />
      </div>
      <p className="mt-4 text-xs font-medium text-gray-500">{title}</p>
      <h3 className="mt-1 text-xl font-bold text-gray-900">{value}</h3>
    </div>
  );
}

export default function AdminInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [stats, setStats] = useState({});
  const [pagination, setPagination] = useState({});
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (status !== "all") query.set("status", status);
      if (keyword.trim()) query.set("keyword", keyword.trim());

      const response = await apiFetch(`/admin/payments/invoices?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load invoices.");
      setInvoices(result.data?.invoices || []);
      setStats(result.data?.stats || {});
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load invoices.");
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(fetchInvoices, 250);
    return () => window.clearTimeout(timer);
  }, [fetchInvoices]);

  const statCards = useMemo(
    () => [
      { title: "Total Invoices", value: stats.total || 0, icon: FileText },
      { title: "Paid Invoices", value: stats.paid || 0, icon: CheckCircle2, tone: "green" },
      { title: "Pending Invoices", value: stats.pending || 0, icon: Clock3, tone: "yellow" },
      { title: "Invoice Revenue", value: formatRupees(stats.revenue), icon: IndianRupee },
    ],
    [stats]
  );

  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Plans & Payments</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Invoices</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Unified candidate and recruiter tax invoices from successful CCAvenue payments.
          </p>
        </div>
        <button
          onClick={fetchInvoices}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600"
        >
          <RefreshCcw size={14} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">Invoice Management</h2>
            <p className="mt-1 text-xs text-gray-500">
              {loading
                ? "Loading invoices..."
                : `${pagination.total || invoices.length} invoice(s)`}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                type="text"
                placeholder="Search invoice, order, plan..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-64"
              />
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none"
            >
              {statusOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">Invoice</th>
                <th className="px-3 py-3 font-semibold">Customer</th>
                <th className="px-3 py-3 font-semibold">Plan</th>
                <th className="px-3 py-3 font-semibold">Amount</th>
                <th className="px-3 py-3 font-semibold">Issue Date</th>
                <th className="px-3 py-3 font-semibold">Payment</th>
                <th className="px-3 py-3 font-semibold">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-gray-500">
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-orange-500" />
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-gray-500">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                invoices.map((item) => (
                  <tr key={item.id} className="border-b border-gray-100 transition hover:bg-orange-50/40">
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-gray-900">{item.invoice?.number}</p>
                      <p className="text-[11px] text-gray-500">{item.orderId}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-gray-900">
                        {item.recruiter?.companyName || item.user?.name || (item.accountType === "candidate" ? "Candidate" : "Recruiter")}
                      </p>
                      <p className="text-[11px] text-gray-500">{item.user?.email || "-"}</p>
                      <p className="text-[10px] font-bold uppercase text-orange-600">{item.accountType}</p>
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-gray-800">
                      {item.planName}
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-gray-900">
                      {formatRupees(item.amount)}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {formatDate(item.invoice?.generatedAt || item.paidAt || item.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          statusStyles[item.status] || "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {formatStatus(item.status)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold capitalize text-gray-700">
                      {item.invoiceStatus}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
