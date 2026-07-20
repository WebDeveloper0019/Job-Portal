"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2, Lock, Mail, Save, ShieldCheck, Trash2, Upload, UserCog } from "lucide-react";
import { apiFetch, clearClientSession } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import EmailVerificationControl from "@/components/auth/EmailVerificationControl";

const emptyForm = {
  contactName: "",
  companyName: "",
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
  const [form, setForm] = useState(emptyForm);
  const [recruiter, setRecruiter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [deletingLogo, setDeletingLogo] = useState(false);
  const [schedulingDeletion, setSchedulingDeletion] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateNested = (group, field, value) => setForm((current) => ({
    ...current,
    [group]: { ...current[group], [field]: value },
  }));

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
      setMessage(result.message || "Company logo uploaded successfully.");
    } catch (requestError) {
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

    if (form.website.trim() && !form.website.trim().startsWith("https://")) {
      setError("Company website must start with https://");
      return;
    }
    if (form.socialLinks.instagram.trim() && !/^https:\/\/(www\.)?instagram\.com\//i.test(form.socialLinks.instagram.trim())) {
      setError("Enter a valid HTTPS company Instagram link.");
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch("/recruiter/profile", {
        method: "PATCH",
        body: JSON.stringify({
          companyName: form.companyName.trim(),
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
    } catch (requestError) {
      setError(requestError.message || "Unable to save recruiter settings.");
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
    <div className="min-w-0 space-y-6 overflow-x-hidden">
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
                    className="grid h-20 w-20 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white bg-cover bg-center text-xl font-black text-orange-600"
                    style={recruiter?.companyLogo?.url ? { backgroundImage: `url(${recruiter.companyLogo.url})` } : undefined}
                  >
                    {!recruiter?.companyLogo?.url ? (form.companyName || "C").charAt(0).toUpperCase() : null}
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
                  Contact name
                </label>
                <input
                  type="text"
                  value={form.contactName}
                  onChange={(event) => updateField("contactName", event.target.value)}
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Company name
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(event) => updateField("companyName", event.target.value)}
                  disabled={gstDetailsLocked}
                  className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316] disabled:bg-gray-50 disabled:text-gray-500"
                />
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
                <label className="text-sm font-medium text-gray-700">Recruiter designation</label>
                <input value={form.designation} onChange={(event) => updateField("designation", event.target.value)} className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Company website</label>
                <input type="url" value={form.website} onChange={(event) => updateField("website", event.target.value)} placeholder="https://company.com" className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
              </div>

              {["linkedin", "instagram", "facebook", "twitter"].map((network) => (
                <div key={network}>
                  <label className="text-sm font-medium capitalize text-gray-700">{network === "twitter" ? "X / Twitter" : network}{network === "instagram" ? " *" : ""}</label>
                  <input type="url" value={form.socialLinks[network]} onChange={(event) => updateNested("socialLinks", network, event.target.value)} placeholder={`https://${network === "twitter" ? "x" : network}.com/company`} className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
                </div>
              ))}

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700">Company description</label>
                <textarea
                  value={form.description}
                  onChange={(event) => updateField("description", event.target.value)}
                  rows={5}
                  maxLength={2000}
                  placeholder="Tell candidates about your company, workplace, services, and culture."
                  className="mt-2 w-full rounded-md border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#F97316]"
                />
                <p className="mt-1 text-right text-xs text-gray-400">{form.description.length}/2000</p>
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700">Company address</label>
                <input value={form.address.line1} onChange={(event) => updateNested("address", "line1", event.target.value)} className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
              </div>

              {["city", "state", "country", "pincode"].map((field) => (
                <div key={field}>
                  <label className="text-sm font-medium capitalize text-gray-700">{field}</label>
                  <input value={form.address[field]} onChange={(event) => updateNested("address", field, event.target.value)} className="mt-2 h-11 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-[#F97316]" />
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
                <p className="font-medium text-gray-900">Reset account password</p>
                <p className="mt-1 text-sm text-gray-500">Use the secure email verification flow to choose a new password.</p>
              </div>
              <Link href="/forgot-password" className="inline-flex h-11 items-center justify-center rounded-md border border-[#F97316] px-4 text-sm font-semibold text-[#F97316] hover:bg-orange-50">
                Reset password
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
              {saving ? "Saving..." : "Save company details"}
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

            <Link href="/contact" className="mt-4 flex w-full items-center justify-center rounded-md border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-[#F97316]">
              Contact support
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
