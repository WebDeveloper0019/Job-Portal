"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Eye,
  LockKeyhole,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { useAppSelector } from "@/redux/hooks";
import { apiFetch } from "@/lib/apiClient";

const notificationSettings = [
  {
    title: "Job Alerts",
    key: "jobAlerts",
    text: "Get notified when matching hospitality jobs are posted.",
    enabled: true,
  },
  
  {
    title: "Interview Reminders",
    key: "emailNotifications",
    text: "Get reminders before scheduled interviews.",
    enabled: true,
  },
 
];

const privacySettings = [
  {
    title: "Profile Visible to Recruiters",
    key: "profileVisibility",
    text: "Allow recruiters to discover your candidate profile.",
    enabled: true,
  },
  
 
];

export default function CandidateSettingsPage() {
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
    smsNotifications: true,
    jobAlerts: true,
    recruiterMessages: true,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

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
      })
      .catch(() => {});
  }, []);

  const saveSettings = async () => {
    setSaving(true);
    setMessage("");
    try {
      const [profileResponse, settingsResponse] = await Promise.all([
        apiFetch("/candidate/me", {
          method: "PATCH",
          body: JSON.stringify({ headline }),
        }),
        apiFetch("/candidate/settings", {
          method: "PATCH",
          body: JSON.stringify(settings),
        }),
      ]);
      const profileResult = await profileResponse.json().catch(() => ({}));
      const settingsResult = await settingsResponse.json().catch(() => ({}));
      if (!profileResponse.ok) throw new Error(profileResult.message);
      if (!settingsResponse.ok) throw new Error(settingsResult.message);
      setMessage("Settings saved successfully.");
    } catch (error) {
      setMessage(error.message || "Unable to save settings.");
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
            Candidate Settings
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">
            Account Settings
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Manage your account, privacy, notifications and security preferences.
          </p>
        </div>
      </section>

      {/* Account Settings */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
            <UserRound size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Account Information
            </h2>
            <p className="text-sm text-gray-500">
              Update your basic account details.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Full Name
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
              Email Address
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
              Phone Number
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
              Current Role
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
          {saving ? "Saving..." : "Save Changes"}
        </button>
        {message && <p className="mt-3 text-sm text-gray-600">{message}</p>}
      </section>

      {/* Security */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
            <LockKeyhole size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Security
            </h2>
            <p className="text-sm text-gray-500">
              Keep your candidate account secure.
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
            <h3 className="font-bold text-[#1F2937]">
              Change Password
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              Update your password regularly to keep your account safe.
            </p>
            <button className="mt-5 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50">
              Update Password
            </button>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
            <h3 className="font-bold text-[#1F2937]">
              Login Sessions
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              You are currently logged in on this device.
            </p>
            <button className="mt-5 inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50">
              <LogOut size={16} />
              Manage Sessions
            </button>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
            <Bell size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Notifications
            </h2>
            <p className="text-sm text-gray-500">
              Choose what updates you want to receive.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {notificationSettings.map((item) => (
            <div
              key={item.title}
              className="flex items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5"
            >
              <div>
                <h3 className="font-bold text-[#1F2937]">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {item.text}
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
        </div>
      </section>

      {/* Privacy */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
            <Eye size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              Privacy
            </h2>
            <p className="text-sm text-gray-500">
              Control how recruiters and companies see your profile.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {privacySettings.map((item) => (
            <div
              key={item.title}
              className="flex items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5"
            >
              <div>
                <h3 className="font-bold text-[#1F2937]">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {item.text}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSettings((current) => ({
                    ...current,
                    profileVisibility:
                      current.profileVisibility === "public"
                        ? "private"
                        : "public",
                  }))
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  settings.profileVisibility === "public"
                    ? "bg-[#F97316]"
                    : "bg-gray-200"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    settings.profileVisibility === "public"
                      ? "left-6"
                      : "left-1"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Danger Zone */}
      <section className="rounded-[30px] border border-red-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <Trash2 size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-red-600">
              Danger Zone
            </h2>
            <p className="text-sm text-gray-500">
              These actions are permanent and should be used carefully.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
          <h3 className="font-bold text-red-600">
            Delete Account
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Permanently delete your account, applications, resume and profile
            information from KitchenJobs.
          </p>

          <button className="mt-5 rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600">
            Delete Account
          </button>
        </div>
      </section>
    </div>
  );
}
