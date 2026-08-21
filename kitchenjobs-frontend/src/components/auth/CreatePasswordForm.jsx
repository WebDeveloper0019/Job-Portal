"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import AuthBrandLogo from "@/components/auth/AuthBrandLogo";

const strongPassword = /^(?=.{8,72}$)(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

export default function CreatePasswordForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    temporaryPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!strongPassword.test(form.newPassword)) {
      setError("Use 8–72 characters with uppercase, lowercase, a number and a special character.");
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await apiFetch("/auth/password/replace-temporary", {
        method: "POST",
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          temporaryPassword: form.temporaryPassword,
          newPassword: form.newPassword,
        }),
      });
      await readApiJson(response, "We could not create your password. Please try again.");
      router.replace("/login?passwordCreated=1");
    } catch (requestError) {
      setError(
        getFriendlyErrorMessage(
          requestError,
          "The temporary password is invalid or has expired. Use mobile OTP to reset your password."
        )
      );
      setSubmitting(false);
    }
  };

  const inputClass = "mt-2 h-12 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 text-sm text-gray-800 outline-none transition hover:border-orange-200 focus:border-[#F97316] focus:bg-white focus:ring-4 focus:ring-orange-50";

  return (
    <div className="w-full max-w-md heading-font">
      <div className="rounded-[24px] border border-orange-100 bg-white/95 p-8 shadow-[0_24px_70px_rgba(249,115,22,0.14)]">
        <div className="mb-6 flex justify-center"><AuthBrandLogo /></div>
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-[#1F2937] sm:text-3xl">Create your password</h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Enter the temporary password from your Google registration email, then choose your private password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-gray-700">
            Google account email
            <input
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              className={inputClass}
              placeholder="Enter your registered email"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Temporary password
            <input
              type={showPasswords ? "text" : "password"}
              autoComplete="one-time-code"
              required
              maxLength={72}
              value={form.temporaryPassword}
              onChange={(event) => updateField("temporaryPassword", event.target.value)}
              className={inputClass}
              placeholder="Paste the password from your email"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            New password
            <input
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={form.newPassword}
              onChange={(event) => updateField("newPassword", event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Confirm new password
            <input
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={form.confirmPassword}
              onChange={(event) => updateField("confirmPassword", event.target.value)}
              className={inputClass}
            />
          </label>

          <button
            type="button"
            onClick={() => setShowPasswords((value) => !value)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600"
          >
            {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
            {showPasswords ? "Hide passwords" : "Show passwords"}
          </button>

          <p className="text-xs leading-5 text-gray-500">
            Use 8–72 characters with uppercase, lowercase, a number and a special character.
          </p>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 size={17} className="animate-spin" />}
            {submitting ? "Creating password..." : "Create password"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          Temporary password expired?{" "}
          <Link href="/forgot-password" className="font-semibold text-[#F97316] hover:underline">
            Reset with mobile OTP
          </Link>
        </p>
      </div>
    </div>
  );
}
