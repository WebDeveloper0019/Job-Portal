"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChefHat } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";

const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const ForgotPasswordForm = () => {
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState("");
  const { googleError, isGoogleLoading, startGoogleAuth } = useGoogleAuth({
    role: "candidate",
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setFormError("Email is required.");
      return;
    }

    if (!emailPattern.test(email.trim())) {
      setFormError("Please enter a valid email address.");
      return;
    }

    setFormError("");
    console.log({ email });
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
            Forgot password?
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Enter your email and we’ll send reset instructions.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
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
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFormError("");
              }}
              placeholder="Enter your registered email"
              className={inputClass}
            />

            {formError && (
              <p className="mt-1 text-xs text-red-500">{formError}</p>
            )}
          </div>

          <button
            type="submit"
            className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
          >
            Send Reset Link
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

export default ForgotPasswordForm;
