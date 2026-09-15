"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FcGoogle } from "react-icons/fc";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import AuthBrandLogo from "@/components/auth/AuthBrandLogo";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";
import { useLanguage } from "@/i18n/useLanguage";

const phonePattern = /^[6-9]\d{9}$/;

const ForgotPasswordForm = () => {
  const t = useTranslations("ui");
  const { localeHref } = useLanguage();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { googleError, isGoogleLoading, startGoogleAuth } = useGoogleAuth({
    role: "candidate",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const sanitizedPhone = phone.replace(/\D/g, "").slice(-10);

    if (!sanitizedPhone) {
      setFormError(t("phoneRequired"));
      return;
    }

    if (!phonePattern.test(sanitizedPhone)) {
      setFormError(t("phoneInvalid"));
      return;
    }

    setFormError("");
    setStatusMessage("");
    setIsSubmitting(true);

    try {
      const response = await apiFetch("/auth/password/send-reset-otp", {
        method: "POST",
        body: JSON.stringify({ phone: sanitizedPhone }),
      });

      await readApiJson(response, t("resetOtpSendFailure"));
      setStatusMessage(t("resetOtpSentOpening"));
      router.push(localeHref(`/reset-password?phone=${encodeURIComponent(sanitizedPhone)}`));
    } catch (error) {
      setFormError(
        getFriendlyErrorMessage(error, t("resetOtpSendFailure"))
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = `
    w-full
    h-12
    rounded-xl
    border
    border-orange-100
    bg-[#FFFCFA]
    px-4
    text-sm
    text-gray-800
    shadow-sm
    outline-none
    transition-all
    duration-300
    ease-in-out
    placeholder:text-gray-400
    hover:border-orange-200
    hover:bg-white
    focus:border-[#F97316]
    focus:bg-white
    focus:ring-8
    focus:ring-orange-50
  `;

  return (
    <div className="w-full max-w-md heading-font">
      <div className="w-full rounded-[24px] border border-orange-100 bg-white/95 p-8 backdrop-blur-xl shadow-[0_24px_70px_rgba(249,115,22,0.14)] transition-all duration-500 hover:shadow-[0_30px_80px_rgba(249,115,22,0.18)]">
        <div className="mb-6 flex justify-center">
          <AuthBrandLogo />
        </div>

        <div className="mb-7 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            {t("forgotPassword")}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {t("forgotPasswordHelp")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="phone"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              {t("mobileNumber")}
            </label>

            <input
              type="tel"
              name="phone"
              id="phone"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setFormError("");
                setStatusMessage("");
              }}
              placeholder={t("registeredMobilePlaceholder")}
              className={inputClass}
              inputMode="numeric"
              maxLength={10}
            />

            {formError && (
              <p className="mt-1 text-xs text-red-500">{formError}</p>
            )}
            {statusMessage && (
              <p className="mt-2 rounded-xl bg-green-50 px-4 py-3 text-xs font-medium text-green-700">
                {statusMessage}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
          >
            {isSubmitting ? t("sendingOtp") : t("sendResetOtp")}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-orange-100" />
          <span className="text-xs font-medium text-gray-400">{t("or")}</span>
          <div className="h-px flex-1 bg-orange-100" />
        </div>

        <button
          type="button"
          onClick={startGoogleAuth}
          disabled={isGoogleLoading}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-orange-100 bg-white text-sm font-semibold text-gray-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:bg-[#FFFCFA] hover:shadow-md active:scale-[0.98]"
        >
          <FcGoogle size={22} />
          {isGoogleLoading ? t("connecting") : t("continueGoogle")}
        </button>

        {googleError && (
          <p className="mt-3 text-center text-xs font-medium text-red-500">
            {googleError}
          </p>
        )}

        <p className="mt-6 text-center text-sm text-gray-600">
          {t("rememberPassword")}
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

export default ForgotPasswordForm;
