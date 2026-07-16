"use client";

import { useEffect, useState } from "react";
import { Check, Crown, Sparkles, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { StateMessage } from "@/components/ui/kitchen";

const featureRows = [
  ["applicationsPerDay", "Job applications", (value) => value == null ? "Unlimited" : `${value} / day`],
  ["resumeUpload", "Resume upload"],
  ["resumeTemplateIds", "Resume templates", (value) => `${Array.isArray(value) ? value.length : 0} included`],
  ["resumePdfPrintsPerMonth", "PDF resume prints", (value) => value ? `${value} / month` : "Paid plans only"],
  ["aiResumeBuilder", "AI resume builder"],
  ["atsResumeScore", "ATS resume score"],
  ["resumeRewrite", "Resume rewrite"],
  ["coverLetterGenerator", "Cover letter generator"],
  ["interviewPrepAi", "Interview prep AI"],
  ["careerGuidanceAi", "Career guidance AI"],
  ["priorityApplications", "Priority applications"],
  ["premiumProfileBadge", "Premium profile badge"],
];

const money = (paise) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(paise || 0) / 100);

export default function CandidatePlansPage() {
  const [cycle, setCycle] = useState("monthly");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [invoice, setInvoice] = useState(null);
  const [notice, setNotice] = useState(() => {
    if (typeof window === "undefined") return "";
    const payment = new URLSearchParams(window.location.search).get("payment");
    if (payment === "success") return "Payment successful. Your candidate plan is active.";
    if (["failed", "cancelled"].includes(payment)) return "Payment was not completed. Your current plan has not changed.";
    return "";
  });

  useEffect(() => {
    Promise.all([apiFetch("/candidate/plans"), apiFetch("/candidate/billing/transactions")])
      .then(async ([plansResponse, transactionsResponse]) => { const [plansResult, transactionsResult] = await Promise.all([plansResponse.json().catch(() => ({})), transactionsResponse.json().catch(() => ({}))]); if (!plansResponse.ok) throw new Error(plansResult.message); setData(plansResult.data); if (transactionsResponse.ok) setTransactions(transactionsResult.data?.transactions || []); })
      .catch((requestError) => setError(requestError.message || "Unable to load candidate plans."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const receivePaymentResult = (event) => {
      if (event.origin !== window.location.origin || event.data?.type !== "kitchenjobs:candidate-payment-result") return;
      const payment = ["success", "failed", "cancelled"].includes(event.data.payment) ? event.data.payment : "failed";
      window.location.assign(`/candidate/plans?payment=${payment}`);
    };
    window.addEventListener("message", receivePaymentResult);
    return () => window.removeEventListener("message", receivePaymentResult);
  }, []);

  const checkout = (plan) => {
    window.location.assign(`/candidate/checkout?plan=${encodeURIComponent(plan.key)}&cycle=${encodeURIComponent(cycle)}`);
  };

  const viewInvoice = async (transactionId) => { try { const response = await apiFetch(`/candidate/billing/invoices/${transactionId}`); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.message); setInvoice(result.data?.invoice || null); } catch (requestError) { setError(requestError.message || "Unable to load invoice."); } };
  const refund = async (transactionId) => { const reason = window.prompt("Why are you requesting a refund?"); if (reason === null) return; try { const response = await apiFetch(`/candidate/billing/transactions/${transactionId}/refund`, { method: "POST", body: JSON.stringify({ reason }) }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.message); setTransactions((current) => current.map((item) => item.id === transactionId ? { ...item, status: "refund_requested", refundEligible: false } : item)); } catch (requestError) { setError(requestError.message || "Unable to request refund."); } };
  const reconcile = async (transactionId) => { try { const response = await apiFetch(`/candidate/billing/transactions/${transactionId}/reconcile`, { method: "POST" }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.message); window.location.reload(); } catch (requestError) { setError(requestError.message || "Unable to reconcile payment."); } };
  const cancelPlan = async () => { const reason = window.prompt("Why do you want to cancel renewal?"); if (reason === null) return; try { const response = await apiFetch("/candidate/billing/cancellation", { method: "POST", body: JSON.stringify({ reason }) }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.message); setNotice(result.message); } catch (requestError) { setError(requestError.message || "Unable to cancel plan."); } };

  if (loading) return <StateMessage type="loading" title="Loading candidate plans" />;
  if (!data) return <StateMessage type="error" title="Unable to load candidate plans" description={error} />;

  return <div className="space-y-7">
    <section className="overflow-hidden rounded-[32px] border border-orange-100 bg-white p-7 shadow-sm">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><p className="inline-flex items-center gap-2 text-sm font-bold text-orange-600"><Sparkles size={16} />Candidate plans</p><h1 className="mt-2 text-3xl font-black text-slate-950">Choose support for your job search</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Application allowances reset every day. Your resume remains yours on every plan.</p></div><div className="inline-flex w-fit rounded-xl bg-slate-100 p-1" role="group" aria-label="Billing cycle">{["monthly", "yearly"].map((item) => <button key={item} type="button" aria-pressed={cycle === item} onClick={() => setCycle(item)} className={`rounded-lg px-5 py-2 text-sm font-bold capitalize ${cycle === item ? "bg-white text-orange-600 shadow-sm" : "text-slate-500"}`}>{item}</button>)}</div></div>
    </section>
    {notice ? <p className={`rounded-2xl border p-4 text-sm font-semibold ${notice.startsWith("Payment successful") ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>{notice}</p> : null}
    {error ? <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p> : null}
    <section className="grid gap-5 xl:grid-cols-3">
      {data.plans.map((plan) => { const current = data.currentPlan?.key === plan.key; const featured = plan.key === "pro"; const price = cycle === "yearly" ? plan.yearlyAmount : plan.monthlyAmount; return <article key={plan.key} className={`relative rounded-[28px] border bg-white p-6 shadow-sm ${featured ? "border-orange-400 ring-4 ring-orange-50" : "border-slate-200"}`}>{featured ? <span className="absolute right-5 top-5 rounded-full bg-orange-100 px-3 py-1 text-xs font-black text-orange-700">POPULAR</span> : null}<div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">{plan.key === "premium" ? <Crown size={21} /> : <Sparkles size={21} />}</div><h2 className="mt-4 text-2xl font-black text-slate-950">{plan.name}</h2><p className="mt-3 text-3xl font-black text-slate-950">{money(price)}<span className="text-sm font-semibold text-slate-400">/{cycle === "yearly" ? "year" : "month"}</span></p><ul className="mt-6 space-y-3">{featureRows.map(([key, label, formatter]) => { const value = plan.entitlements[key]; const enabled = typeof value === "boolean" ? value : Array.isArray(value) ? value.length > 0 : value !== 0; return <li key={key} className="flex items-start gap-3 text-sm text-slate-600">{enabled ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}<span>{label}{formatter ? `: ${formatter(value)}` : ""}</span></li>; })}</ul><button type="button" disabled={current || plan.key === "free"} onClick={() => checkout(plan)} className={`mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-black ${current || plan.key === "free" ? "bg-slate-100 text-slate-500" : "bg-orange-500 text-white hover:bg-orange-600"} disabled:cursor-not-allowed disabled:opacity-70`}>{current ? "Current plan" : plan.key === "free" ? "Included" : `Choose ${plan.name}`}</button></article>; })}
    </section>
    {data.currentPlan?.key !== "free" ? <div className="flex justify-end"><button type="button" onClick={cancelPlan} className="text-sm font-bold text-red-600 underline underline-offset-4">Cancel renewal</button></div> : null}
    <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-black text-slate-950">Billing history</h2><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-500">{["Plan", "Cycle", "Amount", "Status", "Date", "Actions"].map((label) => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead><tbody>{transactions.length ? transactions.map((item) => <tr key={item.id} className="border-b"><td className="px-3 py-4 font-bold">{item.planName}</td><td className="px-3 py-4 capitalize">{item.billingCycle}</td><td className="px-3 py-4">{money(item.amount)}</td><td className="px-3 py-4 capitalize">{String(item.status).replaceAll("_", " ")}</td><td className="px-3 py-4">{new Date(item.createdAt).toLocaleDateString("en-IN")}</td><td className="px-3 py-4"><div className="flex gap-3">{["paid", "refund_requested", "refunded"].includes(item.status) ? <button type="button" onClick={() => viewInvoice(item.id)} className="font-bold text-orange-600">Invoice</button> : null}{item.refundEligible ? <button type="button" onClick={() => refund(item.id)} className="font-bold text-red-600">Refund</button> : null}{["created", "failed"].includes(item.status) ? <button type="button" onClick={() => reconcile(item.id)} className="font-bold text-blue-600">Check payment</button> : null}</div></td></tr>) : <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">No candidate payments yet.</td></tr>}</tbody></table></div></section>
    {invoice ? <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-xl font-black">Invoice {invoice.invoiceNumber}</h2><button type="button" onClick={() => window.print()} className="font-bold text-orange-600">Print</button></div><div className="mt-5 grid gap-3 text-sm sm:grid-cols-2"><p><strong>Plan:</strong> {invoice.plan?.name} ({invoice.plan?.billingCycle})</p><p><strong>Amount:</strong> {money(invoice.amount)}</p><p><strong>Order:</strong> {invoice.orderId}</p><p><strong>Status:</strong> {invoice.paymentStatus}</p><p><strong>Billed to:</strong> {invoice.billTo?.name}</p><p><strong>Email:</strong> {invoice.billTo?.email}</p></div></section> : null}
    <p className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-800"><strong>Trust note:</strong> Premium provides a membership badge. Identity and contact verification remain separate and require successful OTP verification.</p>
  </div>;
}
