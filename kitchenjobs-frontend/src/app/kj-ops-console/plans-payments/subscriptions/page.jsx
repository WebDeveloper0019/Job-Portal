"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Building2, Loader2, Search, UserRound } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "-";

export default function AdminSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [stats, setStats] = useState(null);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [accountType, setAccountType] = useState("recruiter");
  const [refundRequests, setRefundRequests] = useState([]);

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50", accountType });
      if (keyword.trim()) query.set("keyword", keyword.trim());
      const response = await apiFetch(`/admin/subscriptions?${query.toString()}`);
      const result = await readApiJson(response, "Unable to load subscriptions.");
      setSubscriptions(result.data?.subscriptions || []);
      setStats(result.data?.stats || null);
      setRefundRequests(result.data?.refundRequests || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load subscriptions.");
      setSubscriptions([]);
    } finally {
      setLoading(false);
    }
  }, [keyword, accountType]);

  const updateCandidatePlan = async (item) => {
    const name = window.prompt("Plan: free, pro or premium", String(item.plan?.name || "free").toLowerCase());
    if (!name) return;
    const billingCycle = name.toLowerCase() === "free" ? "free" : window.prompt("Billing cycle: monthly or yearly", item.plan?.billingCycle || "monthly");
    if (!billingCycle) return;
    try { const response = await apiFetch(`/admin/subscriptions/candidates/${item.id}`, { method: "PATCH", body: JSON.stringify({ name, billingCycle }) }); const result = await readApiJson(response, "Unable to update candidate plan."); setSubscriptions((current) => current.map((row) => row.id === item.id ? { ...row, plan: result.data?.plan || row.plan } : row)); }
    catch (requestError) { setError(requestError.message || "Unable to update candidate plan."); }
  };

  const reviewRefund = async (item, decision) => {
    const adminNote = window.prompt(`${decision === "approve" ? "Approve" : "Reject"} refund. Add an admin note:`, "");
    if (adminNote === null) return;
    const gatewayReference = decision === "approve" ? window.prompt("Enter the confirmed CCAvenue refund reference:", "") : "";
    if (decision === "approve" && !gatewayReference) return;
    try { const response = await apiFetch(`/admin/payments/candidate-transactions/${item.id}/refund`, { method: "PATCH", body: JSON.stringify({ decision, adminNote, gatewayReference }) }); await readApiJson(response, "Unable to review candidate refund."); setRefundRequests((current) => current.filter((request) => request.id !== item.id)); }
    catch (requestError) { setError(requestError.message || "Unable to review candidate refund."); }
  };

  useEffect(() => {
    const timer = window.setTimeout(loadSubscriptions, 250);
    return () => window.clearTimeout(timer);
  }, [loadSubscriptions]);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Plans & Payments</p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">Subscription management</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">Review recruiter and candidate plans, expiry and cancellation state.</p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-black text-gray-900">Subscriptions</h2>
            <p className="mt-1 text-sm text-gray-500">Total: {stats?.total || 0}</p>
          </div>
          <div className="flex flex-wrap gap-2">{["recruiter", "candidate"].map((type) => <button key={type} type="button" onClick={() => setAccountType(type)} className={`rounded-xl px-4 py-2 text-sm font-bold capitalize ${accountType === type ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-600"}`}>{type}s</button>)}</div><label className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Search company, plan..." className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100 sm:w-80" />
          </label>
        </div>

        {error ? <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[960px] text-left">
            <thead><tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">{(accountType === "candidate" ? ["Candidate", "Contact", "Plan", "Billing", "Profile", "Expires", "Action"] : ["Company", "Recruiter", "Plan", "Credits", "Verification", "Expires", "Cancellation"]).map((h) => <th key={h} className="px-4 py-4 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={7} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-orange-600" /></td></tr> : null}
              {!loading && subscriptions.length === 0 ? <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-500">No subscriptions found.</td></tr> : null}
              {!loading && accountType === "candidate" && subscriptions.map((item) => <tr key={item.id} className="border-b border-gray-100"><td className="px-4 py-4"><span className="flex items-center gap-2 font-bold"><UserRound size={16} className="text-orange-600" />{item.user?.name || "Candidate"}</span></td><td className="px-4 py-4 text-sm">{item.user?.email || item.user?.phone || "-"}</td><td className="px-4 py-4 font-black capitalize">{item.plan?.name || "free"}</td><td className="px-4 py-4 text-sm capitalize">{item.plan?.billingCycle || "free"}</td><td className="px-4 py-4 text-sm">{item.profileCompletion || 0}%</td><td className="px-4 py-4 text-sm">{formatDate(item.plan?.expiresAt)}</td><td className="px-4 py-4"><button type="button" onClick={() => updateCandidatePlan(item)} className="font-bold text-orange-600">Edit plan</button></td></tr>)}
              {!loading && accountType === "recruiter" && subscriptions.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-orange-50/30">
                  <td className="px-4 py-4">
                    <Link href={`/kj-ops-console/users/recruiters/${item.id}`} className="flex items-center gap-2 font-bold text-gray-900 hover:text-orange-600">
                      <Building2 size={16} className="text-orange-600" /> {item.companyName}
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-700">{item.user?.email || "-"}</td>
                  <td className="px-4 py-4 text-sm font-black text-gray-900">{item.plan?.name || "Free"}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{item.plan?.availableJobCredits ?? 0} job · {item.plan?.candidateUnlocks ?? 0} unlocks</td>
                  <td className="px-4 py-4"><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">{item.verificationStatus}</span></td>
                  <td className="px-4 py-4 text-sm text-gray-700">{formatDate(item.plan?.expiresAt)}</td>
                  <td className="px-4 py-4 text-sm text-gray-700">{item.plan?.cancellation?.status || "none"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {accountType === "candidate" && refundRequests.length ? <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-black text-amber-900">Candidate refund requests</h2><div className="mt-4 space-y-3">{refundRequests.map((item) => <div key={item.id} className="flex flex-col gap-3 rounded-xl bg-white p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-gray-900">{item.user?.email || item.user?.name} · {item.planName} · ₹{(Number(item.amount || 0) / 100).toLocaleString("en-IN")}</p><p className="mt-1 text-sm text-gray-500">{item.reason || "No reason supplied"}</p></div><div className="flex gap-2"><button type="button" onClick={() => reviewRefund(item, "approve")} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white">Approve</button><button type="button" onClick={() => reviewRefund(item, "reject")} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white">Reject</button></div></div>)}</div></section> : null}
    </div>
  );
}
