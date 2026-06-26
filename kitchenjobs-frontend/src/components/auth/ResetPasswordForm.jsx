"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChefHat, Eye, EyeOff } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";

const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,72}$/;
const phonePattern = /^[6-9]\d{9}$/;

const ResetPasswordForm = () => {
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
      errors.phone = "Enter a valid 10-digit Indian mobile number.";
    }

    if (!/^\d{6}$/.test(otp)) {
      errors.otp = "Enter the 6-digit OTP.";
    }

    if (!password.trim()) {
      errors.password = "New password is required.";
    } else if (!passwordPattern.test(password)) {
      errors.password =
        "Use 8-72 chars with uppercase, lowercase, number and special character.";
    }

    if (!confirmPassword.trim()) {
      errors.confirmPassword = "Confirm password is required.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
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

      await readApiJson(response, "We could not reset your password. Please try again.");
      setStatusMessage("Password reset successfully. Redirecting to login...");
      window.setTimeout(() => router.push("/login"), 900);
    } catch (error) {
      setSubmitError(
        getFriendlyErrorMessage(
          error,
          "We could not reset your password. Please try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    const phone = formData.phone.replace(/\D/g, "").slice(-10);
    if (!phonePattern.test(phone)) {
      setFormErrors({ phone: "Enter a valid 10-digit Indian mobile number." });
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

      await readApiJson(response, "We could not resend OTP. Please try again.");
      setStatusMessage("A fresh reset OTP has been sent.");
    } catch (error) {
      setSubmitError(
        getFriendlyErrorMessage(error, "We could not resend OTP. Please try again.")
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
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-lg shadow-orange-200 transition-all duration-300 group-hover:scale-105 group-hover:shadow-xl group-hover:shadow-orange-300">
              <ChefHat size={24} strokeWidth={2.2} />
            </div>

            <div className="leading-tight">
              <h1 className="text-xl font-bold tracking-tight text-[#1F2937]">
                KitchenJobs<span className="text-[#F97316]">.in</span>
              </h1>
              <p className="text-xs font-medium text-gray-500">
                Hospitality Careers
              </p>
            </div>
          </Link>
        </div>

        <div className="mb-7 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            Reset password
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Enter the OTP sent to your phone and create a new password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="phone"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Mobile Number
            </label>
            <input
              type="tel"
              name="phone"
              id="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter registered mobile number"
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
                Resend OTP
              </button>
            </div>
            <input
              type="text"
              name="otp"
              id="otp"
              value={formData.otp}
              onChange={handleChange}
              placeholder="Enter 6-digit OTP"
              className={inputClass}
              inputMode="numeric"
              maxLength={6}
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
              New Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                id="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter new password"
                className={`${inputClass} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#F97316]"
                aria-label={showPassword ? "Hide password" : "Show password"}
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
              Confirm Password
            </label>

            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                id="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm new password"
                className={`${inputClass} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((value) => !value)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#F97316]"
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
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
            {isSubmitting ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Remember your password?
          <Link
            href="/login"
            className="ml-1 font-semibold text-[#F97316] transition hover:text-orange-600 hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPasswordForm;
