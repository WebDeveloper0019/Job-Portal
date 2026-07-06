"use client";

import { useEffect, useState } from "react";
import { CreditCard, IndianRupee, Loader2, RefreshCcw } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatNumber = (value = 0) => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "-";

function StatCard({ title, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-600">
        <Icon size={21} />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-1 text-2xl font-black text-gray-900">{value}</p>
    </div>
  );
}

export default function RevenueReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin/reports/revenue");
        const result = await readApiJson(response, "Unable to load revenue reports.");
        setData(result.data || null);
      } catch (requestError) {
        setError(requestError.message || "Unable to load revenue reports.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = data?.stats || {};

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Reports</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Revenue Reports</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">Live billing and transaction reporting from recruiter payments.</p>
      </div>

      {loading ? <div className="rounded-2xl bg-white p-8 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" /></div> : null}
      {error ? <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

      {!loading && data ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Revenue" value={`₹${formatNumber(stats.revenue)}`} icon={IndianRupee} />
            <StatCard title="Paid transactions" value={formatNumber(stats.paid)} icon={CreditCard} />
            <StatCard title="All transactions" value={formatNumber(stats.totalTransactions)} icon={CreditCard} />
            <StatCard title="Refunded" value={`₹${formatNumber(stats.refunded)}`} icon={RefreshCcw} />
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-black text-gray-900">Recent transactions</h2>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    {["Plan", "Recruiter", "Amount", "Status", "Created"].map((heading) => (
                      <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(data.recentTransactions || []).map((transaction) => (
                    <tr key={transaction.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                      <td className="px-4 py-4 text-sm font-bold text-gray-900">{transaction.planName || transaction.planKey || "-"}</td>
                      <td className="px-4 py-4 text-sm text-gray-700">{transaction.user?.email || transaction.recruiter?.companyName || "-"}</td>
                      <td className="px-4 py-4 text-sm font-bold text-gray-900">₹{formatNumber(transaction.amount)}</td>
                      <td className="px-4 py-4"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{transaction.status}</span></td>
                      <td className="px-4 py-4 text-sm text-gray-700">{formatDate(transaction.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
