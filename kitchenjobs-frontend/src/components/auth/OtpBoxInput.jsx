"use client";

import { useRef } from "react";

const OTP_LENGTH = 6;

export default function OtpBoxInput({
  value = "",
  onChange,
  disabled = false,
  autoFocus = false,
  ariaLabel = "One time password",
}) {
  const inputsRef = useRef([]);
  const digits = String(value).replace(/\D/g, "").slice(0, OTP_LENGTH).split("");
  const boxes = Array.from({ length: OTP_LENGTH }, (_, index) => digits[index] || "");

  const setOtp = (nextDigits) => {
    onChange?.(nextDigits.join("").replace(/\D/g, "").slice(0, OTP_LENGTH));
  };

  const handleChange = (event, index) => {
    const cleanValue = event.target.value.replace(/\D/g, "");
    if (!cleanValue) {
      const nextDigits = [...boxes];
      nextDigits[index] = "";
      setOtp(nextDigits);
      return;
    }

    const nextDigits = [...boxes];
    cleanValue
      .slice(0, OTP_LENGTH - index)
      .split("")
      .forEach((digit, offset) => {
        nextDigits[index + offset] = digit;
      });

    setOtp(nextDigits);
    const nextIndex = Math.min(index + cleanValue.length, OTP_LENGTH - 1);
    inputsRef.current[nextIndex]?.focus();
  };

  const handleKeyDown = (event, index) => {
    if (event.key === "Backspace" && !boxes[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputsRef.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pastedOtp = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!pastedOtp) return;

    onChange?.(pastedOtp);
    inputsRef.current[Math.min(pastedOtp.length, OTP_LENGTH) - 1]?.focus();
  };

  return (
    <div
      className="flex w-full justify-between gap-2 sm:gap-3"
      role="group"
      aria-label={ariaLabel}
    >
      {boxes.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputsRef.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          onChange={(event) => handleChange(event, index)}
          onKeyDown={(event) => handleKeyDown(event, index)}
          onPaste={handlePaste}
          className="h-12 w-11 rounded-xl border border-orange-100 bg-[#FFFCFA] text-center text-lg font-semibold text-slate-800 shadow-sm outline-none transition-all duration-200 placeholder:text-slate-300 hover:border-orange-200 hover:bg-white focus:border-[#F97316] focus:bg-white focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-50 sm:h-14 sm:w-12"
          aria-label={`OTP digit ${index + 1}`}
        />
      ))}
    </div>
  );
}
