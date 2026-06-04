"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ChefHat } from "lucide-react";

const VerifyEmailForm = () => {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [formError, setFormError] = useState("");
  const inputsRef = useRef([]);

  const handleChange = (value, index) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setFormError("");

    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleBackspace = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const finalOtp = otp.join("");

    if (finalOtp.length !== 6) {
      setFormError("Please enter the 6-digit OTP.");
      return;
    }

    console.log({ otp: finalOtp });
  };

  const handleResendOtp = () => {
    console.log("Resend OTP");
  };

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
            Verify your email
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Enter the 6-digit OTP sent to your email address.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-3 block text-center text-sm font-medium text-gray-700">
              Verification Code
            </label>

            <div className="flex justify-center gap-2 sm:gap-3">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputsRef.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(e.target.value, index)}
                  onKeyDown={(e) => handleBackspace(e, index)}
                  className="
                    h-12
                    w-12
                    rounded-xl
                    border
                    border-orange-100
                    bg-[#FFFCFA]
                    text-center
                    text-lg
                    font-semibold
                    text-gray-800
                    shadow-sm
                    outline-none
                    transition-all
                    duration-300
                    ease-in-out
                    hover:border-orange-200
                    hover:bg-white
                    focus:border-[#F97316]
                    focus:bg-white
                    focus:ring-8
                    focus:ring-orange-50
                  "
                />
              ))}
            </div>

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