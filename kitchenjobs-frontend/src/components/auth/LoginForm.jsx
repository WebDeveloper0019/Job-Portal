"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";
import AuthBrandLogo from "@/components/auth/AuthBrandLogo";
import OtpBoxInput from "@/components/auth/OtpBoxInput";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";
import { getPostLoginPath } from "@/lib/authNavigation";
import {
  completeLoginNavigation,
  verifyLoginSession,
} from "@/lib/completeLogin";

const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const LoginForm = ({ callbackUrl = "", intent = "", notice = "" }) => {
  const dispatch = useAppDispatch();
  const [step, setStep] = useState("credentials");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    otp: "",
  });
  const [otpPhone, setOtpPhone] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [loginError, setLoginError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { googleError, isGoogleLoading, startGoogleAuth } = useGoogleAuth({
    role: "candidate",
    redirectTo: callbackUrl || undefined,
    intent,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === "otp" ? value.replace(/\D/g, "").slice(0, 6) : value,
    });
    setFormErrors({ ...formErrors, [name]: "" });
    setLoginError("");
    setOtpMessage("");
  };

  const validateCredentials = () => {
    const errors = {};
    const { email, password } = formData;

    if (!email.trim()) {
      errors.email = "Email is required.";
    } else if (!emailPattern.test(email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password.trim()) {
      errors.password = "Password is required.";
    } else if (password.length < 8 || password.length > 72) {
      errors.password = "Password must be 8 to 72 characters long.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCredentialSubmit = async (e) => {
    e.preventDefault();
    if (!validateCredentials()) return;

    setIsSubmitting(true);
    setLoginError("");
    setOtpMessage("");

    try {
      const response = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          role: "candidate",
        }),
      });

      const payload = await readApiJson(
        response,
        "We could not sign you in. Please try again."
      );

      setOtpPhone(payload.data?.phone || "");
      setMaskedPhone(payload.data?.maskedPhone || "your registered mobile number");
      setStep("otp");
      setOtpMessage("OTP sent successfully.");
    } catch (error) {
      setLoginError(
        getFriendlyErrorMessage(
          error,
          "We could not sign you in. Please try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();

    const otp = formData.otp.replace(/\D/g, "").slice(0, 6);
    if (!/^\d{6}$/.test(otp)) {
      setFormErrors({ otp: "Enter the 6-digit OTP." });
      return;
    }

    setIsSubmitting(true);
    setLoginError("");
    setOtpMessage("");

    try {
      const response = await apiFetch("/auth/login/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          phone: otpPhone,
          otp,
          role: "candidate",
        }),
      });

      await readApiJson(response, "We could not verify OTP. Please try again.");

      const verifiedUser = await verifyLoginSession();
      dispatch(setCredentials({ user: verifiedUser }));
      completeLoginNavigation({
        user: verifiedUser,
        destination: getPostLoginPath({
          callbackUrl,
          intent,
          role: verifiedUser.role || "candidate",
        }),
      });
    } catch (error) {
      setLoginError(
        getFriendlyErrorMessage(error, "We could not verify OTP. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!validateCredentials()) return;

    setIsSubmitting(true);
    setLoginError("");
    setOtpMessage("");

    try {
      const response = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          role: "candidate",
        }),
      });

      const payload = await readApiJson(
        response,
        "We could not resend OTP. Please try again."
      );

      setOtpPhone(payload.data?.phone || otpPhone);
      setMaskedPhone(payload.data?.maskedPhone || maskedPhone);
      setOtpMessage("A fresh OTP has been sent.");
    } catch (error) {
      setLoginError(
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
      <div className="w-full rounded-[24px] border bg-white/95 p-8 backdrop-blur-xl transition-all duration-500">
        {/* <div className="mb-6 flex justify-center">
          <AuthBrandLogo />
        </div> */}

        <div className="mb-7 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            {step === "credentials" ? "Welcome back" : "Verify OTP"}
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            {step === "credentials"
              ? "Enter your email and password to continue."
              : `Enter the OTP sent to ${maskedPhone}.`}
          </p>
        </div>

        {notice && step === "credentials" && (
          <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            {notice}
          </p>
        )}

        {step === "credentials" ? (
          <form onSubmit={handleCredentialSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                type="email"
                name="email"
                id="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                className={inputClass}
              />
              {formErrors.email && (
                <p className="mt-1 text-xs text-red-500">{formErrors.email}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium text-gray-700">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#F97316] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  id="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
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
                <p className="mt-1 text-xs text-red-500">{formErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
            >
              {isSubmitting ? "Sending OTP..." : "Continue"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-5">
            <div className="rounded-2xl border border-orange-100 bg-orange-50/60 px-4 py-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F97316]">
                Secure Login
              </p>
              <p className="mt-1 text-sm font-medium text-gray-700">
                Use the 6-digit OTP sent to your registered mobile.
              </p>
            </div>

            <div>
              <label htmlFor="otp" className="mb-1.5 block text-sm font-medium text-gray-700">
                OTP
              </label>
              <OtpBoxInput
                value={formData.otp}
                onChange={(nextOtp) => {
                  setFormData((current) => ({ ...current, otp: nextOtp }));
                  setFormErrors((current) => ({ ...current, otp: "" }));
                  setLoginError("");
                }}
                autoFocus
                ariaLabel="Login OTP"
              />
              {formErrors.otp && (
                <p className="mt-1 text-xs text-red-500">{formErrors.otp}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
            >
              {isSubmitting ? "Verifying..." : "Verify OTP & Login"}
            </button>

            <div className="flex items-center justify-between text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setStep("credentials");
                  setFormData((current) => ({ ...current, otp: "" }));
                  setLoginError("");
                  setOtpMessage("");
                }}
                className="text-gray-500 hover:text-gray-800"
              >
                Change email/password
              </button>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isSubmitting}
                className="text-[#F97316] hover:underline"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {otpMessage && (
          <p className="mt-3 rounded-xl bg-green-50 px-4 py-3 text-xs font-medium text-green-700">
            {otpMessage}
          </p>
        )}

        {loginError && (
          <p className="mt-3 text-center text-xs font-medium text-red-500">
            {loginError}
          </p>
        )}

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-orange-100" />
          <span className="text-xs font-medium text-gray-400">OR</span>
          <div className="h-px flex-1 bg-orange-100" />
        </div>

        <button
          type="button"
          onClick={startGoogleAuth}
          disabled={isGoogleLoading}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-orange-100 bg-white text-sm font-semibold text-gray-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:bg-[#FFFCFA] hover:shadow-md active:scale-[0.98]"
        >
          <FcGoogle size={22} />
          {isGoogleLoading ? "Connecting..." : "Continue with Google"}
        </button>

        {googleError && (
          <p className="mt-3 text-center text-xs font-medium text-red-500">
            {googleError}
          </p>
        )}

        <p className="mt-6 text-center text-sm text-gray-600">
          New to KitchenJobs?
          <Link
            href="/register"
            className="ml-1 font-semibold text-[#F97316] transition hover:text-orange-600 hover:underline"
          >
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginForm;
