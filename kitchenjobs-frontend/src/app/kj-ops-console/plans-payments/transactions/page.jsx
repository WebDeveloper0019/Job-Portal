"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Loader2,
  RefreshCcw,
  Search,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const statusOptions = [
  ["all", "All"],
  ["created", "Created"],
  ["paid", "Paid"],
  ["failed", "Failed"],
  ["cancelled", "Cancelled"],
  ["expired", "Expired"],
  ["refund_requested", "Refund Requested"],
  ["refund_pending", "Refund Pending Settlement"],
  ["refunded", "Refunded"],
  ["refund_rejected", "Refund Rejected"],
];

const statusStyles = {
  paid: "bg-green-50 text-green-700",
  created: "bg-blue-50 text-blue-700",
  failed: "bg-red-50 text-red-700",
  cancelled: "bg-gray-100 text-gray-700",
  expired: "bg-gray-100 text-gray-700",
  refund_requested: "bg-yellow-50 text-yellow-700",
  refund_pending: "bg-orange-50 text-orange-700",
  refunded: "bg-purple-50 text-purple-700",
  refund_rejected: "bg-red-50 text-red-700",
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const formatStatus = (value = "") =>
  String(value || "").replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

const formatRupees = (amount) => {
  const paise = Number(amount || 0);
  const digits = Math.abs(paise) % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(paise / 100);
};

function StatCard({ title, value, icon: Icon, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-green-50 text-green-700"
      : tone === "red"
        ? "bg-red-50 text-red-700"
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

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState({});
  const [pagination, setPagination] = useState({});
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50" });
      if (status !== "all") query.set("status", status);
      if (keyword.trim()) query.set("keyword", keyword.trim());

      const response = await apiFetch(`/admin/payments/transactions?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load payment transactions.");
      setTransactions(result.data?.transactions || []);
      setStats(result.data?.stats || {});
      setPagination(result.data?.pagination || {});
    } catch (requestError) {
      setError(requestError.message || "Unable to load payment transactions.");
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, status]);

  useEffect(() => {
    const timer = window.setTimeout(fetchTransactions, 250);
    return () => window.clearTimeout(timer);
  }, [fetchTransactions]);

  const statCards = useMemo(
    () => [
      { title: "Payment Attempts", value: stats.total || 0, icon: CreditCard },
      { title: "Successful Payments", value: stats.successful || 0, icon: CheckCircle2, tone: "green" },
      { title: "Failed Payments", value: stats.failed || 0, icon: XCircle, tone: "red" },
      { title: "Net Revenue (excl. GST)", value: formatRupees(stats.revenue), icon: IndianRupee },
    ],
    [stats]
  );

  const reviewRefund = async (transaction, action) => {
    const adminNote = window.prompt(
      action === "approve"
        ? "Approval note for this refund:"
        : action === "settle"
          ? "Settlement note:"
          : "Reason for rejecting this refund?"
    );
    if (adminNote === null) return;
    const gatewayReference = action === "settle" ? window.prompt("Enter the confirmed CCAvenue refund reference:", "") : "";
    if (action === "settle" && !gatewayReference) return;

    setActionId(`${action}-${transaction.id}`);
    setError("");
    setMessage("");
    try {
      const candidateRefund = transaction.accountType === "candidate";
      const response = await apiFetch(
        candidateRefund
          ? `/admin/payments/candidate-transactions/${transaction.id}/refund`
          : `/admin/payments/transactions/${transaction.id}/refund`,
        {
          method: "PATCH",
          body: JSON.stringify({
            ...(candidateRefund ? { decision: action } : { action }),
            adminNote,
            gatewayReference,
          }),
        }
      );
      const result = await readApiJson(response, "Unable to update refund.");
      setMessage(result.message || "Refund updated.");
      await fetchTransactions();
    } catch (requestError) {
      setError(requestError.message || "Unable to update refund.");
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">Plans & Payments</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Transactions</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Live recruiter plan payments, CCAvenue sessions, refund requests,
            and transaction status.
          </p>
        </div>
        <button
          onClick={fetchTransactions}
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

      {message && (
        <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Payment Transaction Log
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {loading
                ? "Loading transactions..."
                : `${pagination.total || transactions.length} transaction(s)`}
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
                placeholder="Search order, invoice, plan..."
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
                <th className="px-3 py-3 font-semibold">Transaction</th>
                <th className="px-3 py-3 font-semibold">Recruiter</th>
                <th className="px-3 py-3 font-semibold">Plan</th>
                <th className="px-3 py-3 font-semibold">Amount</th>
                <th className="px-3 py-3 font-semibold">Provider</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-gray-500">
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-orange-500" />
                    Loading transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-gray-500">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((item) => (
                  <tr key={item.id} className="border-b border-gray-100 transition hover:bg-orange-50/40">
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-gray-900">{item.orderId}</p>
                      <p className="text-[11px] text-gray-500">{item.invoice?.number}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-gray-900">
                      {item.user?.historical ? "Deleted account — historical billing record" : item.recruiter?.companyName || item.user?.name || (item.accountType === "candidate" ? "Candidate" : "Recruiter")}
                      </p>
                      <p className="text-[11px] text-gray-500">{item.user?.email || "-"}</p>
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-gray-800">
                      {item.planName}
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-gray-900">
                      {formatRupees(item.amount)}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">{item.provider}</td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {formatDate(item.paidAt || item.createdAt)}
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
                    <td className="px-3 py-3">
                      {item.status === "refund_requested" && item.provider !== "promotion" && Number(item.amount || 0) > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => reviewRefund(item, "approve")}
                            disabled={actionId === `approve-${item.id}`}
                            className="rounded-lg bg-green-600 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
                          >
                            Approve refund
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewRefund(item, "reject")}
                            disabled={actionId === `reject-${item.id}`}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-[11px] font-bold text-red-600 disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </div>
                      ) : item.status === "refund_pending" && item.provider !== "promotion" && Number(item.amount || 0) > 0 ? (
                        <button
                          type="button"
                          onClick={() => reviewRefund(item, "settle")}
                          disabled={actionId === `settle-${item.id}`}
                          className="rounded-lg bg-orange-600 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
                        >
                          Mark gateway refund settled
                        </button>
                      ) : (
                        <span className="text-[11px] text-gray-400">No action</span>
                      )}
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
