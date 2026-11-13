"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Calculator, Loader2, Save, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const GST_RATES = [0, 5, 12, 18, 28];
const EXAMPLE_BASE_PAISE = 100000;
const money = (paise) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: Number(paise) % 100 === 0 ? 0 : 2,
  maximumFractionDigits: Number(paise) % 100 === 0 ? 0 : 2,
}).format(Number(paise || 0) / 100);

export default function AdminTaxSettingsPage() {
  const [saved, setSaved] = useState(null);
  const [gstRate, setGstRate] = useState(18);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/admin/settings");
      const result = await readApiJson(response, "Unable to load tax settings.");
      const tax = result.data?.billingTax || { gstRate: 18, revision: 1, taxMode: "exclusive" };
      setSaved(tax);
      setGstRate(Number(tax.gstRate));
    } catch (requestError) {
      setError(requestError.message || "Unable to load tax settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const preview = useMemo(() => {
    const tax = Math.round((EXAMPLE_BASE_PAISE * gstRate) / 100);
    return { base: EXAMPLE_BASE_PAISE, tax, total: EXAMPLE_BASE_PAISE + tax };
  }, [gstRate]);

  const save = async (event) => {
    event.preventDefault();
    if (!saved || Number(saved.gstRate) === gstRate) return;
    if (!window.confirm(`Change GST from ${saved.gstRate}% to ${gstRate}% for every future candidate and recruiter checkout? Existing invoices will remain unchanged.`)) return;

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch("/admin/settings/billing-tax", {
        method: "PATCH",
        body: JSON.stringify({ gstRate, revision: saved.revision }),
      });
      const result = await readApiJson(response, "Unable to update GST settings.");
      setSaved(result.data);
      setGstRate(Number(result.data?.gstRate));
      setSuccess(result.message || "GST settings updated.");
    } catch (requestError) {
      setError(requestError.fieldErrors?.gstRate || requestError.message || "Unable to update GST settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">Supreme Admin only</p>
            <h1 className="mt-1 text-2xl font-black text-gray-900">Tax &amp; Invoice Settings</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-500">
              Control the GST rate added to future KitchenJobs candidate and recruiter purchases. Every completed checkout stores its own tax snapshot, so later changes cannot rewrite an old transaction or invoice.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-xs font-black text-red-700">
            <ShieldCheck size={16} /> Restricted financial setting
          </div>
        </div>
      </section>

      {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div> : null}
      {success ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{success}</div> : null}

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
          <Loader2 className="mx-auto animate-spin text-orange-600" />
        </div>
      ) : saved ? (
        <form onSubmit={save} className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-gray-900">GST charged on future purchases</h2>
            <p className="mt-1 text-sm text-gray-500">GST is calculated after an eligible coupon or offer reduces the taxable base price.</p>

            <fieldset className="mt-6">
              <legend className="text-sm font-black text-gray-800">Select GST rate</legend>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {GST_RATES.map((rate) => (
                  <label key={rate} className={`cursor-pointer rounded-xl border p-4 text-center transition ${gstRate === rate ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-700 hover:border-orange-200"}`}>
                    <input type="radio" name="gstRate" value={rate} checked={gstRate === rate} onChange={() => setGstRate(rate)} className="sr-only" />
                    <span className="block text-xl font-black">{rate}%</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              <AlertTriangle className="mt-0.5 shrink-0" size={19} />
              <p><strong>Confirm the correct GST classification with your CA or tax professional.</strong> Changing this setting changes the amount collected from all future customers. It does not modify existing payments, invoices, refunds or reports.</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
              <Link href="/kj-ops-console/settings" className="text-sm font-bold text-gray-600 hover:text-orange-600">Back to Platform Settings</Link>
              <button type="submit" disabled={saving || Number(saved.gstRate) === gstRate} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50">
                {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
                Save GST rate
              </button>
            </div>
          </section>

          <aside className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-gray-900"><Calculator className="text-orange-600" size={20} /><h2 className="font-black">Checkout preview</h2></div>
            <p className="mt-2 text-sm text-gray-500">Example using a ₹1,000 taxable base price.</p>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between rounded-lg bg-gray-50 p-3"><dt className="font-semibold text-gray-600">Base price</dt><dd className="font-black">{money(preview.base)}</dd></div>
              <div className="flex justify-between rounded-lg bg-gray-50 p-3"><dt className="font-semibold text-gray-600">GST ({gstRate}%)</dt><dd className="font-black">{money(preview.tax)}</dd></div>
              <div className="flex justify-between rounded-lg bg-orange-50 p-3 text-orange-800"><dt className="font-black">Customer pays</dt><dd className="text-lg font-black">{money(preview.total)}</dd></div>
            </dl>
            <div className="mt-5 space-y-1 text-xs font-semibold text-gray-500">
              <p>Current saved rate: {saved.gstRate}%</p>
              <p>Mode: GST added to base price</p>
              <p>Configuration revision: {saved.revision}</p>
            </div>
          </aside>
        </form>
      ) : null}
    </div>
  );
}
