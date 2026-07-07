"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import OtpBoxInput from "@/components/auth/OtpBoxInput";

const phonePattern = /^[6-9]\d{9}$/;
const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,72}$/;

const getInitialResetPhone = () =>
  typeof window === "undefined"
    ? ""
    : new URLSearchParams(window.location.search)
        .get("phone")
        ?.replace(/\D/g, "")
        .slice(-10) || "";

const maskPhone = (phone = "") =>
  phone ? `******${phone.slice(-4)}` : "your registered admin mobile number";

export default function AdminResetPasswordPage() {
  const router = useRouter();
  const initialPhone = getInitialResetPhone();
  const [form, setForm] = useState(() => ({
    phone: initialPhone,
    otp: "",
    password: "",
    confirmPassword: "",
  }));
  const [otpSent, setOtpSent] = useState(Boolean(initialPhone));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const updateField = (field, value) => {
    const nextValue = field === "phone" || field === "otp" ? value.replace(/\D/g, "") : value;
    setForm((current) => ({ ...current, [field]: nextValue }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setStatus("");
    setSubmitError("");
  };

  const validate = () => {
    const nextErrors = {};
    const phone = form.phone.replace(/\D/g, "").slice(-10);
    const otp = form.otp.replace(/\D/g, "").slice(0, 6);

    if (!phonePattern.test(phone)) nextErrors.phone = "Enter a valid 10-digit admin mobile number.";
    if (!/^\d{6}$/.test(otp)) nextErrors.otp = "Enter the 6-digit OTP.";
    if (!passwordPattern.test(form.password)) {
      nextErrors.password = "Use 8-72 characters with uppercase, lowercase, number and special character.";
    }
    if (form.password !== form.confirmPassword) nextErrors.confirmPassword = "Passwords do not match.";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setStatus("");
    setSubmitError("");

    try {
      const response = await apiFetch("/admin-auth/password/reset-with-otp", {
        method: "POST",
        body: JSON.stringify({
          phone: form.phone.replace(/\D/g, "").slice(-10),
          otp: form.otp.replace(/\D/g, "").slice(0, 6),
          password: form.password,
        }),
      });
      await readApiJson(response, "Unable to reset admin password.");
      setStatus("Admin password reset successfully. Redirecting to admin login...");
      window.setTimeout(() => router.push("/kj-ops-access"), 900);
    } catch (requestError) {
      setSubmitError(getFriendlyErrorMessage(requestError, "Unable to reset admin password."));
    } finally {
      setSubmitting(false);
    }
  };

  const sendOtp = async () => {
    const phone = form.phone.replace(/\D/g, "").slice(-10);
    if (!phonePattern.test(phone)) {
      setErrors({ phone: "Enter a valid 10-digit admin mobile number." });
      return;
    }

    setSubmitting(true);
    setStatus("");
    setSubmitError("");
    try {
      const response = await apiFetch("/admin-auth/password/send-reset-otp", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      await readApiJson(response, "Unable to resend admin reset OTP.");
      setOtpSent(true);
      setStatus("A fresh admin reset OTP has been sent.");
    } catch (requestError) {
      setSubmitError(getFriendlyErrorMessage(requestError, "Unable to resend admin reset OTP."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtpSubmit = async (event) => {
    event.preventDefault();
    await sendOtp();
  };

  const inputClass =
    "h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fff7f0] px-4 py-8 text-slate-950 sm:px-6 lg:px-8">
      <div className="absolute -left-24 top-[-120px] h-80 w-80 rounded-full bg-orange-300/30 blur-3xl" />
      <div className="absolute -right-28 bottom-[-160px] h-96 w-96 rounded-full bg-slate-900/10 blur-3xl" />
      <div className="relative mx-auto flex min-h-[calc(100vh-64px)] max-w-lg items-center justify-center">
        <section className="w-full rounded-[32px] border border-orange-100 bg-white p-6 shadow-[0_30px_90px_rgba(15,23,42,0.14)] sm:p-8">
          <div className="mb-7 flex justify-center">
            <Image src="/images/logo/kitchenjobs.svg" alt="KitchenJobs" width={150} height={54} className="h-auto max-w-[150px]" priority />
          </div>

          <div className="mb-8 text-center">
            <div className="mx-auto inline-grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-orange-600">
              <LockKeyhole className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-3xl font-black tracking-tight">Reset admin password</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Use the OTP sent to your registered admin mobile number and create a new password.
            </p>
          </div>

          <form onSubmit={otpSent ? handleSubmit : handleSendOtpSubmit} className="space-y-5">
            {!otpSent ? (
              <label className="block">
                <span className="mb-2 block text-sm font-bold text-slate-800">Admin mobile number</span>
                <input type="tel" value={form.phone} onChange={(event) => updateField("phone", event.target.value.slice(0, 10))} className={inputClass} placeholder="Enter admin mobile number" inputMode="numeric" maxLength={10} />
                {errors.phone ? <p className="mt-1 text-xs font-bold text-red-600">{errors.phone}</p> : null}
              </label>
            ) : (
              <div className="rounded-2xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm font-bold text-slate-700">
                OTP sent to {maskPhone(form.phone)}
              </div>
            )}

            {otpSent ? (
              <>
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-800">OTP</span>
                    <button type="button" onClick={sendOtp} disabled={submitting} className="text-xs font-black text-orange-600 transition hover:text-orange-700 hover:underline disabled:opacity-60">
                      Resend OTP
                    </button>
                  </div>
                  <OtpBoxInput value={form.otp} onChange={(value) => updateField("otp", value)} ariaLabel="Admin password reset OTP" />
                  {errors.otp ? <p className="mt-2 text-xs font-bold text-red-600">{errors.otp}</p> : null}
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-slate-800">New password</span>
                  <div className="relative">
                    <input type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => updateField("password", event.target.value)} className={`${inputClass} pr-12`} placeholder="Create new password" />
                    <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-600" aria-label={showPassword ? "Hide password" : "Show password"}>
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.password ? <p className="mt-1 text-xs font-bold text-red-600">{errors.password}</p> : null}
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-slate-800">Confirm password</span>
                  <div className="relative">
                    <input type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={(event) => updateField("confirmPassword", event.target.value)} className={`${inputClass} pr-12`} placeholder="Confirm new password" />
                    <button type="button" onClick={() => setShowConfirmPassword((value) => !value)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-600" aria-label={showConfirmPassword ? "Hide password" : "Show password"}>
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.confirmPassword ? <p className="mt-1 text-xs font-bold text-red-600">{errors.confirmPassword}</p> : null}
                </label>
              </>
            ) : null}

            <button type="submit" disabled={submitting} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-200 disabled:translate-y-0 disabled:opacity-70">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting
                ? otpSent
                  ? "Resetting..."
                  : "Sending..."
                : otpSent
                  ? "Reset admin password"
                  : "Send admin reset OTP"}
            </button>
          </form>

          {status ? <p className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">{status}</p> : null}
          {submitError ? <p className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{submitError}</p> : null}

          <p className="mt-6 text-center text-sm text-slate-500">
            Remember password?
            <Link href="/kj-ops-access" className="ml-1 font-black text-orange-600 hover:underline">Back to admin login</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
