"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";

const phonePattern = /^[6-9]\d{9}$/;

export default function AdminForgotPasswordPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const sanitizedPhone = phone.replace(/\D/g, "").slice(-10);

    if (!phonePattern.test(sanitizedPhone)) {
      setError("Enter a valid 10-digit admin mobile number.");
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch("/admin-auth/password/send-reset-otp", {
        method: "POST",
        body: JSON.stringify({ phone: sanitizedPhone }),
      });
      await readApiJson(response, "Unable to send admin reset OTP.");
      setMessage("Reset OTP sent. Opening admin reset page...");
      window.setTimeout(() => {
        router.push(`/kj-ops-access/reset-password?phone=${encodeURIComponent(sanitizedPhone)}`);
      }, 500);
    } catch (requestError) {
      setError(getFriendlyErrorMessage(requestError, "Unable to send admin reset OTP."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fff7f0] px-4 py-8 text-slate-950 sm:px-6 lg:px-8">
      <div className="absolute -left-24 top-[-120px] h-80 w-80 rounded-full bg-orange-300/30 blur-3xl" />
      <div className="absolute -right-28 bottom-[-160px] h-96 w-96 rounded-full bg-slate-900/10 blur-3xl" />
      <div className="relative mx-auto flex min-h-[calc(100vh-64px)] max-w-lg items-center justify-center">
        <section className="w-full rounded-[32px] border border-orange-100 bg-white p-6 shadow-[0_30px_90px_rgba(15,23,42,0.14)] sm:p-8">
          <div className="mb-7 flex justify-center">
            <Image
              src="/images/logo/kitchenjobs.svg"
              alt="KitchenJobs"
              width={150}
              height={54}
              className="h-auto max-w-[150px]"
              priority
            />
          </div>

          <div className="mb-8 text-center">
            <div className="mx-auto inline-grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-orange-600">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-3xl font-black tracking-tight">
              Admin password setup
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Enter your registered admin mobile number. This reset flow is only for KitchenJobs admins.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-800">
                Admin mobile number
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
                  setError("");
                  setMessage("");
                }}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                placeholder="Enter admin mobile number"
                inputMode="numeric"
                maxLength={10}
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-200 disabled:translate-y-0 disabled:opacity-70"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Sending..." : "Send admin reset OTP"}
              {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
            </button>
          </form>

          {message ? (
            <p className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
              {message}
            </p>
          ) : null}
          {error ? (
            <p className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
              {error}
            </p>
          ) : null}

          <p className="mt-6 text-center text-sm text-slate-500">
            Remember password?
            <Link href="/kj-ops-access" className="ml-1 font-black text-orange-600 hover:underline">
              Back to admin login
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
