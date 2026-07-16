"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useAppDispatch } from "@/redux/hooks";
import { updateAuthUser } from "@/redux/slices/authSlice";
import OtpBoxInput from "./OtpBoxInput";

export default function EmailVerificationControl({ email, isVerified, onVerified }) {
  const dispatch = useAppDispatch();
  const [step, setStep] = useState("idle");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (isVerified) return <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600"><CheckCircle2 size={15} /> Verified</span>;

  const sendCode = async () => {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await apiFetch("/auth/email/send-otp", { method: "POST" });
      const result = await readApiJson(response, "Unable to send verification code.");
      if (result.data?.alreadyVerified) { dispatch(updateAuthUser(result.data.user)); onVerified?.(result.data.user); return; }
      setStep("otp");
      setMessage(result.data?.testOtp ? `Code sent. Test code: ${result.data.testOtp}` : "Code sent to your email.");
    } catch (requestError) { setError(requestError.message || "Unable to send verification code."); }
    finally { setBusy(false); }
  };

  const verifyCode = async () => {
    if (!/^\d{6}$/.test(otp)) { setError("Enter the complete 6-digit code."); return; }
    setBusy(true); setError("");
    try {
      const response = await apiFetch("/auth/email/verify-otp", { method: "POST", body: JSON.stringify({ otp }) });
      const result = await readApiJson(response, "Unable to verify email.");
      dispatch(updateAuthUser(result.data.user));
      onVerified?.(result.data.user);
      setMessage("Email verified successfully.");
    } catch (requestError) { setError(requestError.message || "Unable to verify email."); }
    finally { setBusy(false); }
  };

  return (
    <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-amber-800"><MailCheck size={16} /><span><strong>Not verified</strong>{email ? ` · ${email}` : ""}</span></div>
        {step === "idle" ? <button type="button" onClick={sendCode} disabled={busy} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F97316] px-3 text-xs font-semibold text-white disabled:opacity-60">{busy && <Loader2 size={13} className="animate-spin" />}Verify email</button> : null}
      </div>
      {step === "idle" ? <p className="mt-1.5 text-[11px] leading-4 text-amber-700">Optional — verification improves your profile score and visibility.</p> : null}
      {step === "otp" ? (
        <div className="mt-3 border-t border-amber-200 pt-3">
          <p className="mb-2 text-xs text-gray-600">Enter the 6-digit code sent to your email.</p>
          <OtpBoxInput value={otp} onChange={setOtp} ariaLabel="Email verification OTP" />
          <div className="mt-3 flex items-center gap-2">
            <button type="button" onClick={verifyCode} disabled={busy || otp.length !== 6} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F97316] px-4 text-xs font-semibold text-white disabled:opacity-50">{busy && <Loader2 size={13} className="animate-spin" />}Confirm code</button>
            <button type="button" onClick={sendCode} disabled={busy} className="h-9 px-2 text-xs font-semibold text-orange-600 disabled:opacity-50">Resend</button>
          </div>
        </div>
      ) : null}
      {message ? <p className="mt-2 text-xs font-medium text-emerald-600">{message}</p> : null}
      {error ? <p className="mt-2 text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  );
}
