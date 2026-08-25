"use client";

import { useCallback, useEffect, useState } from "react";
import { Archive, Loader2, Plus, Save, TicketPercent } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const blank = { code: "", name: "", accountType: "candidate", planKey: "premium", billingCycle: "monthly", maxRedemptions: 100, perUserLimit: 1, durationDays: 30, startsAt: "", endsAt: "", enabled: true, featuredOnHomepage: false };
const inputClass = "mt-1 h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-orange-400";
const localDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await apiFetch("/admin/coupons");
      const result = await readApiJson(response, "Unable to load coupons.");
      setCoupons(result.data?.coupons || []);
    } catch (requestError) { setError(requestError.message || "Unable to load coupons."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, [load]);
  const set = (field, value) => setDraft((current) => ({ ...current, [field]: value }));
  const reset = () => { setDraft(blank); setEditingId(""); };
  const edit = (coupon) => {
    setEditingId(coupon._id);
    setDraft({ ...coupon, startsAt: localDate(coupon.startsAt), endsAt: localDate(coupon.endsAt) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const response = await apiFetch(editingId ? `/admin/coupons/${editingId}` : "/admin/coupons", { method: editingId ? "PATCH" : "POST", body: JSON.stringify({ ...draft, startsAt: draft.startsAt ? new Date(draft.startsAt).toISOString() : null, endsAt: draft.endsAt ? new Date(draft.endsAt).toISOString() : null }) });
      const result = await readApiJson(response, "Unable to save coupon.");
      setMessage(result.message || "Coupon saved."); reset(); await load();
    } catch (requestError) { setError(requestError.message || "Unable to save coupon."); }
    finally { setSaving(false); }
  };
  const archive = async (coupon) => {
    if (!window.confirm(`Archive ${coupon.code}? Its redemption history will be kept.`)) return;
    try {
      const response = await apiFetch(`/admin/coupons/${coupon._id}`, { method: "DELETE" });
      const result = await readApiJson(response, "Unable to archive coupon.");
      setMessage(result.message); await load();
    } catch (requestError) { setError(requestError.message || "Unable to archive coupon."); }
  };

  return <div className="space-y-6">
    <div><p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Plans & Payments</p><h1 className="mt-1 text-2xl font-black text-gray-900">Coupon management</h1><p className="mt-2 text-sm text-gray-500">Create and schedule 100%-off candidate or recruiter coupons, control separate limits, choose homepage offers, and monitor usage. Coupon changes are audited.</p></div>
    {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</div> : null}
    {message ? <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">{message}</div> : null}
    <form onSubmit={save} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between"><div><h2 className="font-black text-gray-900">{editingId ? "Edit coupon" : "Create coupon"}</h2><p className="text-xs text-gray-500">Only signed-in candidates can redeem. Redemption never starts auto-renewal.</p></div>{editingId ? <button type="button" onClick={reset} className="text-sm font-bold text-gray-500">Cancel edit</button> : null}</div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-bold text-gray-600">Coupon code<input required minLength={4} maxLength={40} value={draft.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} className={inputClass} /></label>
        <label className="text-xs font-bold text-gray-600 sm:col-span-2">Internal/display name<input required maxLength={100} value={draft.name} onChange={(e) => set("name", e.target.value)} className={inputClass} /></label>
        <label className="text-xs font-bold text-gray-600">Account type<select value={draft.accountType} onChange={(e) => { const type = e.target.value; setDraft((current) => ({ ...current, accountType: type, planKey: type === "recruiter" ? "growth" : "premium", billingCycle: "monthly" })); }} className={inputClass}><option value="candidate">Candidate</option><option value="recruiter">Recruiter</option></select></label>
        <label className="text-xs font-bold text-gray-600">Plan<select value={draft.planKey} onChange={(e) => set("planKey", e.target.value)} className={inputClass}>{draft.accountType === "recruiter" ? <><option value="starter">Starter</option><option value="growth">Growth</option><option value="professional">Professional</option></> : <><option value="premium">Premium</option><option value="pro">Pro</option></>}</select></label>
        <label className="text-xs font-bold text-gray-600">Billing cycle<select value={draft.billingCycle} onChange={(e) => set("billingCycle", e.target.value)} className={inputClass}><option value="monthly">Monthly</option><option value={draft.accountType === "recruiter" ? "annual" : "yearly"}>{draft.accountType === "recruiter" ? "Annual" : "Yearly"}</option></select></label>
        <label className="text-xs font-bold text-gray-600">Access duration (days)<input type="number" min="1" max="365" value={draft.durationDays} onChange={(e) => set("durationDays", Number(e.target.value))} className={inputClass} /></label>
        <label className="text-xs font-bold text-gray-600">Maximum redemptions<input type="number" min="1" max="50000" value={draft.maxRedemptions} onChange={(e) => set("maxRedemptions", Number(e.target.value))} className={inputClass} /></label>
        <label className="text-xs font-bold text-gray-600">Uses per account<input type="number" min="1" max="10" value={draft.perUserLimit} onChange={(e) => set("perUserLimit", Number(e.target.value))} className={inputClass} /></label>
        <label className="text-xs font-bold text-gray-600">Starts at<input type="datetime-local" value={draft.startsAt} onChange={(e) => set("startsAt", e.target.value)} className={inputClass} /></label>
        <label className="text-xs font-bold text-gray-600">Ends at (optional)<input type="datetime-local" value={draft.endsAt} onChange={(e) => set("endsAt", e.target.value)} className={inputClass} /></label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold text-gray-700"><input type="checkbox" checked={draft.enabled} onChange={(e) => set("enabled", e.target.checked)} className="h-4 w-4 accent-orange-600" />Active</label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold text-gray-700"><input type="checkbox" checked={draft.featuredOnHomepage} onChange={(e) => set("featuredOnHomepage", e.target.checked)} className="h-4 w-4 accent-orange-600" />Show in first-visit popup</label>
      </div>
      <button disabled={saving} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-white disabled:opacity-50">{saving ? <Loader2 size={17} className="animate-spin" /> : editingId ? <Save size={17} /> : <Plus size={17} />}{editingId ? "Save coupon" : "Create coupon"}</button>
    </form>
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"><div className="border-b p-5"><h2 className="font-black text-gray-900">All coupons</h2></div>{loading ? <div className="p-10 text-center"><Loader2 className="mx-auto animate-spin text-orange-600" /></div> : <div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr>{["Code", "Plan", "Status", "Usage", "Schedule", "Homepage", "Actions"].map((x) => <th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody>{coupons.map((coupon) => <tr key={coupon._id} className="border-t"><td className="px-4 py-4"><div className="font-mono font-black text-gray-900">{coupon.code}</div><div className="text-xs text-gray-500">{coupon.name}</div></td><td className="px-4 py-4 capitalize">{coupon.planKey} · {coupon.billingCycle}<div className="text-xs text-gray-500">{coupon.durationDays} days</div></td><td className="px-4 py-4"><span className={`rounded-full px-2 py-1 text-xs font-bold ${coupon.archivedAt ? "bg-gray-100 text-gray-500" : coupon.enabled ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{coupon.archivedAt ? "Archived" : coupon.enabled ? "Active" : "Paused"}</span></td><td className="px-4 py-4 font-bold">{coupon.usage?.redeemed || 0} redeemed<div className="text-xs font-normal text-gray-500">{coupon.usage?.reserved || 0} reserved · {coupon.usage?.remaining || 0} left</div></td><td className="px-4 py-4 text-xs">{new Date(coupon.startsAt).toLocaleString()}<div>{coupon.endsAt ? `to ${new Date(coupon.endsAt).toLocaleString()}` : "No end date"}</div></td><td className="px-4 py-4">{coupon.featuredOnHomepage ? <TicketPercent className="text-orange-600" size={20} /> : "—"}</td><td className="px-4 py-4"><div className="flex gap-2"><button type="button" disabled={Boolean(coupon.archivedAt)} onClick={() => edit(coupon)} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40">Edit</button><button type="button" disabled={Boolean(coupon.archivedAt)} onClick={() => archive(coupon)} className="rounded-lg border border-red-200 px-3 py-2 text-red-700 disabled:opacity-40"><Archive size={15} /></button></div></td></tr>)}</tbody></table></div>}</section>
  </div>;
}
