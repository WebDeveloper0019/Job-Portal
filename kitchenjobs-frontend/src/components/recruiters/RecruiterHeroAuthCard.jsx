"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, ChefHat, Mail, UserRound } from "lucide-react";
import { FcGoogle } from "react-icons/fc";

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

export default function RecruiterHeroAuthCard() {
  const [activeTab, setActiveTab] = useState("login");
  const [salesPurpose, setSalesPurpose] = useState("company");

  const handleGoogleLogin = () => {
    window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/api/auth/google`;
  };

  return (
    <div className="w-full max-w-md heading-font">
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
           

            <form className="space-y-5">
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
                    placeholder="Enter work email"
                    className={`${inputClass} pl-11`}
                  />
                </div>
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

                <input
                  type="password"
                  id="recruiter-password"
                  name="password"
                  placeholder="Enter password"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                className="h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
              >
                Login
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-orange-100" />
              <span className="text-xs font-medium text-gray-400">OR</span>
              <div className="h-px flex-1 bg-orange-100" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-orange-100 bg-white text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-orange-200 hover:bg-[#FFFCFA] hover:shadow-md active:scale-[0.98]"
            >
              <FcGoogle size={22} />
              Continue with Google
            </button>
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
