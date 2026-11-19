"use client";

import { useEffect, useState } from "react";
import { BellRing, CheckCircle2, Loader2, Mail, MessageCircle } from "lucide-react";

import { useLanguage } from "@/i18n/useLanguage";
import { apiFetch } from "@/lib/apiClient";
import { getUserSafeErrorMessage } from "@/lib/apiErrors";
import { StateMessage } from "@/components/ui/kitchen";

const EMPLOYMENT_TYPES = ["full_time", "part_time", "internship", "contract", "freelance", "temporary"];
const typeMessage = { full_time: "fullTime", part_time: "partTime", internship: "internships", contract: "contract", freelance: "freelance", temporary: "temporary" };
const defaults = { jobAlerts: true, emailNotifications: true, whatsappNotifications: true, emailJobAlertsConsent: false, whatsappJobAlertsConsent: false, jobAlertReminderHours: 24, jobTypes: [] };

export default function CandidateJobAlertsPage() {
  const { t } = useLanguage();
  const [form, setForm] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/candidate/job-alerts/preferences")
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || t("jobAlertPreferencesLoadError"));
        return result;
      })
      .then((result) => {
        if (!active) return;
        setForm({ ...defaults, ...(result.data?.settings || {}), jobTypes: result.data?.jobPreferences?.jobTypes || [] });
      })
      .catch((requestError) => { if (active) setError(getUserSafeErrorMessage(requestError, t("jobAlertPreferencesLoadError"))); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [t]);

  const toggleType = (value) => setForm((current) => ({ ...current, jobTypes: current.jobTypes.includes(value) ? current.jobTypes.filter((item) => item !== value) : [...current.jobTypes, value] }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch("/candidate/job-alerts/preferences", { method: "PATCH", body: JSON.stringify(form) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("jobAlertPreferencesSaveError"));
      setMessage(t("jobAlertPreferencesSaved"));
    } catch (requestError) {
      setError(getUserSafeErrorMessage(requestError, t("jobAlertPreferencesSaveError")));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <StateMessage type="loading" title={t("loadingJobAlertPreferences")} description={t("pleaseWait")} />;

  return (
    <div className="min-w-0 space-y-5 sm:space-y-7">
      <header className="border-b border-slate-200 pb-5 sm:pb-7">
        <p className="text-sm font-semibold text-[#F97316]">{t("candidateNotifications")}</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{t("jobAlertPreferences")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{t("jobAlertPreferencesHelp")}</p>
      </header>

      {error ? <StateMessage type="error" title={t("jobAlertPreferencesSaveError")} description={error} /> : null}
      <form onSubmit={save} className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={form.jobAlerts} onChange={(event) => setForm((current) => ({ ...current, jobAlerts: event.target.checked }))} className="mt-1 h-5 w-5 accent-orange-600" />
            <span><span className="flex items-center gap-2 font-bold text-slate-900"><BellRing size={18} className="text-orange-600" />{t("enableMatchingJobAlerts")}</span><span className="mt-1 block text-sm leading-6 text-slate-500">{t("enableMatchingJobAlertsHelp")}</span></span>
          </label>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="font-bold text-slate-900">{t("alertChannels")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("alertConsentHelp")}</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
              <input type="checkbox" checked={form.emailJobAlertsConsent} onChange={(event) => setForm((current) => ({ ...current, emailJobAlertsConsent: event.target.checked, emailNotifications: event.target.checked || current.emailNotifications }))} className="mt-1 h-5 w-5 accent-orange-600" />
              <span><span className="flex items-center gap-2 font-bold text-slate-900"><Mail size={17} />{t("emailJobAlerts")}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{t("emailJobAlertsConsentHelp")}</span></span>
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
              <input type="checkbox" checked={form.whatsappJobAlertsConsent} onChange={(event) => setForm((current) => ({ ...current, whatsappJobAlertsConsent: event.target.checked, whatsappNotifications: event.target.checked || current.whatsappNotifications }))} className="mt-1 h-5 w-5 accent-orange-600" />
              <span><span className="flex items-center gap-2 font-bold text-slate-900"><MessageCircle size={17} />{t("whatsappJobAlerts")}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{t("whatsappJobAlertsConsentHelp")}</span></span>
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="font-bold text-slate-900">{t("employmentTypesForAlerts")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("employmentTypesForAlertsHelp")}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {EMPLOYMENT_TYPES.map((type) => <label key={type} className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.jobTypes.includes(type)} onChange={() => toggleType(type)} className="h-5 w-5 accent-orange-600" />{t(typeMessage[type])}</label>)}
          </div>
          <label className="mt-5 block max-w-sm text-sm font-semibold text-slate-700">{t("alertReminderTiming")}<select value={form.jobAlertReminderHours} onChange={(event) => setForm((current) => ({ ...current, jobAlertReminderHours: Number(event.target.value) }))} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3"><option value={6}>{t("afterHours", { count: 6 })}</option><option value={24}>{t("afterHours", { count: 24 })}</option><option value={48}>{t("afterHours", { count: 48 })}</option><option value={72}>{t("afterHours", { count: 72 })}</option></select></label>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60">{saving ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}{saving ? t("saving") : t("savePreferences")}</button>
          {message ? <p role="status" className="text-sm font-semibold text-emerald-700">{message}</p> : null}
        </div>
      </form>
    </div>
  );
}
