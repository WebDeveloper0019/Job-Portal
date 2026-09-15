"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import AuthBrandLogo from "@/components/auth/AuthBrandLogo";
import OtpBoxInput from "@/components/auth/OtpBoxInput";
import { useLanguage } from "@/i18n/useLanguage";

const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,72}$/;
const phonePattern = /^[6-9]\d{9}$/;

const ResetPasswordForm = () => {
  const t = useTranslations("ui");
  const { localeHref } = useLanguage();
  const router = useRouter();
  const [formData, setFormData] = useState(() => ({
    phone:
      typeof window === "undefined"
        ? ""
        : new URLSearchParams(window.location.search)
            .get("phone")
            ?.replace(/\D/g, "")
            .slice(-10) || "",
    otp: "",
    password: "",
    confirmPassword: "",
  }));

  const [formErrors, setFormErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue =
      name === "phone" || name === "otp" ? value.replace(/\D/g, "") : value;

    setFormData({ ...formData, [name]: nextValue });
    setFormErrors({ ...formErrors, [name]: "" });
    setSubmitError("");
    setStatusMessage("");
  };

  const validateForm = () => {
    const errors = {};
    const phone = formData.phone.replace(/\D/g, "").slice(-10);
    const otp = formData.otp.replace(/\D/g, "").slice(0, 6);
    const { password, confirmPassword } = formData;

    if (!phonePattern.test(phone)) {
      errors.phone = t("phoneInvalid");
    }

    if (!/^\d{6}$/.test(otp)) {
      errors.otp = t("otpSixDigits");
    }

    if (!password.trim()) {
      errors.password = t("newPasswordRequired");
    } else if (!passwordPattern.test(password)) {
      errors.password =
        t("passwordRules");
    }

    if (!confirmPassword.trim()) {
      errors.confirmPassword = t("confirmPasswordRequired");
    } else if (password !== confirmPassword) {
      errors.confirmPassword = t("passwordsDoNotMatch");
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError("");
    setStatusMessage("");

    try {
      const response = await apiFetch("/auth/password/reset-with-otp", {
        method: "POST",
        body: JSON.stringify({
          phone: formData.phone.replace(/\D/g, "").slice(-10),
          otp: formData.otp.replace(/\D/g, "").slice(0, 6),
          password: formData.password,
        }),
      });

      await readApiJson(response, t("resetPasswordFailure"));
      setStatusMessage(t("resetPasswordSuccess"));
      window.setTimeout(() => router.push(localeHref("/login")), 900);
    } catch (error) {
      setSubmitError(
        getFriendlyErrorMessage(
          error,
          t("resetPasswordFailure")
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    const phone = formData.phone.replace(/\D/g, "").slice(-10);
    if (!phonePattern.test(phone)) {
      setFormErrors({ phone: t("phoneInvalid") });
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");
    setStatusMessage("");

    try {
      const response = await apiFetch("/auth/password/send-reset-otp", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });

      await readApiJson(response, t("resendOtpFailure"));
      setStatusMessage(t("freshOtpSent"));
    } catch (error) {
      setSubmitError(
        getFriendlyErrorMessage(error, t("resendOtpFailure"))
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
      <div className="w-full rounded-[24px] border bg-white/95 p-8 backdrop-blur-xl transition-all duration-500 hover:shadow-[0_30px_80px_rgba(249,115,22,0.18)]">
        <div className="mb-6 flex justify-center">
          <AuthBrandLogo />
        </div>

        <div className="mb-7 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            {t("resetPassword")}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {t("resetPasswordHelp")}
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
              value={formData.phone}
              onChange={handleChange}
              placeholder={t("registeredMobilePlaceholder")}
              className={inputClass}
              inputMode="numeric"
              maxLength={10}
            />
            {formErrors.phone && (
              <p className="mt-1 text-xs text-red-500">{formErrors.phone}</p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="otp" className="text-sm font-medium text-gray-700">
                OTP
              </label>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isSubmitting}
                className="text-xs font-semibold text-[#F97316] hover:underline"
              >
                {t("resendOtp")}
              </button>
            </div>
            <OtpBoxInput
              value={formData.otp}
              onChange={(nextOtp) => {
                setFormData((current) => ({ ...current, otp: nextOtp }));
                setFormErrors((current) => ({ ...current, otp: "" }));
                setSubmitError("");
                setStatusMessage("");
              }}
              ariaLabel={t("passwordResetOtp")}
            />
            {formErrors.otp && (
              <p className="mt-1 text-xs text-red-500">{formErrors.otp}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              {t("newPassword")}
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                id="password"
                value={formData.password}
                onChange={handleChange}
                placeholder={t("enterNewPassword")}
                className={`${inputClass} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#F97316]"
                aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {formErrors.password && (
              <p className="mt-1 text-xs text-red-500">
                {formErrors.password}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              {t("confirmPassword")}
            </label>

            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                id="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder={t("confirmNewPassword")}
                className={`${inputClass} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((value) => !value)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#F97316]"
                aria-label={
                  showConfirmPassword ? t("hidePassword") : t("showPassword")
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>

            {formErrors.confirmPassword && (
              <p className="mt-1 text-xs text-red-500">
                {formErrors.confirmPassword}
              </p>
            )}
          </div>

          {submitError && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-600">
              {submitError}
            </p>
          )}
          {statusMessage && (
            <p className="rounded-xl bg-green-50 px-4 py-3 text-xs font-medium text-green-700">
              {statusMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
          >
            {isSubmitting ? t("resettingPassword") : t("resetPassword")}
          </button>
        </form>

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

export default ResetPasswordForm;
