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
  Loader2,
  Globe2,
  Sparkles,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { logout, updateAuthUser } from "@/redux/slices/authSlice";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { StateMessage } from "@/components/ui/kitchen";

const notificationSettings = [
  {
    title: "Email job alerts (opt in)",
    key: "emailJobAlertsConsent",
    text: "I explicitly consent to personalized job-alert emails. Every email includes an unsubscribe link.",
  },
  {
    title: "WhatsApp job reminders (opt in)",
    key: "whatsappJobAlertsConsent",
    text: "I explicitly consent to WhatsApp reminders for matched jobs I have not opened, saved or applied to.",
  },
  {
    titleKey: "jobAlerts",
    key: "jobAlerts",
    textKey: "jobAlertsText",
  },
  
  {
    titleKey: "interviewReminders",
    key: "emailNotifications",
    textKey: "interviewRemindersText",
  },
  { title: "WhatsApp notifications", key: "whatsappNotifications", text: "Allow operational WhatsApp notifications where available." },
  { title: "SMS notifications", key: "smsNotifications", text: "Allow essential application and account updates by SMS." },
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
    ? user?.headline || user?.profileTitle || ""
    : "";
  const [headline, setHeadline] = useState(candidateRole);
  const [settings, setSettings] = useState({});
  const [aiProcessingPolicyVersion, setAiProcessingPolicyVersion] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [securityMessage, setSecurityMessage] = useState("");
  const [deleteReason, setDeleteReason] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [endingSessions, setEndingSessions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [messageType, setMessageType] = useState("");
  const [messageSection, setMessageSection] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [loadKey, setLoadKey] = useState(0);
  const [roleSuggestions, setRoleSuggestions] = useState([]);

  useEffect(() => {
    let active = true;
    apiFetch("/candidate/me")
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message);
        if (!active) return;
        const candidate = result.data?.candidate;
        if (candidate?.headline) setHeadline(candidate.headline);
        if (candidate?.settings) {
          setSettings((current) => ({
            ...current,
            ...candidate.settings,
            aiProcessingConsent: Boolean(candidate.aiProcessing?.consentCurrent),
          }));
          setAiProcessingPolicyVersion(
            candidate.aiProcessing?.policyVersion || ""
          );
        }
      })
      .catch((error) => { if (active) setLoadError(error.message || "Unable to load candidate settings."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadKey]);

  useEffect(() => {
    let active = true;
    const timeoutId = window.setTimeout(async () => {
      try {
        const query = new URLSearchParams({
          type: "job_role",
          limit: "12",
        });
        if (headline.trim()) query.set("q", headline.trim());
        const response = await apiFetch(`/master-data/search?${query.toString()}`);
        const result = await response.json().catch(() => ({}));
        if (!active || !response.ok) return;
        const suggestions = (result.data?.suggestions || [])
          .map((item) => (typeof item === "string" ? item : item?.name))
          .filter(Boolean);
        setRoleSuggestions([...new Set(suggestions)]);
      } catch {
        // Current role remains a free-text field if suggestions are unavailable.
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [headline]);


  const endAllSessions = async () => {
    if (endingSessions) return;
    const confirmed = window.confirm(t("endSessionsConfirm"));
    if (!confirmed) return;

    setEndingSessions(true);
    setSecurityMessage("");
    try {
      const response = await apiFetch("/auth/logout", { method: "POST" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to end all sessions.");
      clearClientSession({ code: "USER_LOGOUT" });
      dispatch(logout());
      router.replace("/login");
    } catch (error) {
      setSecurityMessage(error.message || "Unable to end all sessions. Please try again.");
    } finally {
      setEndingSessions(false);
    }
  };

  const requestAccountDeletion = async () => {
    if (deletingAccount) return;
    const confirmed = window.confirm(t("deleteAccountConfirm"));
    if (!confirmed) return;

    setDeletingAccount(true);
    setDeleteError("");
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
      setDeleteError(error.message || t("deleteAccountError"));
    } finally {
      setDeletingAccount(false);
    }
  };
  const saveSettings = async (section) => {
    if (saving || loading) return;
    setSaving(true);
    setMessage("");
    setMessageType("");
    setMessageSection(section);
    try {
      const editableSettings =
        section === "ai"
          ? {
              aiProcessingConsent: Boolean(settings.aiProcessingConsent),
              aiProcessingPolicyVersion,
            }
          : {
              headline,
              profileVisibility: settings.profileVisibility,
              emailNotifications: settings.emailNotifications,
              whatsappNotifications: settings.whatsappNotifications,
              emailJobAlertsConsent: settings.emailJobAlertsConsent,
              whatsappJobAlertsConsent: settings.whatsappJobAlertsConsent,
              smsNotifications: settings.smsNotifications,
              jobAlerts: settings.jobAlerts,
            };
      const response = await apiFetch("/candidate/settings", {
        method: "PATCH",
        body: JSON.stringify(editableSettings),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("settingsSaveError"));
      if (result.data?.settings) {
        const aiProcessing = result.data.aiProcessing;
        setSettings((current) => ({
          ...current,
          ...result.data.settings,
          ...(aiProcessing
            ? { aiProcessingConsent: Boolean(aiProcessing.consentCurrent) }
            : {}),
        }));
        if (aiProcessing?.policyVersion) {
          setAiProcessingPolicyVersion(aiProcessing.policyVersion);
        }
        dispatch(updateAuthUser({
          aiProcessingConsent: Boolean(
            aiProcessing?.consentCurrent ??
              result.data.settings.aiProcessingConsent
          ),
        }));
      }
      setMessage(t("settingsSaved"));
      setMessageType("success");
    } catch (error) {
      setMessage(error.message || t("settingsSaveError"));
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <StateMessage
        type="loading"
        title="Loading account settings"
        description="Fetching your profile, privacy and notification preferences."
      />
    );
  }

  if (loadError) {
    return (
      <StateMessage
        type="error"
        title="Unable to load settings"
        description={loadError}
        action={
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setLoadError("");
              setLoadKey((current) => current + 1);
            }}
            className="kj-button-primary"
          >
            Try again
          </button>
        }
      />
    );
  }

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
                list="current-role-suggestions"
                autoComplete="off"
                aria-describedby="current-role-help"
                placeholder="Search or enter your current role"
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
              <datalist id="current-role-suggestions">
                {roleSuggestions.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
            </div>
            <p id="current-role-help" className="mt-2 text-xs leading-5 text-gray-500">
              Start typing to see role suggestions, or enter your own job title.
            </p>
          </div>
        </div>

        <label className="mt-4 block rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
            <Globe2 size={16} /> Profile visibility
          </span>
          <select
            value={settings.profileVisibility}
            onChange={(event) =>
              setSettings((current) => ({
                ...current,
                profileVisibility: event.target.value,
              }))
            }
            className="mt-3 w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-semibold text-[#1F2937] outline-none focus:border-orange-400"
          >
            <option value="public">Visible to recruiters</option>
            <option value="only_applied_jobs">Only employers I apply to</option>
            <option value="private">Private</option>
          </select>
          <span className="mt-2 block text-sm text-gray-500">
            Control which employers can discover your candidate profile.
          </span>
        </label>

        <button
          type="button"
          onClick={() => saveSettings("account")}
          disabled={saving || loading}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}
          {saving ? t("saving") : t("saveChanges")}
        </button>
        {messageSection === "account" && message && (
          <p
            role={messageType === "error" ? "alert" : "status"}
            className={`mt-3 text-sm font-medium ${
              messageType === "error" ? "text-red-600" : "text-green-700"
            }`}
          >
            {message}
          </p>
        )}
      </section>

      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
            <Sparkles size={22} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#1F2937]">Google Gemini AI processing</h2>
            <p className="mt-1 text-sm leading-6 text-gray-500">
              Optional AI tools send Google Gemini only the data needed for the tool: your submitted role, goal or job details and relevant headline, city, skills, languages, experience, education or resume text. KitchenJobs removes direct contact fields and redacts common contact and identity-number patterns before sending. Do not add sensitive information to free-text fields.
            </p>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              KitchenJobs requires a paid Gemini API service. Google states that paid-service prompts and responses are not used to improve its products. Requests set <code>store: false</code>, which disables optional Gemini request logging for that call. Google may still retain prompts, context and outputs for up to 55 days for abuse monitoring under its terms. Review the{" "}
              <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="font-bold text-violet-700 underline">Gemini API terms</a>
              {" "}and{" "}
              <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="font-bold text-violet-700 underline">Google Privacy Policy</a>.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-5 rounded-2xl border border-violet-100 bg-violet-50/50 p-5">
          <div>
            <h3 className="font-bold text-slate-900">Allow AI processing</h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              This consent is off by default and is used only to generate the AI draft or guidance you request. You can withdraw it here at any time; withdrawal blocks future AI requests but cannot undo processing already completed.
              {aiProcessingPolicyVersion ? ` Notice version ${aiProcessingPolicyVersion}.` : ""}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(settings.aiProcessingConsent)}
            aria-label="Allow third-party AI processing"
            onClick={() => {
              const enabling = !settings.aiProcessingConsent;
              if (
                enabling &&
                !window.confirm(
                  `Allow KitchenJobs to send the listed profile, resume, job and goal data to Google Gemini to generate requested AI drafts under notice ${aiProcessingPolicyVersion}?`
                )
              ) {
                return;
              }
              setSettings((current) => ({
                ...current,
                aiProcessingConsent: enabling,
              }));
            }}
            className={`relative h-7 w-12 shrink-0 rounded-full transition ${
              settings.aiProcessingConsent ? "bg-violet-600" : "bg-gray-300"
            }`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                settings.aiProcessingConsent ? "left-6" : "left-1"
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => saveSettings("ai")}
          disabled={saving || loading || !aiProcessingPolicyVersion}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && messageSection === "ai" ? <Loader2 size={16} className="animate-spin" /> : null}
          {saving && messageSection === "ai" ? "Saving..." : "Save AI preference"}
        </button>
        {messageSection === "ai" && message ? (
          <p
            role={messageType === "error" ? "alert" : "status"}
            className={`mt-3 text-sm font-medium ${messageType === "error" ? "text-red-600" : "text-green-700"}`}
          >
            {message}
          </p>
        ) : null}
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
            <Link
              href="/forgot-password"
              className="mt-5 inline-flex rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
            >
              {t("updatePassword")}
            </Link>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
            <h3 className="font-bold text-[#1F2937]">
              {t("loginSessions")}
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              {t("loggedInDevice")}
            </p>
            <button
              type="button"
              onClick={endAllSessions}
              disabled={endingSessions}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {endingSessions ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
              {endingSessions ? "Ending sessions..." : "End all sessions"}
            </button>
          </div>
        </div>
        {securityMessage && (
          <p role="alert" className="mt-4 text-sm font-medium text-red-600">
            {securityMessage}
          </p>
        )}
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
                role="switch"
                aria-checked={Boolean(settings[item.key])}
                aria-label={`${item.title || t(item.titleKey)}: ${
                  settings[item.key] ? "on" : "off"
                }`}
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
        </div>
        <button
          type="button"
          onClick={() => saveSettings("notifications")}
          disabled={saving || loading}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}
          {saving ? t("saving") : "Save notification preferences"}
        </button>
        {messageSection === "notifications" && message && (
          <p
            role={messageType === "error" ? "alert" : "status"}
            className={`mt-3 text-sm font-medium ${
              messageType === "error" ? "text-red-600" : "text-green-700"
            }`}
          >
            {message}
          </p>
        )}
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
            Schedule your account for permanent deletion in 30 days. Your sessions
            will end and your profile will become private immediately. Sign in during
            the recovery period to cancel deletion.
          </p>

          <label className="mt-4 block text-sm font-semibold text-red-700">
            Reason for leaving <span className="font-normal text-gray-500">(optional)</span>
            <textarea
              value={deleteReason}
              onChange={(event) => setDeleteReason(event.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Tell us what we could improve"
              className="mt-2 block w-full resize-y rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-normal text-gray-700 outline-none focus:border-red-400"
            />
            <span className="mt-1 block text-right text-xs font-normal text-gray-400">
              {deleteReason.length}/300
            </span>
          </label>

          <button
            type="button"
            onClick={requestAccountDeletion}
            disabled={deletingAccount}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deletingAccount && <Loader2 size={16} className="animate-spin" />}
            {deletingAccount ? "Scheduling deletion..." : t("deleteAccount")}
          </button>
          {deleteError && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {deleteError}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}


