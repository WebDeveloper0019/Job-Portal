"use client";

import { useEffect, useState } from "react";
import { Loader2, Mail, Search, Send, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const emptyForm = { purpose: "support", email: "", subject: "", message: "" };

export default function DirectEmailPage() {
  const [mode, setMode] = useState("registered");
  const [query, setQuery] = useState("");
  const [recipients, setRecipients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (mode !== "registered" || query.trim().length < 2) {
      return undefined;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const response = await apiFetch(`/admin/communications/email/recipients?q=${encodeURIComponent(query.trim())}`);
        const result = await readApiJson(response, "Unable to search recipients.");
        setRecipients(result.data?.recipients || []);
      } catch (error) {
        toast.error(error.message || "Unable to search recipients.");
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [mode, query]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const sendEmail = async (event) => {
    event.preventDefault();
    const email = mode === "registered" ? selected?.email : form.email.trim();
    if (!email) return void toast.error("Choose or enter a recipient.");
    if (!window.confirm(`Send this email to ${email}?`)) return;
    setSending(true);
    try {
      const response = await apiFetch("/admin/communications/email", {
        method: "POST",
        body: JSON.stringify({
          userId: mode === "registered" ? selected?.id : undefined,
          email: mode === "manual" ? form.email.trim() : undefined,
          purpose: form.purpose,
          subject: form.subject,
          message: form.message,
        }),
      });
      const result = await readApiJson(response, "Unable to send email.");
      toast.success(result.message || "Email accepted for delivery.");
      setForm(emptyForm);
      setSelected(null);
      setQuery("");
      setRecipients([]);
    } catch (error) {
      toast.error(error.message || "Unable to send email.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-orange-600">Supreme Admin</p>
        <h1 className="mt-2 flex items-center gap-3 text-2xl font-black text-slate-950"><Mail className="text-orange-500" /> Send Email</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Send one audited email to an available candidate, recruiter or manually entered address. Permanently deleted accounts cannot be contacted.</p>
      </header>

      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <ShieldCheck className="mr-2 inline" size={18} /><strong>Recovery rule:</strong> accounts waiting in Deletion Recovery can receive necessary support messages. Permanent deletion disables delivery.
      </div>

      <form onSubmit={sendEmail} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => { setMode("registered"); setSelected(null); }} className={`rounded-xl border p-4 text-left ${mode === "registered" ? "border-orange-400 bg-orange-50" : "border-slate-200"}`}><UserRound className="mb-2 text-orange-500" /><strong className="block">Candidate or recruiter</strong><span className="text-xs text-slate-500">Search a registered account</span></button>
          <button type="button" onClick={() => { setMode("manual"); setSelected(null); setRecipients([]); }} className={`rounded-xl border p-4 text-left ${mode === "manual" ? "border-orange-400 bg-orange-50" : "border-slate-200"}`}><Mail className="mb-2 text-orange-500" /><strong className="block">Other email address</strong><span className="text-xs text-slate-500">Supreme Admin manual recipient</span></button>
        </div>

        {mode === "registered" ? <div className="relative mt-6"><label className="text-sm font-bold text-slate-800">Find recipient</label><div className="relative mt-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input value={query} onChange={(event) => { setQuery(event.target.value); setSelected(null); setRecipients([]); }} placeholder="Search name, email or phone" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 outline-none focus:border-orange-400" />{searching ? <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-orange-500" size={18} /> : null}</div>{recipients.length > 0 && !selected ? <div className="absolute z-10 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border bg-white p-2 shadow-xl">{recipients.map((recipient) => <button key={recipient.id} type="button" onClick={() => { setSelected(recipient); setQuery(`${recipient.name} — ${recipient.email}`); setRecipients([]); }} className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left hover:bg-orange-50"><span><strong className="block">{recipient.name}</strong><span className="text-xs text-slate-500">{recipient.email}</span></span><span className="text-right text-xs capitalize text-slate-500">{recipient.role}<br />{recipient.status.replaceAll("_", " ")}</span></button>)}</div> : null}</div> : <label className="mt-6 block text-sm font-bold text-slate-800">Recipient email<input type="email" required value={form.email} onChange={update("email")} placeholder="name@example.com" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-orange-400" /></label>}

        <div className="mt-6 grid gap-5">
          <label className="text-sm font-bold text-slate-800">Purpose<select value={form.purpose} onChange={update("purpose")} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-orange-400"><option value="support">Support</option><option value="account">Account</option><option value="billing">Billing</option><option value="other">Other</option></select></label>
          <label className="text-sm font-bold text-slate-800">Subject<input required minLength={3} maxLength={180} value={form.subject} onChange={update("subject")} placeholder="Example: Update regarding your KitchenJobs account" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-orange-400" /></label>
          <label className="text-sm font-bold text-slate-800">Message<textarea required minLength={10} maxLength={5000} rows={12} value={form.message} onChange={update("message")} placeholder="Write a clear, professional message. Never request passwords, OTPs, PINs or banking credentials." className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal leading-6 outline-none focus:border-orange-400" /><span className="mt-1 block text-right text-xs font-normal text-slate-400">{form.message.length} / 5000</span></label>
        </div>

        <div className="mt-6 flex justify-end"><button disabled={sending || (mode === "registered" && !selected)} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 font-black text-white disabled:opacity-50">{sending ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />} Send email</button></div>
      </form>
    </div>
  );
}
