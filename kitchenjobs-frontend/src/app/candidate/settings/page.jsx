"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  LockKeyhole,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { logout } from "@/redux/slices/authSlice";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

const notificationSettings = [
  {
    title: "Email job alerts (opt in)",
    key: "emailJobAlertsConsent",
    text: "I explicitly consent to personalized job-alert emails. Every email includes an unsubscribe link.",
    enabled: false,
  },
  {
    title: "WhatsApp job reminders (opt in)",
    key: "whatsappJobAlertsConsent",
    text: "I explicitly consent to WhatsApp reminders for matched jobs I have not opened, saved or applied to.",
    enabled: false,
  },
  {
    titleKey: "jobAlerts",
    key: "jobAlerts",
    textKey: "jobAlertsText",
    enabled: true,
  },
  
  {
    titleKey: "interviewReminders",
    key: "emailNotifications",
    textKey: "interviewRemindersText",
    enabled: true,
  },
 
];

const employmentTypes = [
  ["full_time", "Full-Time"],
  ["part_time", "Part-Time"],
  ["internship", "Internship"],
  ["contract", "Contract"],
  ["freelance", "Freelance"],
  ["temporary", "Temporary"],
];

export default function CandidateSettingsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t } = useCandidateLanguage();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const isAuthReady = hasHydrated;
  const candidateName =
    isAuthReady
      ? user?.name ||
        user?.fullName ||
        user?.username ||
        user?.email?.split("@")[0] ||
        ""
      : "";
  const candidateEmail = isAuthReady ? user?.email || "" : "";
  const candidatePhone = isAuthReady ? user?.phone || user?.mobile || "" : "";
  const candidateRole = isAuthReady
    ? user?.headline || user?.profileTitle || "Commis Chef"
    : "";
  const [headline, setHeadline] = useState(candidateRole);
  const [settings, setSettings] = useState({
    profileVisibility: "public",
    emailNotifications: true,
    whatsappNotifications: true,
    emailJobAlertsConsent: false,
    whatsappJobAlertsConsent: false,
    jobAlertReminderHours: 24,
    timezone: "Asia/Kolkata",
    smsNotifications: true,
    jobAlerts: true,
    recruiterMessages: true,
  });
  const [preferredEmploymentTypes, setPreferredEmploymentTypes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [securityMessage, setSecurityMessage] = useState("");
  const [deleteReason, setDeleteReason] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [endingSessions, setEndingSessions] = useState(false);

  useEffect(() => {
    apiFetch("/candidate/me")
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message);
        const candidate = result.data?.candidate;
        if (candidate?.headline) setHeadline(candidate.headline);
        if (candidate?.settings) {
          setSettings((current) => ({ ...current, ...candidate.settings }));
        }
        setPreferredEmploymentTypes(candidate?.jobPreferences?.jobTypes || []);
      })
      .catch(() => {});
  }, []);


  const endAllSessions = async () => {
    if (endingSessions) return;
    const confirmed = window.confirm(t("endSessionsConfirm"));
    if (!confirmed) return;

    setEndingSessions(true);
    setSecurityMessage("");
    try {
      await apiFetch("/auth/logout", { method: "POST" }).catch(() => null);
      clearClientSession({ code: "USER_LOGOUT" });
      dispatch(logout());
      router.replace("/login");
    } finally {
      setEndingSessions(false);
    }
  };

  const requestAccountDeletion = async () => {
    if (deletingAccount) return;
    const confirmed = window.confirm(t("deleteAccountConfirm"));
    if (!confirmed) return;

    setDeletingAccount(true);
    setMessage("");
    try {
      const response = await apiFetch("/candidate/account", {
        method: "DELETE",
        body: JSON.stringify({ reason: deleteReason }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("deleteAccountError"));

      clearClientSession({ code: "ACCOUNT_DELETION_SCHEDULED" });
      dispatch(logout());
      router.replace("/login?accountDeletion=scheduled");
    } catch (error) {
      setMessage(error.message || t("deleteAccountError"));
    } finally {
      setDeletingAccount(false);
    }
  };
  const saveSettings = async () => {
    setSaving(true);
    setMessage("");
    try {
      const [profileResponse, settingsResponse, alertPreferencesResponse] = await Promise.all([
        apiFetch("/candidate/me", {
          method: "PATCH",
          body: JSON.stringify({ headline }),
        }),
        apiFetch("/candidate/settings", {
          method: "PATCH",
          body: JSON.stringify(settings),
        }),
        apiFetch("/candidate/job-alerts/preferences", {
          method: "PATCH",
          body: JSON.stringify({ jobTypes: preferredEmploymentTypes }),
        }),
      ]);
      const profileResult = await profileResponse.json().catch(() => ({}));
      const settingsResult = await settingsResponse.json().catch(() => ({}));
      const alertPreferencesResult = await alertPreferencesResponse.json().catch(() => ({}));
      if (!profileResponse.ok) throw new Error(profileResult.message);
      if (!settingsResponse.ok) throw new Error(settingsResult.message);
      if (!alertPreferencesResponse.ok) throw new Error(alertPreferencesResult.message);
      setMessage(t("settingsSaved"));
    } catch (error) {
      setMessage(error.message || t("settingsSaveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />

        <div className="relative z-10">
          <p className="text-sm font-semibold text-[#F97316]">
            {t("candidateSettings")}
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">
            {t("accountSettings")}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            {t("settingsDescription")}
          </p>
        </div>
      </section>

      {/* {t("accountSettings")} */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
            <UserRound size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("accountInformation")}
            </h2>
            <p className="text-sm text-gray-500">
              {t("updateBasicDetails")}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("fullName")}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <UserRound size={17} className="text-gray-400" />
              <input
                key={`name-${isAuthReady}-${candidateName}`}
                type="text"
                defaultValue={candidateName}
                disabled
                placeholder="Enter your full name"
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("emailAddress")}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <Mail size={17} className="text-gray-400" />
              <input
                key={`email-${isAuthReady}-${candidateEmail}`}
                type="email"
                defaultValue={candidateEmail}
                disabled
                placeholder="Enter your email"
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("mobileNumber")}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <Phone size={17} className="text-gray-400" />
              <input
                key={`phone-${isAuthReady}-${candidatePhone}`}
                type="text"
                defaultValue={candidatePhone}
                disabled
                placeholder="Enter your phone number"
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("currentRole")}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <ShieldCheck size={17} className="text-gray-400" />
              <input
                type="text"
                value={headline}
                onChange={(event) => setHeadline(event.target.value)}
                placeholder="Enter your current role"
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={saveSettings}
          disabled={saving}
          className="mt-6 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:opacity-60"
        >
          {saving ? t("saving") : t("saveChanges")}
        </button>
        {message && <p className="mt-3 text-sm text-gray-600">{message}</p>}
      </section>

      {/* {t("security")} */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
            <LockKeyhole size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("security")}
            </h2>
            <p className="text-sm text-gray-500">
              {t("keepAccountSecure")}
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
            <h3 className="font-bold text-[#1F2937]">
              {t("changePassword")}
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              {t("changePasswordText")}
            </p>
            <button className="mt-5 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50">
              {t("updatePassword")}
            </button>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
            <h3 className="font-bold text-[#1F2937]">
              {t("loginSessions")}
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              {t("loggedInDevice")}
            </p>
            <button className="mt-5 inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50">
              <LogOut size={16} />
              {t("manageSessions")}
            </button>
          </div>
        </div>
      </section>

      {/* {t("notifications")} */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
            <Bell size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("notifications")}
            </h2>
            <p className="text-sm text-gray-500">
              {t("notificationSettingsText")}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {notificationSettings.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5"
            >
              <div>
                <h3 className="font-bold text-[#1F2937]">
                  {item.title || t(item.titleKey)}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {item.text || t(item.textKey)}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSettings((current) => ({
                    ...current,
                    [item.key]: !current[item.key],
                  }))
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  settings[item.key] ? "bg-[#F97316]" : "bg-gray-200"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    settings[item.key] ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          ))}
          <label className="block rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
            <span className="font-bold text-[#1F2937]">WhatsApp reminder timing</span>
            <span className="mt-1 block text-sm text-gray-500">Hours after the email before an unengaged job reminder is sent.</span>
            <select value={settings.jobAlertReminderHours || 24} onChange={(event) => setSettings((current) => ({ ...current, jobAlertReminderHours: Number(event.target.value) }))} className="mt-3 rounded-xl border border-orange-200 bg-white px-4 py-2 text-sm font-semibold">
              <option value={6}>6 hours</option><option value={12}>12 hours</option><option value={24}>24 hours</option><option value={48}>48 hours</option><option value={72}>72 hours</option>
            </select>
          </label>
          <label className="block rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
            <span className="font-bold text-[#1F2937]">Notification timezone</span>
            <span className="mt-1 block text-sm text-gray-500">Quiet hours use this timezone. Alerts are held overnight and sent during daytime.</span>
            <select value={settings.timezone || "Asia/Kolkata"} onChange={(event) => setSettings((current) => ({ ...current, timezone: event.target.value }))} className="mt-3 rounded-xl border border-orange-200 bg-white px-4 py-2 text-sm font-semibold">
              <option value="Asia/Kolkata">India (Asia/Kolkata)</option><option value="Asia/Dubai">UAE (Asia/Dubai)</option><option value="Europe/London">United Kingdom</option><option value="America/New_York">US Eastern</option><option value="America/Los_Angeles">US Pacific</option><option value="Asia/Singapore">Singapore</option>
            </select>
          </label>
          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
            <h3 className="font-bold text-[#1F2937]">Employment types for job alerts</h3>
            <p className="mt-1 text-sm text-gray-500">Only selected types are eligible. Leave all unselected to receive any employment type.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {employmentTypes.map(([value, label]) => {
                const selected = preferredEmploymentTypes.includes(value);
                return <button key={value} type="button" onClick={() => setPreferredEmploymentTypes((current) => selected ? current.filter((item) => item !== value) : [...current, value])} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${selected ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 bg-white text-gray-600"}`}>{label}</button>;
              })}
            </div>
          </div>
        </div>
      </section>
{/* {t("dangerZone")} */}
      <section className="rounded-[30px] border border-red-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <Trash2 size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-red-600">
              {t("dangerZone")}
            </h2>
            <p className="text-sm text-gray-500">
              {t("dangerZoneText")}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
          <h3 className="font-bold text-red-600">
            {t("deleteAccount")}
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Permanently delete your account, applications, resume and profile
            information from KitchenJobs.
          </p>

          <button className="mt-5 rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600">
            {t("deleteAccount")}
          </button>
        </div>
      </section>
    </div>
  );
}


