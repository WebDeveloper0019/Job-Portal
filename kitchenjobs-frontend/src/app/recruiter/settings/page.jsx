"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, Mail, Save, ShieldCheck, Trash2, Upload, UserCog } from "lucide-react";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import EmailVerificationControl from "@/components/auth/EmailVerificationControl";

const emptyForm = {
  contactName: "",
  companyName: "",
  businessType: "",
  registeredLegalName: "",
  gstin: "",
  email: "",
  phone: "",
  designation: "",
  description: "",
  website: "",
  socialLinks: { linkedin: "", instagram: "", facebook: "", twitter: "" },
  address: { line1: "", city: "", state: "", country: "India", pincode: "" },
};

const profileToForm = (recruiter = {}) => {
  const verification = recruiter.verification || {};
  const gstLookup = verification.gstLookup || {};
  const user = recruiter.user || {};

  return {
    contactName: recruiter.contactPerson?.name || user.name || "",
    companyName: recruiter.companyName || verification.companyName || gstLookup.tradeName || gstLookup.legalName || "",
    businessType: recruiter.businessType || "",
    registeredLegalName: verification.companyLegalName || gstLookup.legalName || "",
    gstin: verification.registrationNumber || gstLookup.gstin || "",
    email: recruiter.contactPerson?.email || user.email || "",
    phone: recruiter.contactPerson?.phone || user.phone || "",
    designation: recruiter.contactPerson?.designation || verification.designation || "",
    description: recruiter.description || "",
    website: recruiter.website || verification.website || "",
    socialLinks: {
      linkedin: recruiter.socialLinks?.linkedin || verification.socialLinks?.linkedin || "",
      instagram: recruiter.socialLinks?.instagram || verification.socialLinks?.instagram || "",
      facebook: recruiter.socialLinks?.facebook || verification.socialLinks?.facebook || "",
      twitter: recruiter.socialLinks?.twitter || verification.socialLinks?.twitter || "",
    },
    address: {
      line1: recruiter.address?.line1 || verification.address?.line1 || "",
      city: recruiter.address?.city || verification.address?.city || "",
      state: recruiter.address?.state || verification.address?.state || "",
      country: recruiter.address?.country || verification.address?.country || "India",
      pincode: recruiter.address?.pincode || verification.address?.pincode || "",
    },
  };
};

export default function RecruiterAccountSettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const onboardingMode = searchParams.get("onboarding") === "1";
  const [form, setForm] = useState(emptyForm);
  const [recruiter, setRecruiter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [deletingLogo, setDeletingLogo] = useState(false);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState("");
  const [schedulingDeletion, setSchedulingDeletion] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);

  const focusFirstInvalidField = (errors) => {
    const firstField = Object.keys(errors).find((field) => errors[field]);
    if (!firstField) return;

    window.setTimeout(() => {
      const control = formRef.current?.querySelector(`[name="${firstField}"]`);
      if (!control) return;
      control.scrollIntoView({ behavior: "smooth", block: "center" });
      control.focus({ preventScroll: true });
    }, 0);
  };

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await apiFetch("/recruiter/profile");
        const result = await readApiJson(response, "Unable to load recruiter settings.");
        if (!active) return;
        const nextRecruiter = result.data?.recruiter || {};
        setRecruiter(nextRecruiter);
        setForm(profileToForm(nextRecruiter));
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load recruiter settings.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();
    return () => { active = false; };
  }, []);

  useEffect(() => () => {
    if (logoPreviewUrl.startsWith("blob:")) URL.revokeObjectURL(logoPreviewUrl);
  }, [logoPreviewUrl]);

  const clearFieldError = (field) => setFieldErrors((current) => {
    if (!current[field]) return current;
    const next = { ...current };
    delete next[field];
    return next;
  });
  const updateField = (field, value) => {
    clearFieldError(field);
    setForm((current) => ({ ...current, [field]: value }));
  };
  const updateNested = (group, field, value) => {
    clearFieldError(`${group}.${field}`);
    setForm((current) => ({
      ...current,
      [group]: { ...current[group], [field]: value },
    }));
  };

  const uploadLogo = async (file) => {
    if (!file || uploadingLogo) return;
    setError("");
    setMessage("");

    if (!file.type.startsWith("image/")) {
      setError("Choose a JPG, PNG, or WEBP company logo.");
      return;
    }
    if (file.size > 300 * 1024) {
      setError("Company logo must be 300KB or smaller.");
      return;
    }

    const body = new FormData();
    body.append("avatar", file);
    const localPreviewUrl = URL.createObjectURL(file);
    setLogoPreviewUrl(localPreviewUrl);
    setUploadingLogo(true);
    try {
      const response = await apiFetch("/recruiter/company-logo/upload", {
        method: "POST",
        body,
        timeoutMs: 30000,
      });
      const result = await readApiJson(response, "Unable to upload company logo.");
      setRecruiter((current) => ({
        ...current,
        companyLogo: result.data?.companyLogo || current?.companyLogo,
        profileCompletion: result.data?.profileCompletion ?? current?.profileCompletion,
      }));
      if (result.data?.companyLogo?.url) {
        setLogoPreviewUrl("");
        URL.revokeObjectURL(localPreviewUrl);
      }
      setMessage(result.message || "Company logo uploaded successfully.");
    } catch (requestError) {
      setLogoPreviewUrl("");
      URL.revokeObjectURL(localPreviewUrl);
      setError(requestError.message || "Unable to upload company logo.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const deleteLogo = async () => {
    if (deletingLogo || !recruiter?.companyLogo?.url) return;
    if (!window.confirm("Remove the company logo?")) return;
    setDeletingLogo(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch("/recruiter/company-logo", { method: "DELETE" });
      const result = await readApiJson(response, "Unable to remove company logo.");
      setRecruiter((current) => ({
        ...current,
        companyLogo: {},
        profileCompletion: result.data?.profileCompletion ?? current?.profileCompletion,
      }));
      setLogoPreviewUrl("");
      setMessage(result.message || "Company logo removed successfully.");
    } catch (requestError) {
      setError(requestError.message || "Unable to remove company logo.");
    } finally {
      setDeletingLogo(false);
    }
  };

  const saveProfile = async () => {
    if (saving) return;
    setError("");
    setMessage("");
    setFieldErrors({});

    const requiredErrors = {};
    if (!form.companyName.trim()) requiredErrors.companyName = "Company display name is required.";
    if (!form.businessType) requiredErrors.businessType = "Choose a business category.";
    if (!form.description.trim()) requiredErrors.description = "Company description is required.";
    if (!form.contactName.trim()) requiredErrors["contactPerson.name"] = "Contact name is required.";
    if (!form.designation.trim()) requiredErrors["contactPerson.designation"] = "Recruiter designation is required.";
    if (!form.address.line1.trim()) requiredErrors["address.line1"] = "Complete business address is required.";
    if (!form.address.city.trim()) requiredErrors["address.city"] = "Hiring city is required.";
    if (!form.address.state.trim()) requiredErrors["address.state"] = "State is required.";
    if (!form.address.country.trim()) requiredErrors["address.country"] = "Country is required.";
    if (!form.address.pincode.trim()) requiredErrors["address.pincode"] = "Pincode is required.";
    if (Object.keys(requiredErrors).length) {
      setFieldErrors(requiredErrors);
      focusFirstInvalidField(requiredErrors);
      return;
    }

    if (form.website.trim() && !form.website.trim().startsWith("https://")) {
      setFieldErrors({ website: "Company website must start with https://" });
      focusFirstInvalidField({ website: "Company website must start with https://" });
      return;
    }
    if (form.socialLinks.instagram.trim() && !/^https:\/\/(www\.)?instagram\.com\//i.test(form.socialLinks.instagram.trim())) {
      setFieldErrors({ "socialLinks.instagram": "Enter a valid HTTPS company Instagram link." });
      focusFirstInvalidField({ "socialLinks.instagram": "Enter a valid HTTPS company Instagram link." });
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch("/recruiter/profile", {
        method: "PATCH",
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          businessType: form.businessType,
          description: form.description.trim(),
          website: form.website.trim(),
          socialLinks: Object.fromEntries(
            Object.entries(form.socialLinks).map(([key, value]) => [key, value.trim()])
          ),
          contactPerson: {
            name: form.contactName.trim(),
            designation: form.designation.trim(),
          },
          address: Object.fromEntries(
            Object.entries(form.address).map(([key, value]) => [key, value.trim()])
          ),
        }),
      });
      const result = await readApiJson(response, "Unable to save recruiter settings.");
      const nextRecruiter = result.data?.recruiter || recruiter;
      setRecruiter(nextRecruiter);
      setForm(profileToForm(nextRecruiter));
      setMessage(result.message || "Recruiter settings saved successfully.");
      if (onboardingMode && nextRecruiter?.onboarding?.requiredProfileCompleted) {
        router.replace("/recruiter/onboarding");
      }
    } catch (requestError) {
      if (Object.keys(requestError.fieldErrors || {}).length) {
        setFieldErrors(requestError.fieldErrors);
        focusFirstInvalidField(requestError.fieldErrors);
      } else {
        setError(requestError.message || "Unable to save recruiter settings.");
      }
    } finally {
      setSaving(false);
    }
  };

  const scheduleAccountDeletion = async () => {
    if (schedulingDeletion) return;
    const confirmation = window.prompt(
      "Account deletion starts a 30-day recovery period. Type DELETE to continue."
    );
    if (confirmation !== "DELETE") return;
    const reason = window.prompt(
      "Optional: tell us why you are deleting this recruiter account."
    );
    if (reason === null) return;

    setSchedulingDeletion(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch("/recruiter/account", {
        method: "DELETE",
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const result = await readApiJson(
        response,
        "Unable to schedule account deletion."
      );
      setMessage(result.message || "Account deletion scheduled.");
      clearClientSession({ code: "ACCOUNT_DELETION_SCHEDULED" });
      window.setTimeout(() => window.location.assign("/recruiter"), 800);
    } catch (requestError) {
      setError(
        requestError.message || "Unable to schedule account deletion."
      );
      setSchedulingDeletion(false);
    }
  };

  const gstDetailsLocked = Boolean(recruiter?.verification?.gstLookup?.verifiedAt);
  const verificationStatus = recruiter?.verification?.status || "not_started";

  if (loading) {
    return (
      <div className="grid min-h-[360px] place-items-center rounded-lg border border-gray-200 bg-white">
        <div className="text-center text-sm font-medium text-gray-500">
          <Loader2 className="mx-auto mb-3 animate-spin text-[#F97316]" size={26} />
          Loading recruiter settings...
        </div>
      </div>
    );
  }

  return (
    <div ref={formRef} className="min-w-0 space-y-6 overflow-x-hidden">
      {onboardingMode ? (
        <div className="rounded-xl border border-orange-200 bg-orange-50 px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-wider text-orange-600">Recruiter setup · Step 3 of 3</p>
          <p className="mt-1 font-semibold text-gray-900">Complete the required company details, then continue to your dashboard.</p>
        </div>
      ) : null}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your recruiter account and the company details shown to candidates.
        </p>
      </div>

      {error ? <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</div> : null}
      {message ? <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">{message}</div> : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
        <main className="space-y-6">
          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-4">
              <UserCog className="text-[#F97316]" size={20} />
              <h2 className="text-lg font-semibold text-gray-900">
                Basic Account Details
              </h2>
            </div>

            <div className="grid gap-5 p-6 md:grid-cols-2">
              <div className="flex flex-col gap-4 rounded-lg border border-gray-100 bg-gray-50/60 p-4 md:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div
                    aria-label="Company logo preview"
                    className="grid h-20 w-20 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white bg-contain bg-center bg-no-repeat text-xl font-black text-orange-600"
                    style={(logoPreviewUrl || recruiter?.companyLogo?.url) ? { backgroundImage: `url(${logoPreviewUrl || recruiter.companyLogo.url})` } : undefined}
                  >
                    {!(logoPreviewUrl || recruiter?.companyLogo?.url) ? (form.companyName || "C").charAt(0).toUpperCase() : null}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Company logo</p>
                    <p className="mt-1 text-xs text-gray-500">JPG, PNG or WEBP, maximum 300KB.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-orange-200 bg-white px-4 text-sm font-semibold text-orange-600 hover:bg-orange-50">
                    {uploadingLogo ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                    {uploadingLogo ? "Uploading..." : "Upload logo"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={uploadingLogo} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; uploadLogo(file); }} />
                  </label>
                  {recruiter?.companyLogo?.url ? (
                    <button type="button" onClick={deleteLogo} disabled={deletingLogo} className="inline-flex h-10 items-center gap-2 rounded-md border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">
                      {deletingLogo ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Contact name <span className="text-red-500">*</span>
                </label>
                <input
                  name="contactPerson.name"
                  type="text"
                  value={form.contactName}
                  onChange={(event) => updateField("contactName", event.target.value)}
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
                {fieldErrors["contactPerson.name"] ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors["contactPerson.name"]}</p> : null}
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Company display name <span className="text-red-500">*</span>
                </label>
                <input
                  name="companyName"
                  type="text"
                  value={form.companyName}
                  onChange={(event) => updateField("companyName", event.target.value)}
                  disabled={gstDetailsLocked}
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316] disabled:bg-gray-50 disabled:text-gray-500"
                />
                {fieldErrors.companyName ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.companyName}</p> : null}
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Business category <span className="text-red-500">*</span></label>
                <select name="businessType" value={form.businessType} onChange={(event) => updateField("businessType", event.target.value)} className="mt-2 h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#F97316]">
                  <option value="">Select business category</option>
                  <option value="hotel">Hotel</option>
                  <option value="restaurant">Restaurant</option>
                  <option value="cloud_kitchen">Cloud kitchen</option>
                  <option value="cafe_bakery">Cafe / Bakery</option>
                  <option value="catering">Catering</option>
                  <option value="hospitality_group">Hospitality group</option>
                  <option value="recruitment_agency">Recruitment agency</option>
                  <option value="other">Other</option>
                </select>
                {fieldErrors.businessType ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.businessType}</p> : null}
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Email address
                </label>
                <input
                  type="email"
                  value={form.email}
                  disabled
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 bg-gray-50 px-3 text-sm text-gray-500"
                />
                <EmailVerificationControl email={form.email} isVerified={Boolean(recruiter?.user?.emailOtpVerified)} onVerified={(user) => setRecruiter((current) => ({ ...current, user: { ...current?.user, ...user } }))} />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Phone number
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  disabled
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 bg-gray-50 px-3 text-sm text-gray-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Registered legal name</label>
                <input value={form.registeredLegalName} disabled className="mt-2 h-11 w-full rounded-md border border-gray-200 bg-gray-50 px-3 text-sm text-gray-500" />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">GSTIN</label>
                <input value={form.gstin} disabled className="mt-2 h-11 w-full rounded-md border border-gray-200 bg-gray-50 px-3 text-sm uppercase text-gray-500" />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Recruiter designation <span className="text-red-500">*</span></label>
                <input name="contactPerson.designation" value={form.designation} onChange={(event) => updateField("designation", event.target.value)} className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
                {fieldErrors["contactPerson.designation"] ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors["contactPerson.designation"]}</p> : null}
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Company website</label>
                <input name="website" type="url" value={form.website} onChange={(event) => updateField("website", event.target.value)} placeholder="https://company.com" className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
                {fieldErrors.website ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.website}</p> : null}
              </div>

              {["linkedin", "instagram", "facebook", "twitter"].map((network) => (
                <div key={network}>
                  <label className="text-sm font-medium capitalize text-gray-700">{network === "twitter" ? "X / Twitter" : network}{network === "instagram" ? " *" : ""}</label>
                  <input name={`socialLinks.${network}`} type="url" value={form.socialLinks[network]} onChange={(event) => updateNested("socialLinks", network, event.target.value)} placeholder={`https://${network === "twitter" ? "x" : network}.com/company`} className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
                  {fieldErrors[`socialLinks.${network}`] ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors[`socialLinks.${network}`]}</p> : null}
                </div>
              ))}

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700">Company description <span className="text-red-500">*</span></label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={(event) => updateField("description", event.target.value)}
                  rows={5}
                  maxLength={2000}
                  placeholder="Tell candidates about your company, workplace, services, and culture."
                  className="mt-2 w-full rounded-md border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#F97316]"
                />
                <p className="mt-1 text-right text-xs text-gray-400">{form.description.length}/2000</p>
                {fieldErrors.description ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.description}</p> : null}
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700">Complete company address <span className="text-red-500">*</span></label>
                <input name="address.line1" value={form.address.line1} onChange={(event) => updateNested("address", "line1", event.target.value)} className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
                {fieldErrors["address.line1"] ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors["address.line1"]}</p> : null}
              </div>

              {["city", "state", "country", "pincode"].map((field) => (
                <div key={field}>
                  <label className="text-sm font-medium capitalize text-gray-700">{field === "city" ? "Hiring city" : field} <span className="text-red-500">*</span></label>
                  <input name={`address.${field}`} value={form.address[field]} onChange={(event) => updateNested("address", field, event.target.value)} className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
                  {fieldErrors[`address.${field}`] ? <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors[`address.${field}`]}</p> : null}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-4">
              <Lock className="text-[#F97316]" size={20} />
              <h2 className="text-lg font-semibold text-gray-900">
                Password & Security
              </h2>
            </div>

            <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-gray-900">
                  {recruiter?.user?.authProvider === "google" && !recruiter?.user?.hasLocalPassword
                    ? "Create account password"
                    : "Reset account password"}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {recruiter?.user?.authProvider === "google" && !recruiter?.user?.hasLocalPassword
                    ? "Use the temporary password sent in your Google registration email to create your private password."
                    : "Use mobile OTP verification to choose a new password."}
                </p>
              </div>
              <Link
                href={recruiter?.user?.authProvider === "google" && !recruiter?.user?.hasLocalPassword ? "/create-password" : "/forgot-password"}
                className="inline-flex h-11 items-center justify-center rounded-md border border-[#F97316] px-4 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
              >
                {recruiter?.user?.authProvider === "google" && !recruiter?.user?.hasLocalPassword ? "Create password" : "Reset password"}
              </Link>
            </div>
          </section>

          <section className="rounded-lg border border-red-200 bg-red-50/40">
            <div className="flex items-center gap-3 border-b border-red-100 px-6 py-4">
              <Trash2 className="text-red-600" size={20} />
              <h2 className="text-lg font-semibold text-red-900">Danger zone</h2>
            </div>
            <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-gray-900">Delete recruiter account</p>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600">
                  Your account will become private immediately and will be permanently erased or anonymized after 30 days. Signing in during the recovery period cancels the request. If this workspace has other active members, transfer company ownership first.
                </p>
              </div>
              <button
                type="button"
                onClick={scheduleAccountDeletion}
                disabled={schedulingDeletion}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-red-300 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                {schedulingDeletion ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                {schedulingDeletion ? "Scheduling..." : "Delete account"}
              </button>
            </div>
          </section>

          <div className="flex justify-end">
            <button type="button" onClick={saveProfile} disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {saving ? "Saving..." : onboardingMode ? "Complete setup" : "Save company details"}
            </button>
          </div>
        </main>

        <aside className="space-y-6">
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-green-600" size={22} />
              <h2 className="text-lg font-semibold text-gray-900">
                Account Status
              </h2>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Email</span>
                <span className={`font-medium ${recruiter?.user?.emailOtpVerified ? "text-green-600" : "text-amber-600"}`}>{recruiter?.user?.emailOtpVerified ? "Verified by email OTP" : "Pending email OTP"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Company</span>
                <span className={`font-medium capitalize ${verificationStatus === "verified" ? "text-green-600" : verificationStatus === "rejected" ? "text-red-600" : "text-amber-600"}`}>{verificationStatus.replaceAll("_", " ")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Plan</span>
                <span className="font-medium text-gray-900">{recruiter?.plan?.name || "Free"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Profile completion</span>
                <span className="font-medium text-gray-900">{recruiter?.profileCompletion || 0}%</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <Mail className="text-[#F97316]" size={22} />
              <h2 className="text-lg font-semibold text-gray-900">
                Support
              </h2>
            </div>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Need help with your recruiter account or company verification?
            </p>

            <Link href="/support" className="mt-4 flex w-full items-center justify-center rounded-md border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]">
              Contact support
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
