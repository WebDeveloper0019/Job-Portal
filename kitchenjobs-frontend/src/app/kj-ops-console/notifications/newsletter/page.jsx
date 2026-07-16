"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const date = (value) => value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "-";
export default function NewsletterAdminPage() {
  const [data, setData] = useState({ subscriptions: [], summary: {} });
  const [status, setStatus] = useState("all");
  const [error, setError] = useState("");
  useEffect(() => { apiFetch(`/admin/newsletter?status=${status}`).then(readApiJson).then((result) => setData(result.data || {})).catch((reason) => setError(reason.message)); }, [status]);
  return <div className="space-y-6"><div><h1 className="text-3xl font-black">Newsletter subscriptions</h1><p className="mt-2 text-sm text-gray-500">Footer newsletter consent and subscription audit.</p></div>{error ? <div className="rounded-xl bg-red-50 p-4 text-red-700">{error}</div> : null}<div className="grid gap-4 sm:grid-cols-3">{[["Total", data.summary?.total], ["Subscribed", data.summary?.subscribed], ["Unsubscribed", data.summary?.unsubscribed]].map(([label, value]) => <div key={label} className="rounded-2xl border bg-white p-5"><p className="text-sm text-gray-500">{label}</p><p className="mt-2 text-2xl font-black">{value || 0}</p></div>)}</div><section className="overflow-x-auto rounded-2xl border bg-white p-6"><div className="flex items-center justify-between"><h2 className="text-xl font-black">Subscribers</h2><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="all">All</option><option value="subscribed">Subscribed</option><option value="unsubscribed">Unsubscribed</option></select></div><table className="mt-4 w-full min-w-[800px] text-left text-sm"><thead><tr>{["Email", "Account", "Status", "Consent date", "Policy", "Source"].map((label) => <th key={label} className="border-b p-3">{label}</th>)}</tr></thead><tbody>{(data.subscriptions || []).map((item) => <tr key={item._id}><td className="border-b p-3 font-semibold">{item.email}</td><td className="border-b p-3">{item.user?.name || "Guest"}</td><td className="border-b p-3 capitalize">{item.status}</td><td className="border-b p-3">{date(item.consent?.acceptedAt)}</td><td className="border-b p-3">{item.consent?.policyVersion}</td><td className="border-b p-3 capitalize">{item.consent?.source}</td></tr>)}</tbody></table></section></div>;
}
