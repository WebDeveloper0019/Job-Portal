"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";

export default function GuestActionAuthPrompt({
  open,
  intent,
  callbackUrl,
  onClose,
}) {
  const { googleError, isGoogleLoading, startGoogleAuth } = useGoogleAuth({
    role: "candidate",
    redirectTo: callbackUrl,
    intent,
  });

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose, open]);

  if (!open) return null;

  const actionLabel = intent === "save" ? "save this opportunity" : "apply";
  const loginQuery = new URLSearchParams({
    callbackUrl,
    intent,
  });

  return (
    <div
      className="fixed inset-0 z-[12000] grid place-items-center bg-[#111827]/55 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-auth-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md rounded-[28px] border border-orange-100 bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-xl bg-gray-50 text-gray-500 hover:bg-orange-50 hover:text-[#F97316]"
          aria-label="Close login prompt"
        >
          <X size={18} />
        </button>

        <div className="pr-10">
          <span className="inline-flex rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#F97316]">
            Candidate account required
          </span>
          <h2
            id="guest-auth-title"
            className="heading-font mt-4 text-2xl font-bold text-[#1F2937]"
          >
            Login to {actionLabel}
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Continue without losing this page. After login, KitchenJobs will
            return here and complete your action.
          </p>
        </div>

        <button
          type="button"
          onClick={startGoogleAuth}
          disabled={isGoogleLoading}
          className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white text-sm font-bold text-gray-700 shadow-sm transition hover:border-orange-200 hover:bg-orange-50 disabled:opacity-60"
        >
          <FcGoogle size={22} />
          {isGoogleLoading ? "Connecting..." : "Continue with Google"}
        </button>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-100" />
          <span className="text-[11px] font-bold uppercase tracking-wide text-gray-400">
            or
          </span>
          <div className="h-px flex-1 bg-gray-100" />
        </div>

        <Link
          href={`/login?${loginQuery.toString()}`}
          className="flex h-12 w-full items-center justify-center rounded-xl bg-[#F97316] text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
        >
          Login with email
        </Link>

        <p className="mt-5 text-center text-sm text-gray-500">
          New to KitchenJobs?{" "}
          <Link href="/register" className="font-bold text-[#F97316] hover:underline">
            Create account
          </Link>
        </p>

        {googleError && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-center text-xs font-semibold text-red-600">
            {googleError}
          </p>
        )}
      </div>
    </div>
  );
}
