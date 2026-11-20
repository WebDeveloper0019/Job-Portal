"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, ShieldAlert, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";

const REASONS = [
  "payment_request",
  "fake_job",
  "fake_profile",
  "misleading_salary",
  "harassment",
  "suspicious_contact",
  "job_unavailable",
  "spam",
  "other",
];

export default function ReportOpportunityButton({ opportunityId, opportunityTitle = "" }) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("entityType", "job");
      form.set("entityId", opportunityId);
      form.set("category", category);
      form.set("message", message);
      files.forEach((file) => form.append("attachments", file));
      const response = await apiFetch("/trust-safety/reports", { method: "POST", body: form });
      const result = await readApiJson(response, t("safetyReportFailed"));
      setSuccess(result.message || t("safetyReportReceived"));
      setCategory("");
      setMessage("");
      setFiles([]);
    } catch (requestError) {
      setError(requestError.message || t("safetyReportFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setError(""); setSuccess(""); }} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 text-sm font-bold text-red-700 hover:bg-red-100">
        <ShieldAlert size={17} /> {t("reportThisOpportunity")}
      </button>
      {open ? (
        <div role="dialog" aria-modal="true" aria-labelledby="safety-report-title" className="fixed inset-0 z-[100] grid place-items-end bg-slate-950/50 p-0 sm:place-items-center sm:p-4">
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-black uppercase tracking-wider text-red-600">{t("trustAndSafety")}</p><h2 id="safety-report-title" className="mt-1 text-xl font-black text-slate-900">{t("reportConcern")}</h2><p className="mt-1 text-sm text-slate-500">{opportunityTitle}</p></div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 p-2 text-slate-500"><X size={18} /></button>
            </div>
            {success ? <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{success}<a href={`/${language}/safety-cases`} className="mt-3 block underline">{t("viewSafetyCases")}</a></div> : (
              <form onSubmit={submit} className="mt-5 space-y-4">
                <label className="block text-sm font-bold text-slate-800">{t("reportReason")}<select required value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-medium outline-none focus:border-red-400"><option value="">{t("chooseReportReason")}</option>{REASONS.map((reason) => <option key={reason} value={reason}>{t(`reportReason_${reason}`)}</option>)}</select></label>
                <label className="block text-sm font-bold text-slate-800">{t("explainSafetyConcern")}<textarea required minLength={10} maxLength={2000} rows={5} value={message} onChange={(event) => setMessage(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-medium outline-none focus:border-red-400" placeholder={t("safetyConcernPlaceholder")} /></label>
                <label className="block text-sm font-bold text-slate-800">{t("optionalEvidence")}<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" multiple onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, 3))} className="mt-2 block w-full rounded-xl border border-dashed border-slate-300 p-3 text-sm" /><span className="mt-1 block text-xs font-medium text-slate-500">{t("evidenceFileHelp")}</span></label>
                {error ? <div className="flex gap-2 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700"><AlertTriangle size={17} className="shrink-0" />{error}</div> : null}
                <button disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 font-black text-white disabled:opacity-60">{busy ? <Loader2 className="animate-spin" size={18} /> : null}{t("submitSafetyReport")}</button>
                <p className="text-xs leading-5 text-slate-500">{t("reportPrivacyNote")}</p>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
