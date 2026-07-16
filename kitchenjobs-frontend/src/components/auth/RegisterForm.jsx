"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";
import AuthBrandLogo from "@/components/auth/AuthBrandLogo";
import OtpBoxInput from "@/components/auth/OtpBoxInput";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";

const namePattern = /^[A-Za-z][A-Za-z\s.'-]{1,79}$/;
const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const phonePattern = /^[6-9]\d{9}$/;
const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,72}$/;
const otpPattern = /^\d{6}$/;

const persistAuth = ({ user }) => {
  localStorage.setItem("kitchenjobs_user", JSON.stringify(user));
  localStorage.removeItem("kitchenjobs_access_token");
};

const RegisterForm = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState("details");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    otp: "",
    termsAccepted: false,
    contactConsent: false,
    jobAlertsNewsletterConsent: false,
  });

  const [formErrors, setFormErrors] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { googleError, isGoogleLoading, startGoogleAuth } = useGoogleAuth({
    role: "candidate",
    registrationConsents: {
      termsAccepted: formData.termsAccepted,
      contactConsent: formData.contactConsent,
      jobAlertsNewsletterConsent: formData.jobAlertsNewsletterConsent,
    },
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue =
      name === "phone"
        ? value.replace(/\D/g, "").slice(0, 10)
        : name === "otp"
          ? value.replace(/\D/g, "").slice(0, 6)
          : type === "checkbox" ? checked : value;

    setFormData({ ...formData, [name]: nextValue });
    setFormErrors({ ...formErrors, [name]: "" });
    setError("");
    setMessage("");
  };

  const validateDetails = () => {
    const errors = {};
    const name = formData.name.trim();
    const email = formData.email.trim();

    if (!name) {
      errors.name = "Name is required.";
    } else if (!namePattern.test(name)) {
      errors.name =
        "Use 2-80 letters only. Spaces, apostrophes, dots and hyphens are allowed.";
    }

    if (!email) {
      errors.email = "Email is required.";
    } else if (!emailPattern.test(email)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!formData.phone) {
      errors.phone = "Phone number is required.";
    } else if (!phonePattern.test(formData.phone)) {
      errors.phone = "Enter a valid Indian mobile number starting with 6-9.";
    }

    if (!formData.password) {
      errors.password = "Password is required.";
    } else if (!passwordPattern.test(formData.password)) {
      errors.password =
        "Use 8-72 chars with uppercase, lowercase, number and special character.";
    }

    if (!formData.termsAccepted) errors.termsAccepted = "Accept the Terms and Conditions to continue.";

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateOtp = () => {
    const errors = {};

    if (!formData.otp) {
      errors.otp = "OTP is required.";
    } else if (!otpPattern.test(formData.otp)) {
      errors.otp = "OTP must be exactly 6 digits.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!validateDetails()) return;

    setIsSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch("/auth/register/send-otp", {
        method: "POST",
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone,
          password: formData.password,
          role: "candidate",
          termsAccepted: formData.termsAccepted,
          contactConsent: formData.contactConsent,
          jobAlertsNewsletterConsent: formData.jobAlertsNewsletterConsent,
        }),
      });

      const result = await readApiJson(
        response,
        "We could not send the verification code. Please try again."
      );

      setStep("otp");
      setMessage(
        result.data?.testOtp
          ? `OTP sent. Test OTP: ${result.data.testOtp}`
          : "OTP sent successfully."
      );
    } catch (err) {
      if (Object.keys(err.fieldErrors || {}).length) {
        setFormErrors((current) => ({ ...current, ...err.fieldErrors }));
      }
      setError(
        getFriendlyErrorMessage(
          err,
          "We could not send the verification code. Please try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!validateOtp()) return;

    setIsSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch("/auth/register/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          phone: formData.phone,
          otp: formData.otp,
        }),
      });

      const result = await readApiJson(
        response,
        "We could not verify that code. Please try again."
      );

      dispatch(setCredentials(result.data));
      persistAuth(result.data);
      router.push("/candidate/dashboard");
    } catch (err) {
      if (Object.keys(err.fieldErrors || {}).length) {
        setFormErrors((current) => ({ ...current, ...err.fieldErrors }));
      }
      setError(
        getFriendlyErrorMessage(
          err,
          "We could not verify that code. Please try again."
        )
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
        {/* <div className="mb-6 flex justify-center">
          <AuthBrandLogo />
        </div> */}

        <div className="mb-7 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            {step === "details" ? "Create your account" : "Verify OTP"}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {step === "details"
              ? "Add your details to create a candidate account."
              : `Enter the OTP sent to ******${formData.phone.slice(-4)}.`}
          </p>
        </div>

        {step === "details" ? (
          <form onSubmit={handleSendOtp} className="space-y-5">
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Name
              </label>

              <input
                type="text"
                name="name"
                id="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your name"
                className={inputClass}
              />

              {formErrors.name && (
                <p className="mt-1 text-xs text-red-500">{formErrors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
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
              <label
                htmlFor="phone"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Phone Number
              </label>

              <input
                type="tel"
                name="phone"
                id="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter 10-digit mobile number"
                className={inputClass}
                inputMode="numeric"
                maxLength={10}
              />

              {formErrors.phone && (
                <p className="mt-1 text-xs text-red-500">{formErrors.phone}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  id="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create password"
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

            <div className="space-y-2.5 rounded-xl border border-orange-100 bg-orange-50/30 p-3.5">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-gray-700">
                <input type="checkbox" name="termsAccepted" checked={formData.termsAccepted} onChange={handleChange} className="mt-1 h-4 w-4 rounded border-gray-300 accent-orange-500" />
                <span>I accept the <Link href="/terms-conditions" target="_blank" className="font-bold text-orange-600 hover:underline">Terms &amp; Conditions</Link> and <Link href="/privacy-policy" target="_blank" className="font-bold text-orange-600 hover:underline">Privacy Policy</Link>. <span className="font-bold text-red-500">*</span></span>
              </label>
              {formErrors.termsAccepted ? <p className="text-xs font-medium text-red-500">{formErrors.termsAccepted}</p> : null}
              <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-gray-700">
                <input type="checkbox" name="contactConsent" checked={formData.contactConsent} onChange={handleChange} className="mt-1 h-4 w-4 rounded border-gray-300 accent-orange-500" />
                <span>I allow KitchenJobs to use my phone number and email address to contact me.</span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-gray-700">
                <input type="checkbox" name="jobAlertsNewsletterConsent" checked={formData.jobAlertsNewsletterConsent} onChange={handleChange} className="mt-1 h-4 w-4 rounded border-gray-300 accent-orange-500" />
                <span>Send me job alerts and newsletters by email.</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? "Sending OTP..." : "Create Account"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div className="rounded-2xl border border-orange-100 bg-orange-50/60 px-4 py-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F97316]">
                SMS Verification
              </p>
              <p className="mt-1 text-sm font-medium text-gray-700">
                We sent a 6-digit OTP to your mobile number.
              </p>
            </div>

            <div>
              <label
                htmlFor="otp"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                OTP
              </label>

              <OtpBoxInput
                value={formData.otp}
                onChange={(nextOtp) => {
                  setFormData((current) => ({ ...current, otp: nextOtp }));
                  setFormErrors((current) => ({ ...current, otp: "" }));
                  setError("");
                }}
                autoFocus
                ariaLabel="Registration OTP"
              />

              {formErrors.otp && (
                <p className="mt-1 text-xs text-red-500">{formErrors.otp}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? "Verifying..." : "Verify OTP & Go to Dashboard"}
            </button>

            <div className="flex items-center justify-between text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setStep("details");
                  setFormData((current) => ({ ...current, otp: "" }));
                  setError("");
                  setMessage("");
                }}
                className="text-gray-500 hover:text-gray-800"
              >
                Edit details
              </button>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={isSubmitting}
                className="text-[#F97316] hover:underline disabled:opacity-60"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {message && (
          <p className="mt-3 rounded-xl bg-green-50 px-4 py-3 text-xs font-medium text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-3 text-center text-xs font-medium text-red-500">
            {error}
          </p>
        )}

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-orange-100" />
          <span className="text-xs font-medium text-gray-400">OR</span>
          <div className="h-px flex-1 bg-orange-100" />
        </div>

        <button
          type="button"
          onClick={() => {
            if (!formData.termsAccepted) {
              setFormErrors((current) => ({ ...current, termsAccepted: "Accept the Terms and Conditions to continue with Google." }));
              return;
            }
            startGoogleAuth();
          }}
          disabled={isGoogleLoading}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-orange-100 bg-white text-sm font-semibold text-gray-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:bg-[#FFFCFA] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
        >
          <FcGoogle size={22} />
          {isGoogleLoading ? "Connecting..." : "Continue with Google"}
        </button>

        {googleError && (
          <p className="mt-3 text-center text-xs font-medium text-red-500">
            {googleError}
          </p>
        )}

        <p className="mt-4 text-center text-xs text-gray-500">Consent choices are saved with your account and can be changed later in Candidate Settings.</p>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?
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

export default RegisterForm;
