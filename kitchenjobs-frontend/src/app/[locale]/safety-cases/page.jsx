"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Loader2, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useLanguage } from "@/i18n/useLanguage";
import { getLocaleConfig } from "@/i18n/localeRegistry";

const formatDate = (value, locale) => value
  ? new Intl.DateTimeFormat(getLocaleConfig(locale).tag, { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value))
  : "-";

export default function SafetyCasesPage() {
  const { t, language } = useLanguage();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [appealId, setAppealId] = useState("");
  const [appealMessage, setAppealMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch("/trust-safety/reports");
      const result = await readApiJson(response, t("safetyCasesLoadFailed"));
      setReports(result.data?.reports || []);
    } catch (requestError) { setError(requestError.message || t("safetyCasesLoadFailed")); }
    finally { setLoading(false); }
  }, [t]);

  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, [load]);

  const submitAppeal = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await apiFetch(`/trust-safety/reports/${appealId}/appeal`, { method: "POST", body: JSON.stringify({ message: appealMessage }) });
      await readApiJson(response, t("appealFailed"));
      setAppealId(""); setAppealMessage(""); await load();
    } catch (requestError) { setError(requestError.message || t("appealFailed")); }
    finally { setBusy(false); }
  };

  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6"><div className="mx-auto max-w-5xl space-y-6">
    <header className="rounded-3xl bg-slate-900 p-6 text-white sm:p-8"><div className="flex items-center gap-2 text-orange-300"><ShieldCheck size={22} /><p className="text-sm font-black uppercase tracking-wider">{t("trustAndSafety")}</p></div><h1 className="mt-3 text-3xl font-black">{t("mySafetyCases")}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{t("safetyCasesHelp")}</p></header>
    {error ? <div className="flex gap-2 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700"><AlertTriangle size={18} />{error}</div> : null}
    {loading ? <div className="grid min-h-52 place-items-center rounded-3xl bg-white"><Loader2 className="animate-spin text-orange-600" /></div> : null}
    {!loading && !reports.length ? <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500">{t("noSafetyCases")}</div> : null}
    {reports.map((report) => <article key={report.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-wider text-orange-600">{report.category.replaceAll("_", " ")}</p><h2 className="mt-1 text-lg font-black text-slate-900">{report.subject}</h2><p className="mt-2 text-xs font-semibold text-slate-500">{formatDate(report.createdAt, language)}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black uppercase text-slate-700">{report.status.replaceAll("_", " ")}</span></div>{report.publicReason ? <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700"><strong>{t("reviewOutcome")}:</strong> {report.publicReason}</div> : null}{report.appeal ? <p className="mt-4 text-sm font-bold text-violet-700">{t("appealSubmitted")}</p> : null}{report.canAppeal ? <button type="button" onClick={() => setAppealId(report.id)} className="mt-4 rounded-xl border border-violet-200 px-4 py-2 text-sm font-black text-violet-700">{t("appealDecision")}</button> : null}</article>)}
    {appealId ? <form onSubmit={submitAppeal} className="rounded-3xl border border-violet-200 bg-violet-50 p-5"><h2 className="text-lg font-black text-violet-950">{t("appealDecision")}</h2><p className="mt-1 text-sm text-violet-800">{t("appealHelp")}</p><textarea required minLength={20} maxLength={2000} rows={5} value={appealMessage} onChange={(event) => setAppealMessage(event.target.value)} className="mt-4 w-full rounded-xl border border-violet-200 bg-white p-4 outline-none" /><div className="mt-3 flex gap-2"><button disabled={busy} className="rounded-xl bg-violet-700 px-5 py-3 text-sm font-black text-white">{t("submitAppeal")}</button><button type="button" onClick={() => setAppealId("")} className="rounded-xl border border-violet-200 px-5 py-3 text-sm font-black text-violet-800">{t("cancel")}</button></div></form> : null}
  </div></main>;
}
