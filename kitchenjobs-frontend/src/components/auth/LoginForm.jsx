"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChefHat, Eye, EyeOff } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";
import { getPostLoginPath } from "@/lib/authNavigation";
import {
  completeLoginNavigation,
  verifyLoginSession,
} from "@/lib/completeLogin";

const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const phonePattern = /^[6-9]\d{9}$/;

const LoginForm = ({ callbackUrl = "", intent = "" }) => {
  const dispatch = useAppDispatch();
  const [authMode, setAuthMode] = useState("password");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [otpData, setOtpData] = useState({
    phone: "",
    otp: "",
  });
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");

  const [formErrors, setFormErrors] = useState({});
  const [loginError, setLoginError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { googleError, isGoogleLoading, startGoogleAuth } = useGoogleAuth({
    role: "candidate",
    redirectTo: callbackUrl || undefined,
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFormErrors({ ...formErrors, [e.target.name]: "" });
    setLoginError("");
  };

  const handleOtpChange = (e) => {
    setOtpData({ ...otpData, [e.target.name]: e.target.value });
    setFormErrors({ ...formErrors, [e.target.name]: "" });
    setLoginError("");
    setOtpMessage("");
  };

  const validateForm = () => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setLoginError("");

    try {
      const response = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          role: "candidate",
        }),
      });

      await readApiJson(response, "We could not sign you in. Please try again.");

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
        getFriendlyErrorMessage(
          error,
          "We could not sign you in. Please try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendLoginOtp = async (e) => {
    e.preventDefault();

    const phone = otpData.phone.replace(/\D/g, "").slice(-10);
    if (!phonePattern.test(phone)) {
      setFormErrors({ phone: "Enter a valid 10-digit Indian mobile number." });
      return;
    }

    setIsSubmitting(true);
    setLoginError("");
    setOtpMessage("");

    try {
      const response = await apiFetch("/auth/login/send-otp", {
        method: "POST",
        body: JSON.stringify({
          phone,
          role: "candidate",
        }),
      });

      await readApiJson(response, "We could not send OTP. Please try again.");
      setOtpData((current) => ({ ...current, phone }));
      setIsOtpSent(true);
      setOtpMessage("OTP sent to your registered mobile number.");
    } catch (error) {
      setLoginError(
        getFriendlyErrorMessage(error, "We could not send OTP. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();

    const phone = otpData.phone.replace(/\D/g, "").slice(-10);
    const otp = otpData.otp.replace(/\D/g, "").slice(0, 6);
    const errors = {};

    if (!phonePattern.test(phone)) {
      errors.phone = "Enter a valid 10-digit Indian mobile number.";
    }

    if (!/^\d{6}$/.test(otp)) {
      errors.otp = "Enter the 6-digit OTP.";
    }

    if (Object.keys(errors).length) {
      setFormErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setLoginError("");
    setOtpMessage("");

    try {
      const response = await apiFetch("/auth/login/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          phone,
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
      <div className="w-full rounded-[24px] border  bg-white/95 p-8 backdrop-blur-xl  transition-all duration-500 ">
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
            Welcome back
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Login to continue your hospitality career journey.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-2xl bg-orange-50 p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => {
              setAuthMode("password");
              setLoginError("");
              setOtpMessage("");
              setFormErrors({});
            }}
            className={`h-10 rounded-xl transition ${
              authMode === "password"
                ? "bg-white text-[#F97316] shadow-sm"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("otp");
              setLoginError("");
              setOtpMessage("");
              setFormErrors({});
            }}
            className={`h-10 rounded-xl transition ${
              authMode === "otp"
                ? "bg-white text-[#F97316] shadow-sm"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Mobile OTP
          </button>
        </div>

        {authMode === "password" ? (
          <form onSubmit={handleSubmit} className="space-y-5">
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
              {isSubmitting ? "Logging in..." : "Login"}
            </button>
          </form>
        ) : (
          <form
            onSubmit={isOtpSent ? handleVerifyLoginOtp : handleSendLoginOtp}
            className="space-y-5"
          >
            <div>
              <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-gray-700">
                Mobile Number
              </label>
              <input
                type="tel"
                name="phone"
                id="phone"
                value={otpData.phone}
                onChange={handleOtpChange}
                placeholder="Enter registered mobile number"
                className={inputClass}
                inputMode="numeric"
                maxLength={10}
              />
              {formErrors.phone && (
                <p className="mt-1 text-xs text-red-500">{formErrors.phone}</p>
              )}
            </div>

            {isOtpSent && (
              <div>
                <label htmlFor="otp" className="mb-1.5 block text-sm font-medium text-gray-700">
                  OTP
                </label>
                <input
                  type="text"
                  name="otp"
                  id="otp"
                  value={otpData.otp}
                  onChange={handleOtpChange}
                  placeholder="Enter 6-digit OTP"
                  className={inputClass}
                  inputMode="numeric"
                  maxLength={6}
                />
                {formErrors.otp && (
                  <p className="mt-1 text-xs text-red-500">{formErrors.otp}</p>
                )}
              </div>
            )}

            {otpMessage && (
              <p className="rounded-xl bg-green-50 px-4 py-3 text-xs font-medium text-green-700">
                {otpMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
            >
              {isSubmitting
                ? isOtpSent
                  ? "Verifying..."
                  : "Sending OTP..."
                : isOtpSent
                  ? "Verify OTP & Login"
                  : "Send Login OTP"}
            </button>

            {isOtpSent && (
              <button
                type="button"
                onClick={handleSendLoginOtp}
                disabled={isSubmitting}
                className="w-full text-xs font-semibold text-[#F97316] hover:underline"
              >
                Resend OTP
              </button>
            )}
          </form>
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
