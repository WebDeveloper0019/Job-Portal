"use client";

import React, { useState } from "react";
import Link from "next/link";
import AuthBrandLogo from "@/components/auth/AuthBrandLogo";
import OtpBoxInput from "@/components/auth/OtpBoxInput";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/i18n/useLanguage";

const VerifyEmailForm = () => {
  const t = useTranslations("ui");
  const { localeHref } = useLanguage();
  const [otp, setOtp] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      setFormError(t("otpSixDigits"));
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const response = await apiFetch("/auth/email/verify-otp", {
        method: "POST",
        body: JSON.stringify({ otp }),
      });
      const result = await readApiJson(response, t("emailVerifyFailure"));
      setMessage(result.message || t("emailVerifiedSuccess"));
      window.setTimeout(() => router.push(localeHref("/")), 600);
    } catch (requestError) {
      setFormError(requestError.message || t("emailVerifyFailure"));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    setFormError("");
    setMessage("");
    try {
      const response = await apiFetch("/auth/email/send-otp", { method: "POST" });
      const result = await readApiJson(response, t("codeResendFailure"));
      setMessage(result.message || t("freshVerificationCode"));
    } catch (requestError) {
      setFormError(requestError.message || t("codeResendFailure"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md heading-font">
      <div className="w-full rounded-[24px] border  bg-white/95 p-8 backdrop-blur-xl  transition-all duration-500 hover:shadow-[0_30px_80px_rgba(249,115,22,0.18)]">
        <div className="mb-6 flex justify-center">
          <AuthBrandLogo />
        </div>

        <div className="mb-7 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            {t("verifyOtp")}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {t("verifyEmailInstruction")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-3 block text-center text-sm font-medium text-gray-700">
              {t("verificationCode")}
            </label>

            <OtpBoxInput
              value={otp}
              onChange={(nextOtp) => {
                setOtp(nextOtp);
                setFormError("");
              }}
              autoFocus
              ariaLabel={t("verificationOtp")}
            />

            {formError && (
              <p role="alert" className="mt-3 text-center text-xs text-red-500">
                {formError}
              </p>
            )}
            {message ? <p role="status" className="mt-3 text-center text-xs font-semibold text-emerald-600">{message}</p> : null}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
          >
            {loading ? t("pleaseWait") : t("verifyAccount")}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          {t("didNotReceiveCode")}
          <button
            type="button"
            onClick={handleResendOtp}
            disabled={loading}
            className="ml-1 font-semibold text-[#F97316] transition hover:text-orange-600 hover:underline"
          >
            {t("resendOtp")}
          </button>
        </p>

        <p className="mt-5 text-center text-sm text-gray-600">
          {t("alreadyVerified")}
          <Link
            href={localeHref("/login")}
            className="ml-1 font-semibold text-[#F97316] transition hover:text-orange-600 hover:underline"
          >
            {t("login")}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyEmailForm;
