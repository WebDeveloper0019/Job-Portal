"use client";

import React, { useState } from "react";
import Link from "next/link";
import AuthBrandLogo from "@/components/auth/AuthBrandLogo";
import OtpBoxInput from "@/components/auth/OtpBoxInput";

const VerifyEmailForm = () => {
  const [otp, setOtp] = useState("");
  const [formError, setFormError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      setFormError("Please enter a valid 6-digit OTP.");
      return;
    }

    console.log({ otp });
  };

  const handleResendOtp = () => {
    console.log("Resend OTP");
  };

  return (
    <div className="w-full max-w-md heading-font">
      <div className="w-full rounded-[24px] border  bg-white/95 p-8 backdrop-blur-xl  transition-all duration-500 hover:shadow-[0_30px_80px_rgba(249,115,22,0.18)]">
        <div className="mb-6 flex justify-center">
          <AuthBrandLogo />
        </div>

        <div className="mb-7 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            Verify OTP
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Enter the 6-digit OTP sent to you.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-3 block text-center text-sm font-medium text-gray-700">
              Verification Code
            </label>

            <OtpBoxInput
              value={otp}
              onChange={(nextOtp) => {
                setOtp(nextOtp);
                setFormError("");
              }}
              autoFocus
              ariaLabel="Verification OTP"
            />

            {formError && (
              <p className="mt-3 text-center text-xs text-red-500">
                {formError}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]"
          >
            Verify Account
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          Didn’t receive the code?
          <button
            type="button"
            onClick={handleResendOtp}
            className="ml-1 font-semibold text-[#F97316] transition hover:text-orange-600 hover:underline"
          >
            Resend OTP
          </button>
        </p>

        <p className="mt-5 text-center text-sm text-gray-600">
          Already verified?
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

export default VerifyEmailForm;
