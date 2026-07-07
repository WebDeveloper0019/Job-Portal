"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BriefcaseBusiness,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import OtpBoxInput from "@/components/auth/OtpBoxInput";
import { startAuthentication } from "@simplewebauthn/browser";

const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState("credentials");
  const [form, setForm] = useState({ email: "", password: "", otp: "" });
  const [phone, setPhone] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [twoFactorMethod, setTwoFactorMethod] = useState("sms");
  const [availableTwoFactorMethods, setAvailableTwoFactorMethods] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: field === "otp" ? value.replace(/\D/g, "").slice(0, 6) : value,
    }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
    setError("");
    setMessage("");
  };

  const validateCredentials = () => {
    const errors = {};
    if (!form.email.trim()) {
      errors.email = "Admin email is required.";
    } else if (!emailPattern.test(form.email.trim())) {
      errors.email = "Enter a valid admin email address.";
    }
    if (!form.password) {
      errors.password = "Password is required.";
    } else if (form.password.length < 8 || form.password.length > 72) {
      errors.password = "Password must be 8 to 72 characters long.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submitCredentials = async (event, preferredMethod = "") => {
    event?.preventDefault?.();
    if (!validateCredentials()) return;

    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch("/admin-auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
          ...(preferredMethod ? { twoFactorMethod: preferredMethod } : {}),
        }),
      });
      const result = await readApiJson(response, "Unable to continue. Please try again.");

      if (!result.data?.requiresOtp) {
        window.location.replace("/kj-ops-console/dashboard");
        return;
      }

      setPhone(result.data?.phone || "");
      setMaskedPhone(result.data?.maskedPhone || "your registered mobile number");
      setAvailableTwoFactorMethods(result.data?.availableTwoFactorMethods || []);

      if (result.data?.requiresMethodSelection) {
        setStep("method");
        setMessage("Choose how you want to verify this login.");
        return;
      }

      if ((result.data?.twoFactorMethod || preferredMethod) === "passkey") {
        setTwoFactorMethod("passkey");
        await completePasskeyLogin(result.data?.passkeyOptions);
        return;
      }

      setTwoFactorMethod(result.data?.twoFactorMethod || preferredMethod || "sms");
      setStep("otp");
      setMessage(
        (result.data?.twoFactorMethod || preferredMethod) === "authenticator"
          ? "Enter your authenticator app code."
          : "Verification code sent."
      );
    } catch (requestError) {
      setError(getFriendlyErrorMessage(requestError, "Unable to continue. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const submitOtp = async (event) => {
    event.preventDefault();
    const otp = form.otp.replace(/\D/g, "").slice(0, 6);
    if (!/^\d{6}$/.test(otp)) {
      setFieldErrors({ otp: "Enter the 6-digit verification code." });
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch("/admin-auth/login/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          phone,
          email: form.email.trim().toLowerCase(),
          otp,
          twoFactorMethod,
        }),
      });
      await readApiJson(response, "Unable to verify the code.");
      window.location.replace("/kj-ops-console/dashboard");
    } catch (requestError) {
      setError(getFriendlyErrorMessage(requestError, "Unable to verify the code."));
    } finally {
      setSubmitting(false);
    }
  };

  const resendOtp = async () => {
    if (twoFactorMethod === "authenticator") return;
    if (!validateCredentials()) return;
    await submitCredentials(null, "sms");
  };

  const completePasskeyLogin = async (passkeyOptions) => {
    if (!passkeyOptions) {
      setError("Passkey login challenge is missing. Please try again.");
      setStep("method");
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const credential = await startAuthentication({ optionsJSON: passkeyOptions });
      const response = await apiFetch("/admin-auth/login/passkey/verify", {
        method: "POST",
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          credential,
        }),
      });
      await readApiJson(response, "Unable to verify passkey.");
      window.location.replace("/kj-ops-console/dashboard");
    } catch (requestError) {
      setError(getFriendlyErrorMessage(requestError, "Passkey verification was cancelled or failed."));
      setStep("method");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fff7f0] px-4 py-8 text-slate-950 sm:px-6 lg:px-8">
      <div className="absolute -left-24 top-[-120px] h-80 w-80 rounded-full bg-orange-300/30 blur-3xl" />
      <div className="absolute -right-28 bottom-[-160px] h-96 w-96 rounded-full bg-slate-900/10 blur-3xl" />
      <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-orange-100/80 to-transparent" />

      <div className="relative mx-auto flex min-h-[calc(100vh-64px)] max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[34px] border border-orange-100 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.16)] lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative hidden min-h-[680px] overflow-hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(249,115,22,0.35),transparent_32%),radial-gradient(circle_at_85%_75%,rgba(255,255,255,0.12),transparent_30%)]" />
            <div className="absolute left-10 right-10 top-28 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <div className="relative z-10 flex items-center justify-between">
              <Image
                src="/images/logo/kitchenjobs.svg"
                alt="KitchenJobs"
                width={150}
                height={54}
                className="h-auto rounded-2xl bg-white px-4 py-3 shadow-xl"
                priority
              />
              <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-[0.22em] text-orange-100">
                Admin
              </span>
            </div>

            <div className="relative z-10 max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-orange-300/20 bg-orange-400/10 px-4 py-2 text-sm font-bold text-orange-100">
                <Sparkles className="h-4 w-4" />
                KitchenJobs operations
              </span>
              <h1 className="mt-7 text-5xl font-black leading-[1.05] tracking-tight">
                Manage the platform with clarity and control.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-8 text-slate-300">
                Review recruiters, monitor activity, manage support requests, and keep the hiring marketplace running smoothly.
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-3 gap-3">
              {[
                [BriefcaseBusiness, "Recruiters"],
                [ShieldCheck, "Reviews"],
                [LockKeyhole, "Access"],
              ].map(([Icon, label]) => (
                <div
                  key={label}
                  className="rounded-3xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur"
                >
                  <Icon className="h-5 w-5 text-orange-300" />
                  <p className="mt-3 text-sm font-bold text-white">{label}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="flex min-h-[680px] items-center px-5 py-8 sm:px-8 lg:px-12">
            <div className="mx-auto w-full max-w-md">
              <div className="mb-8 flex justify-center lg:hidden">
                <Image
                  src="/images/logo/kitchenjobs.svg"
                  alt="KitchenJobs"
                  width={150}
                  height={54}
                  className="h-auto"
                  priority
                />
              </div>

              <div className="mb-8">
                <div className="inline-grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-orange-600 shadow-inner">
                  <LockKeyhole className="h-7 w-7" />
                </div>
                <h2 className="mt-5 text-3xl font-black tracking-tight text-slate-950">
                  {step === "credentials"
                    ? "Welcome back"
                    : step === "method"
                      ? "Choose verification"
                      : twoFactorMethod === "authenticator"
                        ? "Verify authenticator"
                        : "Verify OTP"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {step === "credentials"
                    ? "Sign in to continue to the KitchenJobs admin workspace."
                    : step === "method"
                      ? "Choose SMS OTP or Authenticator for this sign in."
                      : twoFactorMethod === "authenticator"
                        ? "Enter the 6-digit code from your authenticator app."
                        : `Enter the code sent to ${maskedPhone}.`}
                </p>
              </div>

              {step === "credentials" ? (
                <form onSubmit={submitCredentials} className="space-y-5">
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-slate-800">
                      Email address
                    </span>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(event) => updateField("email", event.target.value)}
                      className={inputClass}
                      placeholder="admin@kitchenjobs.in"
                      autoComplete="email"
                    />
                    {fieldErrors.email ? (
                      <span className="mt-1 block text-xs font-bold text-red-600">
                        {fieldErrors.email}
                      </span>
                    ) : null}
                  </label>

                  <label className="block">
                    <span className="mb-2 flex items-center justify-between text-sm font-bold text-slate-800">
                      <span>Password</span>
                      <Link
                        href="/kj-ops-access/forgot-password"
                        className="text-xs font-black text-orange-600 transition hover:text-orange-700 hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </span>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={(event) => updateField("password", event.target.value)}
                        className={`${inputClass} pr-12`}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-orange-600"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {fieldErrors.password ? (
                      <span className="mt-1 block text-xs font-bold text-red-600">
                        {fieldErrors.password}
                      </span>
                    ) : null}
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-200 disabled:translate-y-0 disabled:opacity-70"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {submitting ? "Please wait..." : "Continue"}
                    {!submitting ? (
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                    ) : null}
                  </button>
                </form>
              ) : step === "method" ? (
                <div className="space-y-4">
                  <div className="rounded-3xl border border-orange-100 bg-orange-50/70 px-4 py-4">
                    <p className="text-sm font-bold text-slate-900">Password verified</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Choose a verification method. SMS sends a paid MSG91 OTP; Authenticator uses your app code.
                    </p>
                  </div>

                  {availableTwoFactorMethods.includes("passkey") ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setTwoFactorMethod("passkey");
                        submitCredentials(null, "passkey");
                      }}
                      className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-4 text-left transition hover:border-orange-400 hover:bg-orange-50 disabled:opacity-60"
                    >
                      <span className="block text-sm font-black text-slate-900">Use Passkey</span>
                      <span className="mt-1 block text-xs font-semibold text-slate-500">Use Windows Hello, fingerprint, security key, or phone passkey. No code required.</span>
                    </button>
                  ) : null}

                  {availableTwoFactorMethods.includes("authenticator") ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setTwoFactorMethod("authenticator");
                        submitCredentials(null, "authenticator");
                      }}
                      className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-4 text-left transition hover:border-orange-400 hover:bg-orange-50 disabled:opacity-60"
                    >
                      <span className="block text-sm font-black text-slate-900">Use Authenticator app</span>
                      <span className="mt-1 block text-xs font-semibold text-slate-500">No SMS cost. Enter the current Google Authenticator code.</span>
                    </button>
                  ) : null}

                  {availableTwoFactorMethods.includes("sms") ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setTwoFactorMethod("sms");
                        submitCredentials(null, "sms");
                      }}
                      className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-4 text-left transition hover:border-orange-400 hover:bg-orange-50 disabled:opacity-60"
                    >
                      <span className="block text-sm font-black text-slate-900">Send SMS OTP</span>
                      <span className="mt-1 block text-xs font-semibold text-slate-500">Send OTP to {maskedPhone || "your registered mobile number"}.</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      setStep("credentials");
                      setError("");
                      setMessage("");
                    }}
                    className="text-xs font-bold text-slate-500 transition hover:text-slate-900"
                  >
                    Change login details
                  </button>
                </div>
              ) : (
                <form onSubmit={submitOtp} className="space-y-5">
                  <div className="rounded-3xl border border-orange-100 bg-orange-50/70 px-4 py-4">
                    <p className="text-sm font-bold text-slate-900">Verification required</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {twoFactorMethod === "authenticator"
                        ? "Open Google Authenticator or your authenticator app and enter the current code."
                        : "Use the latest code sent to your registered mobile number."}
                    </p>
                  </div>

                  <label className="block">
                    <span className="mb-3 block text-sm font-bold text-slate-800">
                      {twoFactorMethod === "authenticator" ? "Authenticator code" : "OTP code"}
                    </span>
                    <OtpBoxInput
                      value={form.otp}
                      onChange={(value) => updateField("otp", value)}
                      autoFocus
                      ariaLabel={twoFactorMethod === "authenticator" ? "Admin authenticator code" : "Admin login OTP"}
                    />
                    {fieldErrors.otp ? (
                      <span className="mt-2 block text-xs font-bold text-red-600">
                        {fieldErrors.otp}
                      </span>
                    ) : null}
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-200 disabled:translate-y-0 disabled:opacity-70"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {submitting ? "Verifying..." : "Open admin dashboard"}
                  </button>

                  <div className="flex items-center justify-between text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setStep("credentials");
                        setForm((current) => ({ ...current, otp: "" }));
                        setError("");
                        setMessage("");
                      }}
                      className="text-slate-500 transition hover:text-slate-900"
                    >
                      Change details
                    </button>
                    {twoFactorMethod === "sms" ? (
                      <button
                        type="button"
                        onClick={resendOtp}
                        disabled={submitting}
                        className="text-orange-600 transition hover:text-orange-700 hover:underline disabled:opacity-60"
                      >
                        Resend code
                      </button>
                    ) : null}
                  </div>
                </form>
              )}

              {message ? (
                <p className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                  {message}
                </p>
              ) : null}

              {error ? (
                <p className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                  {error}
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

