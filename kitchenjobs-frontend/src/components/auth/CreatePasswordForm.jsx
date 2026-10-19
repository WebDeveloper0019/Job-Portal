"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import AuthBrandLogo from "@/components/auth/AuthBrandLogo";
import { useLanguage } from "@/i18n/useLanguage";
import { focusFirstInvalidField } from "@/lib/formValidation";

const strongPassword = /^(?=.{8,72}$)(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

export default function CreatePasswordForm() {
  const t = useTranslations("ui");
  const { localeHref } = useLanguage();
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    temporaryPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = {};
    if (!form.email.trim()) validationErrors.email = "Enter your registered email address.";
    if (!form.temporaryPassword) validationErrors.temporaryPassword = "Enter the temporary password you received.";
    if (!strongPassword.test(form.newPassword)) validationErrors.newPassword = t("passwordRules");
    if (!form.confirmPassword) validationErrors.confirmPassword = "Confirm your new password.";
    else if (form.newPassword !== form.confirmPassword) validationErrors.confirmPassword = t("passwordsDoNotMatch");
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      focusFirstInvalidField(formRef.current);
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
      await readApiJson(response, t("createPasswordFailure"));
      router.replace("/login?passwordCreated=1");
    } catch (requestError) {
      const serverFieldErrors = requestError.fieldErrors || {};
      setFieldErrors(serverFieldErrors);
      setError(
        getFriendlyErrorMessage(
          requestError,
          t("temporaryPasswordInvalid")
        )
      );
      if (Object.keys(serverFieldErrors).length) focusFirstInvalidField(formRef.current);
      setSubmitting(false);
    }
  };

  const inputClass = "mt-2 h-12 w-full rounded-xl border border-orange-100 bg-[#FFFCFA] px-4 text-sm text-gray-800 outline-none transition hover:border-orange-200 focus:border-[#F97316] focus:bg-white focus:ring-4 focus:ring-orange-50";

  return (
    <div className="w-full max-w-md heading-font">
      <div className="rounded-[24px] border border-orange-100 bg-white/95 p-8 shadow-[0_24px_70px_rgba(249,115,22,0.14)]">
        <div className="mb-6 flex justify-center"><AuthBrandLogo /></div>
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-[#1F2937] sm:text-3xl">{t("createYourPassword")}</h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            {t("temporaryPasswordHelp")}
          </p>
        </div>

        <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
          <label data-validation-field data-validation-error={fieldErrors.email ? "true" : undefined} className="block text-sm font-medium text-gray-700">
            {t("googleAccountEmail")}
            <input
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              className={`${inputClass} ${fieldErrors.email ? "border-red-400 bg-red-50/40" : ""}`}
              placeholder={t("registeredEmailPlaceholder")}
            />
            {fieldErrors.email ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.email}</span> : null}
          </label>
          <label data-validation-field data-validation-error={fieldErrors.temporaryPassword ? "true" : undefined} className="block text-sm font-medium text-gray-700">
            {t("temporaryPassword")}
            <input
              type={showPasswords ? "text" : "password"}
              autoComplete="one-time-code"
              required
              maxLength={72}
              value={form.temporaryPassword}
              onChange={(event) => updateField("temporaryPassword", event.target.value)}
              aria-invalid={Boolean(fieldErrors.temporaryPassword)}
              className={`${inputClass} ${fieldErrors.temporaryPassword ? "border-red-400 bg-red-50/40" : ""}`}
              placeholder={t("temporaryPasswordPlaceholder")}
            />
            {fieldErrors.temporaryPassword ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.temporaryPassword}</span> : null}
          </label>
          <label data-validation-field data-validation-error={fieldErrors.newPassword ? "true" : undefined} className="block text-sm font-medium text-gray-700">
            {t("newPassword")}
            <input
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={form.newPassword}
              onChange={(event) => updateField("newPassword", event.target.value)}
              aria-invalid={Boolean(fieldErrors.newPassword)}
              className={`${inputClass} ${fieldErrors.newPassword ? "border-red-400 bg-red-50/40" : ""}`}
            />
            {fieldErrors.newPassword ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.newPassword}</span> : null}
          </label>
          <label data-validation-field data-validation-error={fieldErrors.confirmPassword ? "true" : undefined} className="block text-sm font-medium text-gray-700">
            {t("confirmNewPassword")}
            <input
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={form.confirmPassword}
              onChange={(event) => updateField("confirmPassword", event.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              className={`${inputClass} ${fieldErrors.confirmPassword ? "border-red-400 bg-red-50/40" : ""}`}
            />
            {fieldErrors.confirmPassword ? <span role="alert" className="mt-1.5 block text-xs font-bold text-red-600">{fieldErrors.confirmPassword}</span> : null}
          </label>

          <button
            type="button"
            onClick={() => setShowPasswords((value) => !value)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600"
          >
            {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
            {showPasswords ? t("hidePasswords") : t("showPasswords")}
          </button>

          <p className="text-xs leading-5 text-gray-500">
            {t("passwordRules")}
          </p>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 size={17} className="animate-spin" />}
            {submitting ? t("creatingPassword") : t("createPassword")}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          {t("temporaryPasswordExpired")}{" "}
          <Link href={localeHref("/forgot-password")} className="font-semibold text-[#F97316] hover:underline">
            {t("resetWithMobileOtp")}
          </Link>
        </p>
      </div>
    </div>
  );
}
