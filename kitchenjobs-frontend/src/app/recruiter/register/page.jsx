"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Eye,
  EyeOff,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { apiFetch } from "@/lib/apiClient";
import {
  getFriendlyErrorMessage,
  readApiJson,
} from "@/lib/apiErrors";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";
import OtpBoxInput from "@/components/auth/OtpBoxInput";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";

const inputClass =
  "h-11 w-full rounded-lg border border-orange-100 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-[#F97316] focus:ring-4 focus:ring-orange-100";
const errorInputClass = "border-red-300 focus:border-red-500 focus:ring-red-100";
const namePattern = /^[A-Za-z][A-Za-z\s.'-]{1,79}$/;
const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const phonePattern = /^[6-9]\d{9}$/;
const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,72}$/;
const otpPattern = /^\d{6}$/;

const highlights = [
  {
    icon: BriefcaseBusiness,
    title: "Post hospitality jobs",
    text: "Create chef, kitchen, hotel and restaurant openings in minutes.",
  },
  {
    icon: UsersRound,
    title: "Manage applicants",
    text: "Track received, shortlisted, hired and interview-ready candidates.",
  },
  {
    icon: ShieldCheck,
    title: "Verified hiring tools",
    text: "Build a trusted company profile and keep hiring activity organized.",
  },
];

const initialForm = {
  name: "",
  companyName: "",
  email: "",
  phone: "",
  password: "",
  otp: "",
  termsAccepted: false,
  contactConsent: false,
  jobAlertsNewsletterConsent: false,
};

const persistAuth = ({ user }) => {
  localStorage.setItem("kitchenjobs_user", JSON.stringify(user));
  localStorage.removeItem("kitchenjobs_access_token");
};

export default function RecruiterRegisterPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [formData, setFormData] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const { googleError, isGoogleLoading, startGoogleAuth } = useGoogleAuth({
    role: "recruiter",
    registrationConsents: { termsAccepted: formData.termsAccepted, contactConsent: formData.contactConsent, jobAlertsNewsletterConsent: formData.jobAlertsNewsletterConsent },
  });

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    const nextValue =
      name === "phone"
        ? value.replace(/\D/g, "").slice(0, 10)
        : name === "otp"
        ? value.replace(/\D/g, "").slice(0, 8)
        : type === "checkbox" ? checked : value;

    setFormData((current) => ({
      ...current,
      [name]: nextValue,
    }));
    setFieldErrors((current) => ({
      ...current,
      [name]: "",
    }));
    setError("");
  };

  const getInputClass = (fieldName, extra = "") =>
    `${inputClass} ${fieldErrors[fieldName] ? errorInputClass : ""} ${extra}`;

  const validateRegistrationForm = () => {
    const errors = {};
    const name = formData.name.trim();
    const email = formData.email.trim();

    if (!name) {
      errors.name = "Full name is required.";
    } else if (!namePattern.test(name)) {
      errors.name =
        "Use 2-80 letters only. Spaces, apostrophes, dots and hyphens are allowed.";
    }

    if (!email) {
      errors.email = "Email is required.";
    } else if (!emailPattern.test(email)) {
      errors.email = "Enter a valid email address.";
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

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateOtpForm = () => {
    const errors = {};

    if (!formData.otp) {
      errors.otp = "OTP is required.";
    } else if (!otpPattern.test(formData.otp)) {
      errors.otp = "OTP must be exactly 6 digits.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSendOtp = async (event) => {
    event.preventDefault();
    if (!validateRegistrationForm()) return;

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
          role: "recruiter",
          termsAccepted: formData.termsAccepted,
          contactConsent: formData.contactConsent,
          jobAlertsNewsletterConsent: formData.jobAlertsNewsletterConsent,
        }),
      });

      const result = await readApiJson(
        response,
        "We could not send the verification code. Please try again."
      );

      setOtpSent(true);
      setMessage(
        result.data?.testOtp
          ? `OTP sent. Test OTP: ${result.data.testOtp}`
          : "OTP sent successfully."
      );
    } catch (err) {
      if (Object.keys(err.fieldErrors || {}).length) {
        setFieldErrors((current) => ({ ...current, ...err.fieldErrors }));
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

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    if (!validateOtpForm()) return;

    setIsSubmitting(true);
    setError("");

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
      router.push("/recruiter/dashboard");
    } catch (err) {
      if (Object.keys(err.fieldErrors || {}).length) {
        setFieldErrors((current) => ({ ...current, ...err.fieldErrors }));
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

  return (
    <section className="body-font bg-[#FFFBF7] px-4 py-10 text-[#111827] sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-180px)] max-w-6xl overflow-hidden rounded-[2rem] border  bg-white  lg:grid lg:grid-cols-2">
        <div className="flex w-full flex-col px-5 py-7 sm:px-8 lg:px-10">
          <div className="mb-7">
            <Link
              href="/recruiter"
              className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-[#F97316]"
            >
              <ChevronLeft size={17} />
              Back to hiring page
            </Link>
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-[#F97316]">
              <Sparkles size={14} />
              Employer Registration
            </span>

            <h1 className=" text-3xl font-extrabold tracking-tight text-gray-900">
              Create recruiter account
            </h1>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Start hiring chefs, kitchen staff and hospitality professionals
              with a verified KitchenJobs employer profile.
            </p>

            <button
              type="button"
              onClick={() => {
                if (!formData.termsAccepted) { setFieldErrors((current) => ({ ...current, termsAccepted: "Accept the Terms and Conditions to continue with Google." })); return; }
                startGoogleAuth();
              }}
              disabled={isGoogleLoading}
              className="mt-7 inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-orange-100 bg-[#FFFCFA] text-sm font-semibold text-gray-700 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-white hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
            >
              <FcGoogle size={22} />
              {isGoogleLoading ? "Connecting..." : "Continue with Google"}
            </button>

            {googleError && (
              <p className="mt-3 text-xs font-semibold text-red-500">
                {googleError}
              </p>
            )}

            <div className="relative py-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-orange-100" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-4 font-semibold text-gray-400">
                  Or register with phone OTP
                </span>
              </div>
            </div>

            <form
              onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
              className="space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  className={getInputClass("name")}
                  disabled={otpSent}
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs font-medium text-red-500">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Company Name
                </label>
                <div className="relative">
                  <Building2
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    placeholder="e.g. Urban Dine Group"
                    className={getInputClass("companyName", "pl-11")}
                    disabled={otpSent}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail
                      size={17}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      required
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="work@email.com"
                      className={getInputClass("email", "pl-11")}
                      disabled={otpSent}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs font-medium text-red-500">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Phone <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone
                      size={17}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      required
                      name="phone"
                      inputMode="numeric"
                      maxLength={10}
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="10 digit number"
                      className={getInputClass("phone", "pl-11")}
                      disabled={otpSent}
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs font-medium text-red-500">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    required
                    minLength={8}
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Minimum 8 characters"
                    className={getInputClass("password", "pr-11")}
                    disabled={otpSent}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#F97316]"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs font-medium text-red-500">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {!otpSent ? <div className="space-y-2.5 rounded-xl border border-orange-100 bg-orange-50/30 p-3.5">
                <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-gray-700"><input type="checkbox" name="termsAccepted" checked={formData.termsAccepted} onChange={handleChange} className="mt-1 h-4 w-4 accent-orange-500" /><span>I accept the <Link href="/terms-conditions" target="_blank" className="font-bold text-orange-600 hover:underline">Terms &amp; Conditions</Link> and <Link href="/privacy-policy" target="_blank" className="font-bold text-orange-600 hover:underline">Privacy Policy</Link>. <span className="font-bold text-red-500">*</span></span></label>
                {fieldErrors.termsAccepted ? <p className="text-xs font-medium text-red-500">{fieldErrors.termsAccepted}</p> : null}
                <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-gray-700"><input type="checkbox" name="contactConsent" checked={formData.contactConsent} onChange={handleChange} className="mt-1 h-4 w-4 accent-orange-500" /><span>I allow KitchenJobs to use my phone number and email address to contact me.</span></label>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-gray-700"><input type="checkbox" name="jobAlertsNewsletterConsent" checked={formData.jobAlertsNewsletterConsent} onChange={handleChange} className="mt-1 h-4 w-4 accent-orange-500" /><span>Send me updates and newsletters by email.</span></label>
              </div> : null}

              {otpSent && (
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    OTP <span className="text-red-500">*</span>
                  </label>
                  <OtpBoxInput
                    value={formData.otp}
                    onChange={(nextOtp) => {
                      setFormData((current) => ({ ...current, otp: nextOtp }));
                      setFieldErrors((current) => ({ ...current, otp: "" }));
                      setError("");
                    }}
                    ariaLabel="Recruiter registration OTP"
                  />
                  {fieldErrors.otp && (
                    <p className="mt-1 text-xs font-medium text-red-500">
                      {fieldErrors.otp}
                    </p>
                  )}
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
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] text-sm font-bold text-white shadow-[0_18px_45px_rgba(249,115,22,0.25)] transition hover:-translate-y-0.5 hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting
                  ? "Please wait..."
                  : otpSent
                  ? "Verify and Create Account"
                  : "Send OTP"}
                <ArrowRight size={17} />
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-gray-600">
              Already have an account?{" "}
              <Link
                href="/recruiter"
                className="font-bold text-[#F97316] hover:underline"
              >
                Login
              </Link>
            </p>
          </div>
        </div>

        <aside className="relative hidden overflow-hidden bg-[#FFF7ED] p-8 lg:flex lg:flex-col lg:justify-between">
          <div
            className="absolute inset-0 bg-[url('/images/why-kitchenjobs.webp')] bg-cover bg-center"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-br from-white/95 via-[#FFF7ED]/86 to-orange-200/72"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-bold text-[#F97316] shadow-sm backdrop-blur">
              <CheckCircle2 size={14} />
              KitchenJobs for Employers
            </span>

            <h2 className=" mt-6 max-w-md text-4xl font-extrabold leading-tight text-gray-950">
              Hire trusted hospitality talent faster.
            </h2>

            <p className="mt-4 max-w-md text-sm leading-7 text-gray-700">
              A cleaner employer workspace for job posts, applications,
              shortlisting and verification. Built for restaurants, hotels,
              bakeries and cloud kitchens.
            </p>
          </div>

          <div className="relative z-10 mt-10 space-y-4">
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-white/70 bg-white/82 p-5 shadow-[0_12px_40px_rgba(249,115,22,0.1)] backdrop-blur-md"
                >
                  <div className="flex gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                      <Icon size={20} />
                    </div>

                    <div>
                      <h3 className=" font-bold text-gray-900">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-gray-600">
                        {item.text}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
