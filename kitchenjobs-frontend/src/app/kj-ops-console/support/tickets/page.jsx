"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const statuses = ["new", "in_progress", "waiting_on_user", "waiting_on_support", "resolved", "closed", "spam"];
const priorities = ["urgent", "high", "normal"];
const categories = ["account", "job_search", "application", "recruiting", "billing", "technical", "safety", "other"];
const label = (value) => String(value || "").replaceAll("_", " ");
const dueLabel = (ticket, now) => {
  if (ticket.firstRespondedAt) return "Responded";
  if (!ticket.responseDueAt) return "Not set";
  const due = new Date(ticket.responseDueAt);
  return due.getTime() < now ? `Overdue · ${due.toLocaleString("en-IN")}` : `Due ${due.toLocaleString("en-IN")}`;
};

export default function AdminSupportTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ status: "", priority: "", category: "", accountType: "", assignedTo: "" });
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkedAt, setCheckedAt] = useState(0);
  const setFilter = (name, value) => { setFilters((current) => ({ ...current, [name]: value })); setPagination((current) => ({ ...current, page: 1 })); };
  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(pagination.page), limit: "25" });
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    if (keyword.trim()) params.set("q", keyword.trim());
    return params.toString();
  }, [pagination.page, filters, keyword]);

  useEffect(() => { apiFetch("/admin/support/agents").then((response) => response.json()).then((result) => setAgents(result.data?.agents || [])).catch(() => {}); }, []);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await apiFetch(`/admin/support/tickets?${query}`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Unable to load support tickets.");
        if (active) { setTickets(result.data?.tickets || []); setPagination((current) => ({ ...current, ...(result.data?.pagination || {}) })); setCheckedAt(Date.now()); setError(""); }
      } catch (requestError) { if (active) setError(requestError.message); }
      finally { if (active) setLoading(false); }
    }, keyword ? 250 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, keyword]);

  return <div className="space-y-5 text-[13px]">
    <header className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">Support</p><h1 className="mt-1 text-2xl font-black">Ticket inbox</h1><p className="mt-1.5 text-sm text-gray-500">Urgent requests appear first. Filter, assign and track response deadlines from one queue.</p></header>
    {error ? <div className="rounded-xl bg-red-50 p-4 font-bold text-red-700">{error}</div> : null}
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col justify-between gap-3 xl:flex-row"><div><h2 className="font-black">{pagination.total || 0} requests</h2><p className="text-xs text-gray-500">Priority and newest activity determine queue order.</p></div><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <label className="relative sm:col-span-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} /><input value={keyword} onChange={(event) => { setKeyword(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }} placeholder="Ticket, subject or message" className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-orange-400" /></label>
        <select value={filters.status} onChange={(event) => setFilter("status", event.target.value)} className="rounded-xl border px-3 text-xs font-bold"><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{label(item)}</option>)}</select>
        <select value={filters.priority} onChange={(event) => setFilter("priority", event.target.value)} className="rounded-xl border px-3 text-xs font-bold"><option value="">All priorities</option>{priorities.map((item) => <option key={item} value={item}>{label(item)}</option>)}</select>
        <select value={filters.category} onChange={(event) => setFilter("category", event.target.value)} className="rounded-xl border px-3 text-xs font-bold"><option value="">All departments</option>{categories.map((item) => <option key={item} value={item}>{label(item)}</option>)}</select>
        <select value={filters.accountType} onChange={(event) => setFilter("accountType", event.target.value)} className="rounded-xl border px-3 text-xs font-bold"><option value="">All accounts</option><option value="candidate">Candidate</option><option value="recruiter">Recruiter</option></select>
        <select value={filters.assignedTo} onChange={(event) => setFilter("assignedTo", event.target.value)} className="rounded-xl border px-3 text-xs font-bold"><option value="">Any assignee</option><option value="unassigned">Unassigned</option><option value="me">Assigned to me</option>{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}</select>
      </div></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[1100px] text-left"><thead><tr className="border-b bg-gray-50 text-[11px] uppercase text-gray-500"><th className="px-3 py-3">Ticket</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Department</th><th className="px-3 py-3">Priority</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Assignee</th><th className="px-3 py-3">First response</th><th className="px-3 py-3">Open</th></tr></thead><tbody>
        {loading ? <tr><td colSpan={8} className="p-8 text-center font-bold text-gray-500">Loading tickets…</td></tr> : tickets.map((ticket) => { const overdue = !ticket.firstRespondedAt && ticket.responseDueAt && new Date(ticket.responseDueAt).getTime() < checkedAt; return <tr key={ticket._id} className="border-b border-gray-100 hover:bg-orange-50/40"><td className="px-3 py-3"><span className="text-[10px] font-bold text-orange-600">{ticket.ticketNumber}</span><p className="mt-1 max-w-xs truncate font-bold">{ticket.subject}</p></td><td className="px-3 py-3"><p className="font-bold">{ticket.user?.name}</p><p className="text-[11px] text-gray-500">{ticket.accountType}</p></td><td className="px-3 py-3 capitalize">{label(ticket.category)}</td><td className="px-3 py-3 font-bold capitalize">{ticket.priority}</td><td className="px-3 py-3 capitalize">{label(ticket.status)}</td><td className="px-3 py-3">{ticket.assignedTo?.name || <span className="text-amber-700">Unassigned</span>}</td><td className={`px-3 py-3 text-xs ${overdue ? "font-black text-red-600" : "text-gray-600"}`}>{dueLabel(ticket, checkedAt)}</td><td className="px-3 py-3"><Link href={`/kj-ops-console/support/tickets/${ticket._id}`} className="inline-flex rounded-lg border p-2 hover:text-orange-600"><Eye size={14} /></Link></td></tr>; })}
        {!loading && !tickets.length ? <tr><td colSpan={8} className="p-8 text-center font-bold text-gray-500">No tickets match these filters.</td></tr> : null}
      </tbody></table></div>
      <div className="mt-4 flex items-center justify-between border-t pt-4"><p className="text-xs text-gray-500">Page {pagination.page} of {Math.max(1, pagination.pages || 1)}</p><div className="flex gap-2"><button disabled={loading || pagination.page <= 1} onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 font-bold disabled:opacity-40"><ChevronLeft size={14} /> Previous</button><button disabled={loading || pagination.page >= pagination.pages} onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 font-bold disabled:opacity-40">Next <ChevronRight size={14} /></button></div></div>
    </section>
  </div>;
}
