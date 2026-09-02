"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LockKeyhole,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  UserRound,
  Loader2,
  CheckCircle2,
  Pencil,
  X,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { logout, updateAuthUser } from "@/redux/slices/authSlice";
import { useLanguage } from "@/i18n/useLanguage";
import { StateMessage } from "@/components/ui/kitchen";

const emptyVerification = () => ({
  stage: "idle",
  target: "",
  otp: "",
  busy: false,
  error: "",
  message: "",
});

const normalizePhone = (value) => String(value || "").replace(/\D/g, "").slice(-10);
const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

export default function CandidateSettingsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t } = useLanguage();
  const { hasHydrated, user } = useAppSelector((state) => state.auth);
  const isAuthReady = hasHydrated;
  const candidateName =
    isAuthReady
      ? user?.name ||
        user?.fullName ||
        user?.username ||
        user?.email?.split("@")[0] ||
        ""
      : "";
  const candidateEmail = isAuthReady ? user?.email || "" : "";
  const candidatePhone = isAuthReady ? user?.phone || user?.mobile || "" : "";
  const candidateRole = isAuthReady
    ? user?.headline || user?.profileTitle || ""
    : "";
  const [accountName, setAccountName] = useState(candidateName);
  const [email, setEmail] = useState(candidateEmail);
  const [phone, setPhone] = useState(candidatePhone);
  const [headline, setHeadline] = useState(candidateRole);
  const [settings, setSettings] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [securityMessage, setSecurityMessage] = useState("");
  const [deleteReason, setDeleteReason] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [endingSessions, setEndingSessions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [messageType, setMessageType] = useState("");
  const [messageSection, setMessageSection] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [loadKey, setLoadKey] = useState(0);
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const [emailVerification, setEmailVerification] = useState(emptyVerification);
  const [phoneVerification, setPhoneVerification] = useState(emptyVerification);
  const [isEditingAccount, setIsEditingAccount] = useState(false);
  const [accountSnapshot, setAccountSnapshot] = useState(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [mobileSection, setMobileSection] = useState("account");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const emailChanged = Boolean(normalizeEmail(email)) && normalizeEmail(email) !== normalizeEmail(candidateEmail);
  const phoneChanged = Boolean(normalizePhone(phone)) && normalizePhone(phone) !== normalizePhone(candidatePhone);
  const emailNeedsVerification = Boolean(normalizeEmail(email)) && (emailChanged || !(user?.isEmailVerified || user?.emailOtpVerified));
  const phoneNeedsVerification = Boolean(normalizePhone(phone)) && (phoneChanged || !user?.isPhoneVerified);

  const beginAccountEdit = () => {
    setAccountSnapshot({
      accountName,
      email,
      phone,
      headline,
    });
    setEmailVerification(emptyVerification());
    setPhoneVerification(emptyVerification());
    setMessage("");
    setIsEditingAccount(true);
  };

  const cancelAccountEdit = () => {
    if (accountSnapshot) {
      setAccountName(accountSnapshot.accountName);
      setEmail(accountSnapshot.email);
      setPhone(accountSnapshot.phone);
      setHeadline(accountSnapshot.headline);
      setSettings((current) => ({
        ...current,
      }));
    }
    setEmailVerification(emptyVerification());
    setPhoneVerification(emptyVerification());
    setMessage("");
    setAccountSnapshot(null);
    setIsEditingAccount(false);
  };

  useEffect(() => {
    if (!isAuthReady) return;
    setAccountName(candidateName);
    setEmail(candidateEmail);
    setPhone(candidatePhone);
    setHeadline((current) => current || candidateRole);
  }, [candidateEmail, candidateName, candidatePhone, candidateRole, isAuthReady]);

  useEffect(() => {
    let active = true;
    apiFetch("/candidate/me")
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message);
        if (!active) return;
        const candidate = result.data?.candidate;
        if (candidate?.user?.name) setAccountName(candidate.user.name);
        if (candidate?.user?.email) setEmail(candidate.user.email);
        if (candidate?.user?.phone) setPhone(candidate.user.phone);
        if (candidate?.headline) setHeadline(candidate.headline);
        if (candidate?.settings) {
          setSettings((current) => ({
            ...current,
            ...candidate.settings,
          }));
        }
      })
      .catch((error) => { if (active) setLoadError(error.message || t("settingsLoadError")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadKey, t]);

  useEffect(() => {
    let active = true;
    const timeoutId = window.setTimeout(async () => {
      try {
        const query = new URLSearchParams({
          type: "job_role",
          limit: "12",
        });
        if (headline.trim()) query.set("q", headline.trim());
        const response = await apiFetch(`/master-data/search?${query.toString()}`);
        const result = await response.json().catch(() => ({}));
        if (!active || !response.ok) return;
        const suggestions = (result.data?.suggestions || [])
          .map((item) => (typeof item === "string" ? item : item?.name))
          .filter(Boolean);
        setRoleSuggestions([...new Set(suggestions)]);
      } catch {
        // Current role remains a free-text field if suggestions are unavailable.
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [headline]);

  const requestContactVerification = async (type) => {
    const isEmail = type === "email";
    const target = isEmail ? normalizeEmail(email) : normalizePhone(phone);
    const setVerification = isEmail ? setEmailVerification : setPhoneVerification;
    setVerification((current) => ({ ...current, busy: true, error: "", message: "" }));

    try {
      const response = await apiFetch(`/auth/${type}/send-otp`, {
        method: "POST",
        body: JSON.stringify({ [type]: target }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const key = result.code === "EMAIL_ALREADY_USED"
          ? "emailAlreadyUsed"
          : result.code === "PHONE_ALREADY_USED"
            ? "phoneAlreadyUsed"
            : "";
        throw new Error(key ? t(key) : result.message || t("verificationRequestFailed"));
      }
      setVerification({
        stage: result.data?.alreadyVerified ? "verified" : "code",
        target,
        otp: result.data?.testOtp || "",
        busy: false,
        error: "",
        message: t(isEmail ? "emailCodeSent" : "phoneCodeSent"),
      });
      if (result.data?.user) dispatch(updateAuthUser(result.data.user));
    } catch (error) {
      setVerification((current) => ({
        ...current,
        busy: false,
        error: error.message || t("verificationRequestFailed"),
      }));
    }
  };

  const verifyContactChange = async (type) => {
    const isEmail = type === "email";
    const verification = isEmail ? emailVerification : phoneVerification;
    const setVerification = isEmail ? setEmailVerification : setPhoneVerification;
    const otp = String(verification.otp || "").replace(/\D/g, "").slice(0, 6);
    if (otp.length !== 6) {
      setVerification((current) => ({ ...current, error: t("enterSixDigitCode") }));
      return;
    }
    setVerification((current) => ({ ...current, busy: true, error: "" }));

    try {
      const response = await apiFetch(`/auth/${type}/verify-otp`, {
        method: "POST",
        body: JSON.stringify({ [type]: verification.target, otp }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const key = result.code === "OTP_INCORRECT"
          ? "incorrectVerificationCode"
          : result.code === "EMAIL_ALREADY_USED"
            ? "emailAlreadyUsed"
            : result.code === "PHONE_ALREADY_USED"
              ? "phoneAlreadyUsed"
              : "verificationFailed";
        throw new Error(t(key));
      }
      if (result.data?.user) dispatch(updateAuthUser(result.data.user));
      const verifiedTarget = isEmail
        ? result.data?.user?.email || verification.target
        : result.data?.user?.phone || verification.target;
      if (isEmail) setEmail(verifiedTarget);
      else setPhone(verifiedTarget);
      setAccountSnapshot((current) => current
        ? { ...current, [isEmail ? "email" : "phone"]: verifiedTarget }
        : current);
      setVerification({
        ...emptyVerification(),
        stage: "verified",
        target: verification.target,
        message: t(isEmail ? "emailChangedVerified" : "phoneChangedVerified"),
      });
    } catch (error) {
      setVerification((current) => ({
        ...current,
        busy: false,
        error: error.message || t("verificationFailed"),
      }));
    }
  };


  const endAllSessions = async () => {
    if (endingSessions) return;
    const confirmed = window.confirm(t("endSessionsConfirm"));
    if (!confirmed) return;

    setEndingSessions(true);
    setSecurityMessage("");
    try {
      const response = await apiFetch("/auth/logout-all", { method: "POST" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("endSessionsError"));
      clearClientSession({ code: "USER_LOGOUT" });
      dispatch(logout());
      router.replace("/login");
    } catch (error) {
      setSecurityMessage(error.message || t("endSessionsError"));
    } finally {
      setEndingSessions(false);
    }
  };

  const cancelPasswordChange = () => {
    setIsChangingPassword(false);
    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setPasswordError("");
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwordBusy) return;

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError(t("passwordsDoNotMatch"));
      return;
    }

    setPasswordBusy(true);
    setPasswordError("");
    try {
      const response = await apiFetch("/auth/password/change", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorKey = result.code === "CURRENT_PASSWORD_INCORRECT"
          ? "currentPasswordIncorrect"
          : result.code === "PASSWORD_REUSE_NOT_ALLOWED"
            ? "passwordReuseNotAllowed"
            : result.code === "PASSWORD_TOO_WEAK"
              ? "passwordRequirements"
              : result.code === "PASSWORD_CHANGE_REQUIRES_OTP"
                ? "googlePasswordOtpHelp"
                : "passwordChangeError";
        throw new Error(t(errorKey));
      }

      clearClientSession({ code: "PASSWORD_CHANGED" });
      dispatch(logout());
      router.replace("/login?passwordChanged=1");
    } catch (error) {
      setPasswordError(error.message || t("passwordChangeError"));
      setPasswordBusy(false);
    }
  };

  const requestAccountDeletion = async () => {
    if (deletingAccount) return;
    const confirmed = window.confirm(t("deleteAccountConfirm"));
    if (!confirmed) return;

    setDeletingAccount(true);
    setDeleteError("");
    try {
      const response = await apiFetch("/candidate/account", {
        method: "DELETE",
        body: JSON.stringify({ reason: deleteReason }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("deleteAccountError"));

      clearClientSession({ code: "ACCOUNT_DELETION_SCHEDULED" });
      dispatch(logout());
      router.replace("/login?accountDeletion=scheduled");
    } catch (error) {
      setDeleteError(error.message || t("deleteAccountError"));
    } finally {
      setDeletingAccount(false);
    }
  };
  const saveSettings = async (section) => {
    if (saving || loading) return;
    setSaving(true);
    setMessage("");
    setMessageType("");
    setMessageSection(section);
    try {
      const editableSettings = {
        name: accountName,
        headline,
      };
      const response = await apiFetch("/candidate/settings", {
        method: "PATCH",
        body: JSON.stringify(editableSettings),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("settingsSaveError"));
      if (result.data?.settings) {
        setSettings((current) => ({
          ...current,
          ...result.data.settings,
        }));
      }
      if (result.data?.user) {
        dispatch(updateAuthUser({ ...result.data.user, headline: result.data.headline }));
        setAccountName(result.data.user.name || accountName);
      }
      setMessage(t("settingsSaved"));
      setMessageType("success");
      setAccountSnapshot(null);
      setIsEditingAccount(false);
    } catch (error) {
      setMessage(error.message || t("settingsSaveError"));
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <StateMessage
        type="loading"
        title={t("loadingAccountSettings")}
        description={t("loadingSettingsDescription")}
      />
    );
  }

  if (loadError) {
    return (
      <StateMessage
        type="error"
        title={t("settingsLoadError")}
        description={t("settingsFriendlyError")}
        action={
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setLoadError("");
              setLoadKey((current) => current + 1);
            }}
            className="kj-button-primary"
          >
            {t("tryAgain")}
          </button>
        }
      />
    );
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-7">
      {/* Header */}
      <section className="border-b border-slate-200 pb-5 sm:pb-7">
        <div>
          <p className="text-sm font-semibold text-[#F97316]">
            {t("candidateSettings")}
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#1F2937] sm:text-3xl">
            {t("accountSettings")}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            {t("settingsDescription")}
          </p>
        </div>
      </section>

      <nav aria-label={t("accountSettings")} className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-2 sm:hidden">
        {[
          ["account", t("accountInformation")],
          ["security", t("security")],
          ["danger", t("deleteAccount")],
        ].map(([value, label]) => (
          <button key={value} type="button" onClick={() => setMobileSection(value)} aria-pressed={mobileSection === value} className={`min-h-11 rounded-xl px-2 text-xs font-bold ${mobileSection === value ? "bg-orange-500 text-white" : "bg-slate-50 text-slate-600"}`}>
            {label}
          </button>
        ))}
      </nav>

      {/* {t("accountSettings")} */}
      <section className={`${mobileSection === "account" ? "block" : "hidden"} rounded-2xl border border-slate-200 bg-white p-4 sm:block sm:p-6`}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
              <UserRound size={22} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#1F2937]">
                {t("accountInformation")}
              </h2>
              <p className="text-sm text-gray-500">
                {isEditingAccount ? t("editAccountHelp") : t("updateBasicDetails")}
              </p>
            </div>
          </div>

          {!isEditingAccount ? (
            <button type="button" onClick={beginAccountEdit} className="inline-flex h-11 items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 text-sm font-bold text-orange-600 transition hover:bg-orange-50">
              <Pencil size={16} /> {t("edit")}
            </button>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700">
              <Pencil size={13} /> {t("editing")}
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className={`rounded-2xl border p-4 transition ${isEditingAccount ? "border-orange-300 bg-white ring-2 ring-orange-50" : "border-orange-100 bg-[#FFFCFA]"}`}>
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("fullName")}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <UserRound size={17} className="text-gray-400" />
              <input
                type="text"
                value={accountName}
                onChange={(event) => setAccountName(event.target.value)}
                disabled={!isEditingAccount}
                autoComplete="name"
                maxLength={80}
                placeholder={t("enterFullName")}
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
            </div>
          </div>

          <div className={`rounded-2xl border p-4 transition ${isEditingAccount ? "border-orange-300 bg-white ring-2 ring-orange-50" : "border-orange-100 bg-[#FFFCFA]"}`}>
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("emailAddress")}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <Mail size={17} className="text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (emailVerification.stage !== "idle") setEmailVerification(emptyVerification());
                }}
                disabled={!isEditingAccount || emailVerification.stage === "code"}
                autoComplete="email"
                placeholder={t("enterEmail")}
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1 text-xs font-semibold ${emailNeedsVerification ? "text-amber-700" : "text-emerald-700"}`}>
                {!emailNeedsVerification && <CheckCircle2 size={14} />}
                {emailNeedsVerification ? t("verificationRequired") : t("verifiedEmail")}
              </span>
              {isEditingAccount && emailNeedsVerification && emailVerification.stage !== "code" ? (
                <button type="button" onClick={() => requestContactVerification("email")} disabled={emailVerification.busy} className="rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-bold text-orange-600 disabled:opacity-50">
                  {emailVerification.busy ? t("sendingCode") : t("sendEmailCode")}
                </button>
              ) : null}
            </div>
            {emailVerification.stage === "code" ? (
              <div className="mt-3 rounded-xl border border-orange-100 bg-white p-3">
                <p className="text-xs text-gray-500">{emailVerification.message}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input type="text" inputMode="numeric" maxLength={6} value={emailVerification.otp} onChange={(event) => setEmailVerification((current) => ({ ...current, otp: event.target.value.replace(/\D/g, "").slice(0, 6), error: "" }))} placeholder={t("verificationCode")} className="min-w-0 flex-1 rounded-lg border border-orange-200 px-3 py-2 text-sm outline-none focus:border-orange-400" />
                  <button type="button" onClick={() => verifyContactChange("email")} disabled={emailVerification.busy} className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{emailVerification.busy ? t("verifying") : t("verifyEmail")}</button>
                  <button type="button" onClick={() => setEmailVerification(emptyVerification())} disabled={emailVerification.busy} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 disabled:opacity-50">{t("cancel")}</button>
                </div>
              </div>
            ) : null}
            {emailVerification.error ? <p role="alert" className="mt-2 text-xs font-semibold text-red-600">{emailVerification.error}</p> : null}
            {emailVerification.stage === "verified" && emailVerification.message ? <p role="status" className="mt-2 text-xs font-semibold text-emerald-700">{emailVerification.message}</p> : null}
          </div>

          <div className={`rounded-2xl border p-4 transition ${isEditingAccount ? "border-orange-300 bg-white ring-2 ring-orange-50" : "border-orange-100 bg-[#FFFCFA]"}`}>
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("mobileNumber")}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <Phone size={17} className="text-gray-400" />
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
                  if (phoneVerification.stage !== "idle") setPhoneVerification(emptyVerification());
                }}
                disabled={!isEditingAccount || phoneVerification.stage === "code"}
                autoComplete="tel"
                maxLength={10}
                placeholder={t("enterPhone")}
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1 text-xs font-semibold ${phoneNeedsVerification ? "text-amber-700" : "text-emerald-700"}`}>
                {!phoneNeedsVerification && <CheckCircle2 size={14} />}
                {phoneNeedsVerification ? t("verificationRequired") : t("verifiedPhone")}
              </span>
              {isEditingAccount && phoneNeedsVerification && phoneVerification.stage !== "code" ? (
                <button type="button" onClick={() => requestContactVerification("phone")} disabled={phoneVerification.busy} className="rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-bold text-orange-600 disabled:opacity-50">
                  {phoneVerification.busy ? t("sendingCode") : t("sendPhoneCode")}
                </button>
              ) : null}
            </div>
            {phoneVerification.stage === "code" ? (
              <div className="mt-3 rounded-xl border border-orange-100 bg-white p-3">
                <p className="text-xs text-gray-500">{phoneVerification.message}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input type="text" inputMode="numeric" maxLength={6} value={phoneVerification.otp} onChange={(event) => setPhoneVerification((current) => ({ ...current, otp: event.target.value.replace(/\D/g, "").slice(0, 6), error: "" }))} placeholder={t("verificationCode")} className="min-w-0 flex-1 rounded-lg border border-orange-200 px-3 py-2 text-sm outline-none focus:border-orange-400" />
                  <button type="button" onClick={() => verifyContactChange("phone")} disabled={phoneVerification.busy} className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{phoneVerification.busy ? t("verifying") : t("verifyPhone")}</button>
                  <button type="button" onClick={() => setPhoneVerification(emptyVerification())} disabled={phoneVerification.busy} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 disabled:opacity-50">{t("cancel")}</button>
                </div>
              </div>
            ) : null}
            {phoneVerification.error ? <p role="alert" className="mt-2 text-xs font-semibold text-red-600">{phoneVerification.error}</p> : null}
            {phoneVerification.stage === "verified" && phoneVerification.message ? <p role="status" className="mt-2 text-xs font-semibold text-emerald-700">{phoneVerification.message}</p> : null}
          </div>

          <div className={`rounded-2xl border p-4 transition ${isEditingAccount ? "border-orange-300 bg-white ring-2 ring-orange-50" : "border-orange-100 bg-[#FFFCFA]"}`}>
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("currentRole")}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <ShieldCheck size={17} className="text-gray-400" />
              <input
                type="text"
                value={headline}
                onChange={(event) => setHeadline(event.target.value)}
                disabled={!isEditingAccount}
                list="current-role-suggestions"
                autoComplete="off"
                aria-describedby="current-role-help"
                    placeholder={t("searchCurrentRole")}
                className="w-full bg-transparent text-sm font-semibold text-[#1F2937] outline-none"
              />
              <datalist id="current-role-suggestions">
                {roleSuggestions.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
            </div>
            <p id="current-role-help" className="mt-2 text-xs leading-5 text-gray-500">
              {t("roleSuggestionsHelp")}
            </p>
          </div>
        </div>

        {isEditingAccount ? (
          <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
            <button
              type="button"
              onClick={() => saveSettings("account")}
              disabled={saving || loading || emailChanged || phoneChanged}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              {saving ? t("saving") : t("saveChanges")}
            </button>
            <button type="button" onClick={cancelAccountEdit} disabled={saving} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50">
              <X size={16} /> {t("cancel")}
            </button>
          </div>
        ) : null}
        {isEditingAccount && (emailChanged || phoneChanged) ? <p className="mt-3 text-xs font-semibold text-amber-700">{t("verifyContactBeforeSaving")}</p> : null}
        {messageSection === "account" && message && (
          <p
            role={messageType === "error" ? "alert" : "status"}
            className={`mt-3 text-sm font-medium ${
              messageType === "error" ? "text-red-600" : "text-green-700"
            }`}
          >
            {message}
          </p>
        )}
      </section>

      {/* {t("security")} */}
      <section className={`${mobileSection === "security" ? "block" : "hidden"} rounded-2xl border border-slate-200 bg-white p-4 sm:block sm:p-6`}>
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
            <LockKeyhole size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-[#1F2937]">
              {t("security")}
            </h2>
            <p className="text-sm text-gray-500">
              {t("keepAccountSecure")}
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4 sm:p-5">
            <h3 className="font-bold text-[#1F2937]">
              {t("changePassword")}
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              {t("changePasswordText")}
            </p>
            {user?.authProvider === "google" && !user?.hasLocalPassword ? (
              <>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                  {t("googlePasswordOtpHelp")}
                </p>
                <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap">
                  <button
                    type="button"
                    onClick={() => router.push("/create-password")}
                    className="inline-flex rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
                  >
                    {t("useTemporaryPassword")}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/forgot-password")}
                    className="inline-flex rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
                  >
                    {t("useMobileOtp")}
                  </button>
                </div>
              </>
            ) : !isChangingPassword ? (
              <button
                type="button"
                onClick={() => setIsChangingPassword(true)}
                className="mt-5 inline-flex rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
              >
                {t("updatePassword")}
              </button>
            ) : (
              <form onSubmit={changePassword} className="mt-5 space-y-4">
                <label className="block text-sm font-semibold text-gray-700">
                  {t("currentPassword")}
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    maxLength={72}
                    value={passwordForm.currentPassword}
                    onChange={(event) => setPasswordForm((current) => ({
                      ...current,
                      currentPassword: event.target.value,
                    }))}
                    className="mt-2 block w-full rounded-xl border border-orange-200 bg-white px-4 py-3 font-normal outline-none focus:border-[#F97316]"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-700">
                  {t("newPassword")}
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={passwordForm.newPassword}
                    onChange={(event) => setPasswordForm((current) => ({
                      ...current,
                      newPassword: event.target.value,
                    }))}
                    className="mt-2 block w-full rounded-xl border border-orange-200 bg-white px-4 py-3 font-normal outline-none focus:border-[#F97316]"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-700">
                  {t("confirmNewPassword")}
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={passwordForm.confirmPassword}
                    onChange={(event) => setPasswordForm((current) => ({
                      ...current,
                      confirmPassword: event.target.value,
                    }))}
                    className="mt-2 block w-full rounded-xl border border-orange-200 bg-white px-4 py-3 font-normal outline-none focus:border-[#F97316]"
                  />
                </label>
                <p className="text-xs leading-5 text-gray-500">{t("passwordRequirements")}</p>
                {passwordError && (
                  <p role="alert" className="text-sm font-medium text-red-600">{passwordError}</p>
                )}
                <div className="grid gap-3 sm:flex sm:flex-wrap">
                  <button
                    type="submit"
                    disabled={passwordBusy}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {passwordBusy && <Loader2 size={16} className="animate-spin" />}
                    {passwordBusy ? t("changingPassword") : t("saveNewPassword")}
                  </button>
                  <button
                    type="button"
                    onClick={cancelPasswordChange}
                    disabled={passwordBusy}
                    className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
                  >
                    {t("cancel")}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4 sm:p-5">
            <h3 className="font-bold text-[#1F2937]">
              {t("loginSessions")}
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              {t("loggedInDevice")}
            </p>
            <button
              type="button"
              onClick={endAllSessions}
              disabled={endingSessions}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {endingSessions ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
              {endingSessions ? t("endingSessions") : t("endAllSessionsLabel")}
            </button>
          </div>
        </div>
        {securityMessage && (
          <p role="alert" className="mt-4 text-sm font-medium text-red-600">
            {securityMessage}
          </p>
        )}
      </section>

{/* {t("dangerZone")} */}
      <section className={`${mobileSection === "danger" ? "block" : "hidden"} rounded-2xl border border-red-200 bg-white p-4 sm:block sm:p-6`}>
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <Trash2 size={22} />
          </div>

          <div>
            <h2 className=" text-xl font-bold text-red-600">
              {t("dangerZone")}
            </h2>
            <p className="text-sm text-gray-500">
              {t("dangerZoneText")}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 sm:p-5">
          <h3 className="font-bold text-red-600">
            {t("deleteAccount")}
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            {t("accountDeletionScheduleText")}
          </p>

          <label className="mt-4 block text-sm font-semibold text-red-700">
            {t("reasonForLeaving")} <span className="font-normal text-gray-500">({t("optional")})</span>
            <textarea
              value={deleteReason}
              onChange={(event) => setDeleteReason(event.target.value)}
              maxLength={300}
              rows={3}
                placeholder={t("improvementFeedback")}
              className="mt-2 block w-full resize-y rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-normal text-gray-700 outline-none focus:border-red-400"
            />
            <span className="mt-1 block text-right text-xs font-normal text-gray-400">
              {deleteReason.length}/300
            </span>
          </label>

          <button
            type="button"
            onClick={requestAccountDeletion}
            disabled={deletingAccount}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {deletingAccount && <Loader2 size={16} className="animate-spin" />}
            {deletingAccount ? t("schedulingDeletion") : t("deleteAccount")}
          </button>
          {deleteError && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {deleteError}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}


