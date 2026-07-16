"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const numberFields = [
  ["minimumScore", "Minimum match score"], ["dailyPriorityLimit", "Top matches per day"],
  ["maxEmailsPerCandidatePerDay", "Email daily limit"], ["maxWhatsappPerCandidatePerDay", "WhatsApp daily limit"],
  ["jobCooldownMinutes", "Job update cooldown (minutes)"], ["reminderDelayHours", "Reminder delay (hours)"],
  ["quietHoursStart", "Quiet hours start (0-23)"], ["quietHoursEnd", "Quiet hours end (0-23)"],
  ["verifiedEmployerBoost", "Verified employer boost"], ["premiumEmployerBoost", "Premium employer boost"],
  ["learningBoostMax", "Learning boost maximum"],
  ["learningIgnoreAfterDays", "Treat unopened as ignored after days"],
];

export default function JobAlertAnalyticsPage() {
  const [data, setData] = useState({ summary: {}, history: [] });
  const [config, setConfig] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    Promise.all([apiFetch("/admin/job-alerts/analytics").then(readApiJson), apiFetch("/admin/job-alerts/config").then(readApiJson)])
      .then(([analytics, settings]) => { setData(analytics.data || {}); setConfig(settings.data?.config || null); })
      .catch((reason) => setError(reason.message));
  }, []);
  const save = async () => {
    try {
      setError(""); setMessage("");
      const result = await apiFetch("/admin/job-alerts/config", { method: "PATCH", body: JSON.stringify(config) }).then(readApiJson);
      setConfig(result.data.config); setMessage("Job-alert policy saved.");
    } catch (reason) { setError(reason.message); }
  };
  const cards = [["Emails sent", data.summary.emailSent], ["Delivered", data.summary.emailDelivered], ["Job views", data.summary.viewed], ["WhatsApp", data.summary.whatsappSent], ["Applications", data.summary.applied], ["CTR", `${data.summary.clickThroughRate || 0}%`], ["Reminder success", `${data.summary.reminderSuccessRate || 0}%`]];
  return <div className="space-y-6">
    <div><h1 className="text-3xl font-black">Smart job-alert analytics</h1><p className="mt-2 text-sm text-gray-500">Job-centric channel performance, anti-spam policy and recommendation controls.</p></div>
    {error ? <div className="rounded-xl bg-red-50 p-4 text-red-700">{error}</div> : null}{message ? <div className="rounded-xl bg-green-50 p-4 text-green-700">{message}</div> : null}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value]) => <div key={label} className="rounded-2xl border bg-white p-5"><p className="text-sm text-gray-500">{label}</p><p className="mt-2 text-2xl font-black">{value || 0}</p></div>)}</div>
    {config ? <section className="rounded-2xl border bg-white p-6"><h2 className="text-xl font-black">Matching, frequency and delivery policy</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{numberFields.map(([key, label]) => <label key={key} className="text-sm font-bold">{label}<input type="number" value={config[key] ?? ""} onChange={(event) => setConfig({ ...config, [key]: Number(event.target.value) })} className="mt-2 w-full rounded-lg border p-3" /></label>)}</div><div className="mt-4 flex flex-wrap gap-6"><label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={config.requireVerifiedEmail !== false} onChange={(event) => setConfig({ ...config, requireVerifiedEmail: event.target.checked })} />Require verified email</label><label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={config.requireVerifiedPhone !== false} onChange={(event) => setConfig({ ...config, requireVerifiedPhone: event.target.checked })} />Require verified phone for WhatsApp</label></div><button onClick={save} className="mt-4 rounded-lg bg-orange-600 px-5 py-3 font-bold text-white">Save configuration</button></section> : null}
    <section className="overflow-x-auto rounded-2xl border bg-white p-6"><h2 className="text-xl font-black">Notification history</h2><table className="mt-4 w-full min-w-[900px] text-left text-sm"><thead><tr>{["Candidate", "Job", "Match", "Priority", "Email", "WhatsApp", "Viewed", "Applied", "Saved"].map((label) => <th key={label} className="border-b p-3">{label}</th>)}</tr></thead><tbody>{data.history.map((alert) => <tr key={alert._id}><td className="border-b p-3">{alert.candidateUser?.name || alert.candidateUser?.email}</td><td className="border-b p-3">{alert.job?.title}</td><td className="border-b p-3">{alert.matchScore}%</td><td className="border-b p-3">{alert.priorityScore ?? alert.matchScore}</td><td className="border-b p-3">{alert.email?.status}</td><td className="border-b p-3">{alert.whatsapp?.status}</td><td className="border-b p-3">{alert.engagement?.viewed ? "Yes" : "No"}</td><td className="border-b p-3">{alert.engagement?.applied ? "Yes" : "No"}</td><td className="border-b p-3">{alert.engagement?.saved ? "Yes" : "No"}</td></tr>)}</tbody></table></section>
  </div>;
}
