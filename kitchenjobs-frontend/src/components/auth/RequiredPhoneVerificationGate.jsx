"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import OtpBoxInput from "@/components/auth/OtpBoxInput";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { logout, updateAuthUser } from "@/redux/slices/authSlice";

const phonePattern = /^[6-9]\d{9}$/;

export default function RequiredPhoneVerificationGate() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("phone");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const shouldBlock = useMemo(
    () => Boolean(user && (!user.phone || !user.isPhoneVerified)),
    [user]
  );

  if (!shouldBlock) return null;

  const sanitizedPhone = phone.replace(/\D/g, "").slice(-10);

  const handleSendOtp = async (event) => {
    event.preventDefault();

    if (!phonePattern.test(sanitizedPhone)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch("/auth/phone/send-otp", {
        method: "POST",
        body: JSON.stringify({ phone: sanitizedPhone }),
      });

      await readApiJson(response, "We could not send OTP. Please try again.");
      setStep("otp");
      setMessage("OTP sent to your mobile number.");
    } catch (requestError) {
      setError(
        getFriendlyErrorMessage(requestError, "We could not send OTP. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();

    const cleanOtp = otp.replace(/\D/g, "").slice(0, 6);
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError("Enter the 6-digit OTP.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch("/auth/phone/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          phone: sanitizedPhone,
          otp: cleanOtp,
        }),
      });

      const payload = await readApiJson(
        response,
        "We could not verify your mobile number. Please try again."
      );

      const nextUser = payload.data?.user || {
        phone: sanitizedPhone,
        isPhoneVerified: true,
      };
      dispatch(updateAuthUser(nextUser));
    } catch (requestError) {
      setError(
        getFriendlyErrorMessage(
          requestError,
          "We could not verify your mobile number. Please try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Local cleanup must still run when the logout request cannot reach the API.
    } finally {
      clearClientSession({ code: "USER_LOGOUT" });
      dispatch(logout());
      window.location.replace(user?.role === "recruiter" ? "/recruiter" : "/login");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="required-phone-title"
    >
      <div className="w-full max-w-md rounded-[28px] border border-orange-100 bg-white p-7 shadow-[0_30px_90px_rgba(15,23,42,0.28)]">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-lg shadow-orange-100">
            <Image
              src="/images/logo/logo-icon.svg"
              alt=""
              width={36}
              height={36}
              className="h-9 w-auto object-contain"
            />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#F97316]">
              Required
            </p>
            <h2
              id="required-phone-title"
              className="text-xl font-bold text-slate-900"
            >
              {step === "phone" ? "Add mobile number" : "Verify OTP"}
            </h2>
          </div>
        </div>

        <p className="mb-5 text-sm leading-6 text-slate-600">
          {step === "phone"
            ? "Please add your mobile number to continue using your KitchenJobs dashboard. This cannot be skipped."
            : "Enter the 6-digit OTP sent to your mobile number to continue."}
        </p>

        <form
          onSubmit={step === "phone" ? handleSendOtp : handleVerifyOtp}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="required-phone"
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              Mobile Number
            </label>
            <input
              id="required-phone"
              type="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
                setError("");
                setMessage("");
              }}
              disabled={step === "otp" || isSubmitting}
              placeholder="Enter 10-digit mobile number"
              className="h-12 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 text-sm text-slate-800 outline-none transition focus:border-[#F97316] focus:bg-white focus:ring-8 focus:ring-orange-50 disabled:bg-slate-50"
              inputMode="numeric"
              maxLength={10}
            />
          </div>

          {step === "otp" && (
            <div className="rounded-2xl border border-orange-100 bg-orange-50/60 px-4 py-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F97316]">
                SMS Verification
              </p>
              <p className="mt-1 text-sm font-medium text-slate-700">
                Verify OTP to unlock your dashboard.
              </p>
            </div>
          )}

          {step === "otp" && (
            <div>
              <label
                htmlFor="required-phone-otp"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                OTP
              </label>
              <OtpBoxInput
                value={otp}
                onChange={(nextOtp) => {
                  setOtp(nextOtp);
                  setError("");
                  setMessage("");
                }}
                autoFocus
                ariaLabel="Phone verification OTP"
              />
            </div>
          )}

          {message && (
            <p className="rounded-xl bg-green-50 px-4 py-3 text-xs font-semibold text-green-700">
              {message}
            </p>
          )}
          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
          >
            <ShieldCheck size={18} />
            {isSubmitting
              ? step === "phone"
                ? "Sending OTP..."
                : "Verifying..."
              : step === "phone"
                ? "Send OTP"
                : "Verify & Continue"}
          </button>

          {step === "otp" && (
            <button
              type="button"
              onClick={(event) => handleSendOtp(event)}
              disabled={isSubmitting}
              className="w-full text-xs font-bold text-[#F97316] hover:underline disabled:opacity-60"
            >
              Resend OTP
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSubmitting || isSigningOut}
          className="mt-4 w-full rounded-xl px-4 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSigningOut ? "Signing out..." : "Sign out and use another account"}
        </button>
      </div>
    </div>
  );
}
