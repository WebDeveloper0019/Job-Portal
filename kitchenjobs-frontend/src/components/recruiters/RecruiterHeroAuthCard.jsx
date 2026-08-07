"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, ChefHat, Eye, EyeOff, Mail, UserRound } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { useAppDispatch } from "@/redux/hooks";
import { setCredentials } from "@/redux/slices/authSlice";
import {
  completeLoginNavigation,
  verifyLoginSession,
} from "@/lib/completeLogin";
import { getRoleHomePath } from "@/lib/authNavigation";

const tabs = [
  { id: "login", label: "Login" },
  { id: "sales", label: "Talk Sales" },
];

const salesPurposes = [
  { id: "company", label: "Company" },
  { id: "consultancy", label: "Consultancy" },
];

const inputClass =
  "h-12 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 text-sm text-gray-800 shadow-sm outline-none transition-all placeholder:text-gray-400 hover:border-orange-200 hover:bg-white focus:border-[#F97316] focus:bg-white focus:ring-8 focus:ring-orange-50";
const errorInputClass = "border-red-300 focus:border-red-500 focus:ring-red-100";
const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export default function RecruiterHeroAuthCard() {
  const dispatch = useAppDispatch();
  const [activeTab, setActiveTab] = useState("login");
  const [salesPurpose, setSalesPurpose] = useState("company");
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });
  const [loginErrors, setLoginErrors] = useState({});
  const [loginError, setLoginError] = useState("");
  const [isLoginSubmitting, setIsLoginSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { googleError, isGoogleLoading, startGoogleAuth } = useGoogleAuth({
    role: "recruiter",
  });

  const handleLoginChange = (event) => {
    const { name, value } = event.target;
    setLoginForm((current) => ({
      ...current,
      [name]: value,
    }));
    setLoginErrors((current) => ({
      ...current,
      [name]: "",
    }));
    setLoginError("");
  };

  const getLoginInputClass = (fieldName, extra = "") =>
    `${inputClass} ${loginErrors[fieldName] ? errorInputClass : ""} ${extra}`;

  const validateLoginForm = () => {
    const errors = {};
    const email = loginForm.email.trim();

    if (!email) {
      errors.email = "Email is required.";
    } else if (!emailPattern.test(email)) {
      errors.email = "Enter a valid email address.";
    }

    if (!loginForm.password) {
      errors.password = "Password is required.";
    } else if (loginForm.password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    } else if (loginForm.password.length > 72) {
      errors.password = "Password cannot exceed 72 characters.";
    }

    setLoginErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    if (!validateLoginForm()) return;

    setIsLoginSubmitting(true);
    setLoginError("");

    try {
      const response = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: loginForm.email.trim().toLowerCase(),
          password: loginForm.password,
          role: "recruiter",
        }),
      });

      await readApiJson(response, "We could not sign you in. Please try again.");

      const verifiedUser = await verifyLoginSession();
      dispatch(setCredentials({ user: verifiedUser }));
      completeLoginNavigation({
        user: verifiedUser,
        destination: getRoleHomePath(verifiedUser),
      });
    } catch (error) {
      setLoginError(
        getFriendlyErrorMessage(
          error,
          "We could not sign you in. Please try again."
        )
      );
    } finally {
      setIsLoginSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="rounded-[24px] border  bg-white/95 p-6  backdrop-blur-xl sm:p-8">
        <div className="mb-6 flex justify-center">
         
        </div>

        <div className="mb-7 grid grid-cols-2 rounded-2xl bg-orange-50 p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-11 rounded-xl text-sm font-bold transition-all ${
                activeTab === tab.id
                  ? "bg-white text-[#F97316] shadow-sm"
                  : "text-gray-500 hover:text-[#F97316]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "login" ? (
          <div>
           

            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="recruiter-email"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="email"
                    id="recruiter-email"
                    name="email"
                    value={loginForm.email}
                    onChange={handleLoginChange}
                    placeholder="Enter work email"
                    className={getLoginInputClass("email", "pl-11")}
                  />
                </div>
                {loginErrors.email && (
                  <p className="mt-1 text-xs font-medium text-red-500">
                    {loginErrors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="recruiter-password"
                    className="text-sm font-medium text-gray-700"
                  >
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
                    id="recruiter-password"
                    name="password"
                    value={loginForm.password}
                    onChange={handleLoginChange}
                    placeholder="Enter password"
                    className={getLoginInputClass("password", "pr-12")}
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
                {loginErrors.password && (
                  <p className="mt-1 text-xs font-medium text-red-500">
                    {loginErrors.password}
                  </p>
                )}
              </div>

              {loginError && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoginSubmitting}
                className="h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
              >
                {isLoginSubmitting ? "Please wait..." : "Login"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-orange-100" />
              <span className="text-xs font-medium text-gray-400">OR</span>
              <div className="h-px flex-1 bg-orange-100" />
            </div>

            <button
              type="button"
              onClick={startGoogleAuth}
              disabled={isGoogleLoading}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-orange-100 bg-white text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-orange-200 hover:bg-[#FFFCFA] hover:shadow-md active:scale-[0.98]"
            >
              <FcGoogle size={22} />
              {isGoogleLoading ? "Connecting..." : "Continue with Google"}
            </button>

            {googleError && (
              <p className="mt-3 text-center text-xs font-medium text-red-500">
                {googleError}
              </p>
            )}

            <p className="mt-5 text-center text-sm text-gray-600">
              New to KitchenJobs hiring?{" "}
              <Link
                href="/recruiter/register"
                className="font-bold text-[#F97316] hover:underline"
              >
                Create recruiter account
              </Link>
            </p>
          </div>
        ) : (
          <div>
          

            <form className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-medium text-gray-700">
                  Purpose
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {salesPurposes.map((purpose) => (
                    <label
                      key={purpose.id}
                      className={`flex h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 text-sm font-bold transition-all ${
                        salesPurpose === purpose.id
                          ? "border-[#F97316] bg-orange-50 text-[#F97316]"
                          : "border-orange-100 bg-[#FFFCFA] text-gray-600 hover:border-orange-200 hover:text-[#F97316]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="purpose"
                        value={purpose.id}
                        checked={salesPurpose === purpose.id}
                        onChange={() => setSalesPurpose(purpose.id)}
                        className="h-4 w-4 accent-[#F97316]"
                      />
                      {purpose.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="relative">
                <UserRound
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  name="name"
                  placeholder="Your name"
                  className={`${inputClass} pl-11`}
                />
              </div>

              <div className="relative">
                <Building2
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  name="company"
                  placeholder="Company name"
                  className={`${inputClass} pl-11`}
                />
              </div>

              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  className={`${inputClass} pl-11`}
                />
              </div>

              <textarea
                name="message"
                rows={3}
                placeholder="What roles are you hiring for?"
                className="w-full resize-none rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm text-gray-800 shadow-sm outline-none transition-all placeholder:text-gray-400 hover:border-orange-200 hover:bg-white focus:border-[#F97316] focus:bg-white focus:ring-8 focus:ring-orange-50"
              />

              <button
                type="submit"
                className="h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
              >
                Request Callback
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
