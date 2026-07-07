"use client";

import { useEffect, useState } from "react";
import { KeyRound, Loader2, Mail, Phone, Save, ShieldCheck, User } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const normalizePhone = (value = "") =>
  String(value)
    .replace(/\D/g, "")
    .slice(-10);

export default function AdminProfilePage() {
  const [admin, setAdmin] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [pendingChange, setPendingChange] = useState(null);
  const [otpForm, setOtpForm] = useState({ emailOtp: "", phoneOtp: "" });
  const [totpSetup, setTotpSetup] = useState(null);
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/admin-auth/me");
        const result = await readApiJson(response, "Unable to load admin profile.");
        const profile = result.data?.admin || null;
        setAdmin(profile);
        setForm({
          name: profile?.name || "",
          email: profile?.email || "",
          phone: profile?.phone || "",
        });
      } catch (requestError) {
        setError(requestError.message || "Unable to load admin profile.");
      } finally {
        setLoading(false);
      }
    };

    const timer = window.setTimeout(() => {
      load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: field === "phone" ? normalizePhone(value) : value,
    }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiFetch("/admin-auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
        }),
      });
      const result = await readApiJson(response, "Unable to update admin profile.");
      const updatedAdmin = result.data?.admin || null;
      if (result.data?.requiresVerification) {
        setPendingChange(result.data);
        setOtpForm({ emailOtp: "", phoneOtp: "" });
        setSuccess(
          `OTP sent to ${result.data.maskedEmail} and ${result.data.maskedPhone}. Verify both to complete contact change.`
        );
        return;
      }
      setAdmin(updatedAdmin);
      setForm({
        name: updatedAdmin?.name || "",
        email: updatedAdmin?.email || "",
        phone: updatedAdmin?.phone || "",
      });
      setSuccess("Admin profile updated successfully.");
    } catch (requestError) {
      setError(requestError.message || "Unable to update admin profile.");
    } finally {
      setSaving(false);
    }
  };

  const verifyContactChange = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiFetch("/admin-auth/me/verify-contact-change", {
        method: "POST",
        body: JSON.stringify({
          changeId: pendingChange?.changeId,
          emailOtp: otpForm.emailOtp,
          phoneOtp: otpForm.phoneOtp,
        }),
      });
      await readApiJson(response, "Unable to verify contact change.");
      setSuccess("Contact details updated. Please sign in again.");
      setPendingChange(null);
      window.setTimeout(() => {
        window.location.replace("/kj-ops-access");
      }, 1200);
    } catch (requestError) {
      setError(requestError.message || "Unable to verify contact change.");
    } finally {
      setSaving(false);
    }
  };

  const updateTwoFactor = async ({ enabled, method }) => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch("/admin-auth/me/2fa", {
        method: "PATCH",
        body: JSON.stringify({ enabled, method }),
      });
      const result = await readApiJson(response, "Unable to update 2FA settings.");
      setAdmin(result.data?.admin || admin);
      setSuccess(result.message || "2FA settings updated.");
    } catch (requestError) {
      setError(requestError.message || "Unable to update 2FA settings.");
    } finally {
      setSaving(false);
    }
  };

  const startAuthenticatorSetup = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch("/admin-auth/me/2fa/authenticator/start", {
        method: "POST",
        body: JSON.stringify({}),
      });
      const result = await readApiJson(response, "Unable to start authenticator setup.");
      setTotpSetup(result.data || null);
      setTotpCode("");
      setSuccess("Add this setup key in Google Authenticator, then verify the code.");
    } catch (requestError) {
      setError(requestError.message || "Unable to start authenticator setup.");
    } finally {
      setSaving(false);
    }
  };

  const verifyAuthenticatorSetup = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch("/admin-auth/me/2fa/authenticator/verify", {
        method: "POST",
        body: JSON.stringify({ otp: totpCode }),
      });
      const result = await readApiJson(response, "Unable to verify authenticator code.");
      setAdmin(result.data?.admin || admin);
      setTotpSetup(null);
      setTotpCode("");
      setSuccess(result.message || "Authenticator 2FA enabled.");
    } catch (requestError) {
      setError(requestError.message || "Unable to verify authenticator code.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-600">
          Admin profile
        </p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">
          Profile & security details
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-500">
          Manage your Administrative identity. Email and phone changes are validated and protected from duplicates.
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-600" />
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
          {success}
        </div>
      ) : null}

      {!loading && admin ? (
        <div className="grid min-w-0 gap-6 xl:grid-cols-[1fr_0.8fr]">
          <form
            onSubmit={saveProfile}
            className="min-w-0 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                <User size={22} />
              </div>
              <div className="min-w-0">
                <h2 className="break-words text-lg font-black text-gray-900">
                  {admin.name}
                </h2>
                <p className="break-all text-sm font-semibold text-gray-500">
                  {admin.email}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-bold text-gray-700">Full name</span>
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 focus-within:border-orange-400">
                  <User size={18} className="shrink-0 text-gray-400" />
                  <input
                    value={form.name}
                    onChange={(event) => updateField("name", event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-gray-900 outline-none"
                    maxLength={80}
                    required
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-sm font-bold text-gray-700">
                  Mobile number
                </span>
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 focus-within:border-orange-400">
                  <Phone size={18} className="shrink-0 text-gray-400" />
                  <input
                    value={form.phone}
                    onChange={(event) => updateField("phone", event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-gray-900 outline-none"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile"
                    required
                  />
                </div>
              </label>

              <label className="block md:col-span-2">
                <span className="text-sm font-bold text-gray-700">
                  Email address
                </span>
                <div className="mt-2 flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 focus-within:border-orange-400">
                  <Mail size={18} className="shrink-0 text-gray-400" />
                  <input
                    value={form.email}
                    onChange={(event) => updateField("email", event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-gray-900 outline-none"
                    type="email"
                    required
                  />
                </div>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white shadow-lg shadow-orange-100 transition hover:bg-orange-700 disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save Profile
            </button>

            {pendingChange ? (
              <div
                className="mt-6 rounded-2xl border border-orange-100 bg-orange-50 p-4"
              >
                <h3 className="text-base font-black text-gray-900">
                  Verify current email and phone
                </h3>
                <p className="mt-1 text-sm font-semibold text-gray-600">
                  OTP was sent to your old/current email and phone. This pending change expires in {pendingChange.expiresInMinutes} minutes.
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-bold text-gray-700">
                      Email OTP
                    </span>
                    <input
                      value={otpForm.emailOtp}
                      onChange={(event) =>
                        setOtpForm((current) => ({
                          ...current,
                          emailOtp: event.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                      className="mt-2 w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-center text-lg font-black tracking-[0.35em] text-gray-900 outline-none focus:border-orange-400"
                      inputMode="numeric"
                      maxLength={6}
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-bold text-gray-700">
                      Phone OTP
                    </span>
                    <input
                      value={otpForm.phoneOtp}
                      onChange={(event) =>
                        setOtpForm((current) => ({
                          ...current,
                          phoneOtp: event.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                      className="mt-2 w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-center text-lg font-black tracking-[0.35em] text-gray-900 outline-none focus:border-orange-400"
                      inputMode="numeric"
                      maxLength={6}
                      required
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={verifyContactChange}
                  disabled={saving}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-950 px-5 py-3 text-sm font-black text-white transition hover:bg-gray-800 disabled:opacity-60"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                  Verify & Update Contact
                </button>
              </div>
            ) : null}
          </form>

          <div className="min-w-0 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h2 className="text-lg font-black text-gray-900">
                  Security status
                </h2>
                <p className="text-sm text-gray-500">
                  Protected admin workspace
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {[
                ["Role", admin.role || "admin"],
                [
                  "Login 2FA",
                  admin.adminTwoFactorEnabled
                    ? `${admin.adminTwoFactorMethod || "sms"} enabled`
                    : "Off",
                ],
                ["Session protection", "Enabled"],
                ["Email changes", "Allowed with validation"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-xl bg-gray-50 p-3 text-sm"
                >
                  <span className="font-bold text-gray-700">{label}</span>
                  <span className="break-all text-right font-black text-gray-900">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
              <div className="flex items-center gap-2">
                <KeyRound className="text-orange-600" size={18} />
                <h3 className="text-base font-black text-gray-900">Login 2FA method</h3>
              </div>
              <p className="mt-2 text-sm text-gray-600">
                Authenticator is recommended because it does not use paid SMS OTP.
              </p>

              <div className="mt-4 grid gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => updateTwoFactor({ enabled: true, method: "sms" })}
                  className="rounded-xl border border-orange-200 bg-white px-4 py-3 text-left text-sm font-black text-gray-800 hover:border-orange-400 disabled:opacity-60"
                >
                  Enable SMS OTP
                  <span className="mt-1 block text-xs font-semibold text-gray-500">
                    Sends MSG91 OTP on each admin login.
                  </span>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={startAuthenticatorSetup}
                  className="rounded-xl border border-orange-200 bg-white px-4 py-3 text-left text-sm font-black text-gray-800 hover:border-orange-400 disabled:opacity-60"
                >
                  Set up Google Authenticator
                  <span className="mt-1 block text-xs font-semibold text-gray-500">
                    No SMS cost. Use any authenticator app.
                  </span>
                </button>

                {admin.adminTwoFactorEnabled ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      updateTwoFactor({
                        enabled: false,
                        method: admin.adminTwoFactorMethod || "sms",
                      })
                    }
                    className="rounded-xl border border-red-100 bg-white px-4 py-3 text-left text-sm font-black text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    Disable 2FA
                  </button>
                ) : null}
              </div>

              {totpSetup ? (
                <div className="mt-4 rounded-xl border border-orange-200 bg-white p-4">
                  <p className="text-sm font-black text-gray-900">Manual setup key</p>
                  <p className="mt-2 break-all rounded-lg bg-gray-50 p-3 font-mono text-sm font-bold text-gray-800">
                    {totpSetup.secret}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-gray-500">
                    In Google Authenticator choose “Enter setup key”, then verify the 6-digit code below.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <input
                      value={totpCode}
                      onChange={(event) =>
                        setTotpCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="6-digit code"
                      className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-3 text-center text-sm font-black tracking-[0.25em] outline-none focus:border-orange-400"
                    />
                    <button
                      type="button"
                      disabled={saving || totpCode.length !== 6}
                      onClick={verifyAuthenticatorSetup}
                      className="rounded-xl bg-orange-600 px-4 py-3 text-sm font-black text-white disabled:opacity-60"
                    >
                      Verify
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
