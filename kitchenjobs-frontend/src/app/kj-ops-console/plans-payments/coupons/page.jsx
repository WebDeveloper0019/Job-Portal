"use client";

import { useCallback, useEffect, useState } from "react";
import { Archive, CheckCircle2, Loader2, Mail, PauseCircle, PlayCircle, Plus, RefreshCw, Save, TicketPercent, TriangleAlert, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const blank = { code: "", name: "", accountType: "candidate", planKey: "premium", billingCycle: "monthly", maxRedemptions: 100, perUserLimit: 1, durationDays: 30, startsAt: "", endsAt: "", enabled: true, featuredOnHomepage: false };
const blankCampaign = { audience: "all_verified", selectedEmails: "", subject: "", message: "", scheduledAt: "", reminderEnabled: true };
const inputClass = "mt-1 h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-orange-400";
const localDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const exclusionLabels = {
  accountInactive: "Inactive accounts",
  emailUnverified: "Email not verified",
  marketingConsentMissing: "Marketing consent not accepted",
  profileMissing: "Profile not completed",
  recruiterUnverified: "Recruiter verification incomplete",
  audienceRuleMismatch: "Outside the selected plan audience",
  selectedEmailNotFound: "Selected email not found",
};

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [draft, setDraft] = useState(blank);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [campaignCoupon, setCampaignCoupon] = useState(null);
  const [campaignDraft, setCampaignDraft] = useState(blankCampaign);
  const [campaignSaving, setCampaignSaving] = useState(false);
  const [campaignPreview, setCampaignPreview] = useState(null);
  const [campaignPreviewLoading, setCampaignPreviewLoading] = useState(false);
  const [campaignPreviewError, setCampaignPreviewError] = useState("");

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
  const openCampaign = (coupon) => {
    const candidate = coupon.accountType === "candidate";
    setCampaignCoupon(coupon);
    setCampaignPreview(null);
    setCampaignPreviewError("");
    setCampaignDraft({
      ...blankCampaign,
      subject: coupon.emailCampaign?.subject || `${coupon.name} from KitchenJobs`,
      message: coupon.emailCampaign?.message || (candidate
        ? "A limited KitchenJobs candidate plan offer is available to support your career journey."
        : "A limited KitchenJobs recruiter plan offer is available for your hiring team."),
      audience: coupon.emailCampaign?.audience || (candidate ? "all_candidates" : "all_verified"),
      selectedEmails: (coupon.emailCampaign?.selectedEmails || []).join(", "),
      scheduledAt: localDate(coupon.emailCampaign?.scheduledAt),
      reminderEnabled: coupon.emailCampaign?.reminderEnabled !== false,
    });
  };
  const previewCampaign = useCallback(async (coupon, campaign) => {
    if (!coupon) return;
    if (["selected", "candidate_selected"].includes(campaign.audience) && !campaign.selectedEmails.trim()) {
      setCampaignPreview(null);
      setCampaignPreviewError(`Add at least one ${coupon.accountType} email to check eligibility.`);
      return;
    }
    setCampaignPreviewLoading(true);
    setCampaignPreviewError("");
    try {
      const response = await apiFetch(`/admin/coupons/${coupon._id}/email-campaign/preview`, {
        method: "POST",
        body: JSON.stringify({ audience: campaign.audience, selectedEmails: campaign.selectedEmails }),
      });
      const result = await readApiJson(response, "Unable to check eligible recipients.");
      setCampaignPreview(result.data?.preview || null);
    } catch (requestError) {
      setCampaignPreview(requestError.details?.preview || null);
      setCampaignPreviewError(requestError.message || "Unable to check eligible recipients.");
    } finally {
      setCampaignPreviewLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!campaignCoupon) return undefined;
    const timer = window.setTimeout(() => previewCampaign(campaignCoupon, {
      audience: campaignDraft.audience,
      selectedEmails: campaignDraft.selectedEmails,
    }), 450);
    return () => window.clearTimeout(timer);
  }, [campaignCoupon, campaignDraft.audience, campaignDraft.selectedEmails, previewCampaign]);
  const scheduleCampaign = async (event) => {
    event.preventDefault(); setCampaignSaving(true); setError(""); setMessage("");
    try {
      const response = await apiFetch(`/admin/coupons/${campaignCoupon._id}/email-campaign`, { method: "POST", body: JSON.stringify({ ...campaignDraft, scheduledAt: campaignDraft.scheduledAt ? new Date(campaignDraft.scheduledAt).toISOString() : null }) });
      const result = await readApiJson(response, "Unable to schedule offer campaign.");
      setMessage(result.message || "Offer campaign scheduled."); setCampaignCoupon(null); await load();
    } catch (requestError) {
      setCampaignPreview(requestError.details?.preview || campaignPreview);
      setError(requestError.message || "Unable to schedule offer campaign.");
    }
    finally { setCampaignSaving(false); }
  };
  const campaignAction = async (coupon, action) => {
    try {
      const response = await apiFetch(`/admin/coupons/${coupon._id}/email-campaign`, { method: "PATCH", body: JSON.stringify({ action }) });
      const result = await readApiJson(response, "Unable to update campaign.");
      setMessage(result.message); await load();
    } catch (requestError) { setError(requestError.message || "Unable to update campaign."); }
  };

  return <div className="space-y-6">
    <div><p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Plans & Payments</p><h1 className="mt-1 text-2xl font-black text-gray-900">Coupon management</h1><p className="mt-2 text-sm text-gray-500">Create 100%-off candidate or recruiter coupons, email eligible accounts, control limits, choose homepage offers, and monitor claims. Coupon and campaign changes are audited.</p></div>
    {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</div> : null}
    {message ? <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">{message}</div> : null}
    <form onSubmit={save} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between"><div><h2 className="font-black text-gray-900">{editingId ? "Edit coupon" : "Create coupon"}</h2><p className="text-xs text-gray-500">Only the signed-in account that receives or enters the coupon can redeem it. Redemption never starts auto-renewal.</p></div>{editingId ? <button type="button" onClick={reset} className="text-sm font-bold text-gray-500">Cancel edit</button> : null}</div>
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
    {campaignCoupon ? <form onSubmit={scheduleCampaign} className="rounded-2xl border border-orange-200 bg-orange-50 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-wider text-orange-600">{campaignCoupon.accountType === "candidate" ? "Candidate" : "Recruiter"} offer campaign</p><h2 className="mt-1 font-black text-gray-900">Email {campaignCoupon.code} to eligible {campaignCoupon.accountType}s</h2><p className="mt-1 text-xs text-gray-600">Only active, email-verified accounts that accepted marketing emails are included{campaignCoupon.accountType === "recruiter" ? ", and recruiters must also be verified" : ""}. Delivery, failure, reminder and claim results are tracked.</p></div><button type="button" onClick={() => setCampaignCoupon(null)} className="rounded-lg border bg-white px-3 py-2 text-xs font-bold">Close</button></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-bold text-gray-700">Audience<select value={campaignDraft.audience} onChange={(e) => setCampaignDraft((current) => ({ ...current, audience: e.target.value }))} className={inputClass}>{campaignCoupon.accountType === "candidate" ? <><option value="all_candidates">All eligible candidates</option><option value="candidate_free">Candidates on Free/expired plans</option><option value="candidate_expiring">Candidate plans expiring in 30 days</option><option value="candidate_selected">Selected candidate emails</option></> : <><option value="all_verified">All verified recruiters</option><option value="verified_free">Verified recruiters on Free/expired plans</option><option value="verified_expiring">Verified plans expiring in 30 days</option><option value="selected">Selected recruiter emails</option></>}</select></label>
        <label className="text-xs font-bold text-gray-700">Send at (blank sends now)<input type="datetime-local" value={campaignDraft.scheduledAt} onChange={(e) => setCampaignDraft((current) => ({ ...current, scheduledAt: e.target.value }))} className={inputClass} /></label>
        {["selected", "candidate_selected"].includes(campaignDraft.audience) ? <label className="text-xs font-bold text-gray-700 sm:col-span-2">{campaignCoupon.accountType === "candidate" ? "Candidate" : "Recruiter"} emails (comma or line separated)<textarea required rows={3} value={campaignDraft.selectedEmails} onChange={(e) => setCampaignDraft((current) => ({ ...current, selectedEmails: e.target.value }))} className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-orange-400" placeholder={campaignCoupon.accountType === "candidate" ? "candidate@example.com" : "owner@restaurant.com, hr@hotel.com"} /></label> : null}
        <label className="text-xs font-bold text-gray-700 sm:col-span-2">Email subject<input required maxLength={180} value={campaignDraft.subject} onChange={(e) => setCampaignDraft((current) => ({ ...current, subject: e.target.value }))} className={inputClass} /></label>
        <label className="text-xs font-bold text-gray-700 sm:col-span-2">Personal message<textarea rows={4} maxLength={1500} value={campaignDraft.message} onChange={(e) => setCampaignDraft((current) => ({ ...current, message: e.target.value }))} className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-orange-400" /></label>
        <label className="flex items-center gap-2 text-sm font-bold text-gray-700"><input type="checkbox" checked={campaignDraft.reminderEnabled} onChange={(e) => setCampaignDraft((current) => ({ ...current, reminderEnabled: e.target.checked }))} className="h-4 w-4 accent-orange-600" />Send one reminder 48 hours before expiry</label>
      </div>
      <div className={`mt-5 rounded-2xl border p-4 ${campaignPreview?.eligible > 0 ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {campaignPreviewLoading ? <Loader2 size={18} className="animate-spin text-gray-500" /> : campaignPreview?.eligible > 0 ? <CheckCircle2 size={18} className="text-green-700" /> : <TriangleAlert size={18} className="text-amber-700" />}
            <div><p className="text-sm font-black text-gray-900">{campaignPreviewLoading ? "Checking eligibility…" : campaignPreview ? `${campaignPreview.eligible} eligible recipient${campaignPreview.eligible === 1 ? "" : "s"}` : "Eligibility check required"}</p><p className="text-xs text-gray-600">Promotional email is sent only to accounts that explicitly accepted marketing messages.</p></div>
          </div>
          <button type="button" onClick={() => previewCampaign(campaignCoupon, campaignDraft)} disabled={campaignPreviewLoading} className="inline-flex items-center gap-1 rounded-lg border bg-white px-3 py-2 text-xs font-bold disabled:opacity-50"><RefreshCw size={14} />Check again</button>
        </div>
        {campaignPreviewError ? <p className="mt-3 text-xs font-bold text-red-700">{campaignPreviewError}</p> : null}
        {campaignPreview ? <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(campaignPreview.exclusions || {}).filter(([, count]) => count > 0).map(([reason, count]) => <div key={reason} className="rounded-lg border border-black/5 bg-white/80 px-3 py-2 text-xs text-gray-700"><span className="font-black">{count}</span> {exclusionLabels[reason] || reason}</div>)}</div> : null}
        {campaignPreview && campaignPreview.eligible === 0 ? <p className="mt-3 text-xs font-semibold text-amber-800">Nothing will be scheduled until at least one account is eligible. Ask users to verify their email and choose marketing consent themselves; admins must not override consent.</p> : null}
      </div>
      <button disabled={campaignSaving || campaignPreviewLoading || !campaignPreview?.eligible} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gray-950 px-5 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50">{campaignSaving ? <Loader2 size={17} className="animate-spin" /> : <Mail size={17} />}Schedule offer email</button>
    </form> : null}
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"><div className="border-b p-5"><h2 className="font-black text-gray-900">All coupons</h2></div>{loading ? <div className="p-10 text-center"><Loader2 className="mx-auto animate-spin text-orange-600" /></div> : <div className="overflow-x-auto"><table className="w-full min-w-[1150px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr>{["Code", "Plan", "Status", "Usage", "Email campaign", "Schedule", "Homepage", "Actions"].map((x) => <th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody>{coupons.map((coupon) => <tr key={coupon._id} className="border-t"><td className="px-4 py-4"><div className="font-mono font-black text-gray-900">{coupon.code}</div><div className="text-xs text-gray-500">{coupon.name}</div></td><td className="px-4 py-4 capitalize">{coupon.planKey} · {coupon.billingCycle}<div className="text-xs text-gray-500">{coupon.durationDays} days</div></td><td className="px-4 py-4"><span className={`rounded-full px-2 py-1 text-xs font-bold ${coupon.archivedAt ? "bg-gray-100 text-gray-500" : coupon.enabled ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{coupon.archivedAt ? "Archived" : coupon.enabled ? "Active" : "Paused"}</span></td><td className="px-4 py-4 font-bold">{coupon.usage?.redeemed || 0} redeemed<div className="text-xs font-normal text-gray-500">{coupon.usage?.reserved || 0} reserved · {coupon.usage?.remaining || 0} left</div></td><td className="px-4 py-4"><div className={`text-xs font-bold capitalize ${coupon.emailCampaign?.status === "no_recipients" ? "text-amber-700" : "text-gray-800"}`}>{coupon.emailCampaign?.status === "no_recipients" ? "No eligible recipients" : coupon.emailCampaign?.status || "Not scheduled"}</div><div className="mt-1 text-xs text-gray-500">{coupon.emailUsage?.sent || 0} sent · {coupon.emailUsage?.claimed || 0} claimed · {coupon.emailUsage?.failed || 0} failed</div>{coupon.emailCampaign?.eligibilitySnapshot ? <div className="mt-1 text-xs text-gray-500">Last check: {coupon.emailCampaign.eligibilitySnapshot.eligible || 0} eligible of {coupon.emailCampaign.eligibilitySnapshot.evaluated || 0}</div> : null}{!coupon.archivedAt ? <div className="mt-2 flex gap-1"><button type="button" title={`Email ${coupon.accountType} offer`} onClick={() => openCampaign(coupon)} className="rounded-lg border border-orange-200 px-2 py-1 text-xs font-bold text-orange-700"><Mail size={14} /></button>{["scheduled", "running"].includes(coupon.emailCampaign?.status) ? <button type="button" title="Pause" onClick={() => campaignAction(coupon, "pause")} className="rounded-lg border px-2 py-1"><PauseCircle size={14} /></button> : coupon.emailCampaign?.status === "paused" ? <button type="button" title="Resume" onClick={() => campaignAction(coupon, "resume")} className="rounded-lg border px-2 py-1"><PlayCircle size={14} /></button> : null}{coupon.emailCampaign?.status && !["completed", "no_recipients", "cancelled"].includes(coupon.emailCampaign.status) ? <button type="button" title="Cancel" onClick={() => campaignAction(coupon, "cancel")} className="rounded-lg border border-red-200 px-2 py-1 text-red-700"><XCircle size={14} /></button> : null}</div> : null}</td><td className="px-4 py-4 text-xs">{new Date(coupon.startsAt).toLocaleString()}<div>{coupon.endsAt ? `to ${new Date(coupon.endsAt).toLocaleString()}` : "No end date"}</div></td><td className="px-4 py-4">{coupon.featuredOnHomepage ? <TicketPercent className="text-orange-600" size={20} /> : "—"}</td><td className="px-4 py-4"><div className="flex gap-2"><button type="button" disabled={Boolean(coupon.archivedAt)} onClick={() => edit(coupon)} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40">Edit</button><button type="button" disabled={Boolean(coupon.archivedAt)} onClick={() => archive(coupon)} className="rounded-lg border border-red-200 px-3 py-2 text-red-700 disabled:opacity-40"><Archive size={15} /></button></div></td></tr>)}</tbody></table></div>}</section>
  </div>;
}
