"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Inbox, LoaderCircle, Plus } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

const statusLabel = (value) => String(value || "").replaceAll("_", " ");

export default function SupportTicketList() {
  const [state, setState] = useState({ loading: true, tickets: [], error: "" });
  useEffect(() => {
    let active = true;
    apiFetch("/support/tickets")
      .then(async (response) => ({ response, result: await response.json().catch(() => ({})) }))
      .then(({ response, result }) => active && setState({ loading: false, tickets: response.ok ? result.data?.tickets || [] : [], error: response.ok ? "" : result.message || "Unable to load requests." }))
      .catch((error) => active && setState({ loading: false, tickets: [], error: error.message }))
    return () => { active = false; };
  }, []);

  if (state.loading) return <div className="flex justify-center rounded-[2rem] bg-white p-16"><LoaderCircle className="animate-spin text-orange-500" /></div>;
  if (state.error) return <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">{state.error}</div>;
  if (!state.tickets.length) return (
    <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-12 text-center">
      <Inbox className="mx-auto text-slate-400" size={36} /><h2 className="mt-4 text-xl font-extrabold">No support requests yet</h2>
      <p className="mt-2 text-sm text-slate-500">Search the help centre first. If you still need us, create a private request.</p>
      <Link href="/support/new" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white"><Plus size={16} /> New request</Link>
    </div>
  );
  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
      {state.tickets.map((ticket) => (
        <Link key={ticket._id} href={`/support/requests/${ticket._id}`} className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-5 last:border-0 hover:bg-orange-50/40">
          <div><span className="text-xs font-bold uppercase tracking-wide text-orange-600">{ticket.ticketNumber}</span><h2 className="mt-1 font-bold text-slate-900">{ticket.subject}</h2><p className="mt-1 text-xs capitalize text-slate-500">{statusLabel(ticket.status)} · Updated {new Date(ticket.updatedAt).toLocaleDateString()}</p></div>
          <ArrowRight className="shrink-0 text-slate-400" size={19} />
        </Link>
      ))}
    </div>
  );
}
