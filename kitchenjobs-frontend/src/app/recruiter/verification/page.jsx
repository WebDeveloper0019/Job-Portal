"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileText,
  FileUp,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { useAppSelector } from "@/redux/hooks";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const initialForm = {
  verificationMethod: "manual",
  companyName: "",
  companyLegalName: "",
  registrationNumber: "",
  designation: "",
  website: "",
  socialLinks: {
    linkedin: "",
    instagram: "",
    facebook: "",
    twitter: "",
  },
  address: {
    line1: "",
    line2: "",
    city: "",
    state: "",
    country: "India",
    countryCode: "IN",
    pincode: "",
  },
};

const verificationDocumentSlots = [
  {
    key: "registration",
    title: "GST / Company registration proof",
    description: "Optional: upload a GST certificate, CIN, shop registration, FSSAI, or company registration certificate if available.",
  },
  {
    key: "license",
    title: "Trade / FSSAI / Shop license",
    description: "Upload trade license, FSSAI license, shop establishment certificate, or local business license.",
  },
  {
    key: "authorization",
    title: "Authorization letter / employee ID",
    description: "Use this if you are submitting verification on behalf of the company.",
  },
  {
    key: "address_proof",
    title: "Business address proof",
    description: "Upload utility bill, rent agreement, property tax, or registered office address proof.",
    required: true,
  },
  {
    key: "other",
    title: "Other supporting document",
    description: "Upload any other proof that helps verify your company profile.",
  },
];

const documentTypeLabels = {
  registration: "GST / Registration",
  license: "License",
  authorization: "Authorization",
  address_proof: "Address proof",
  other: "Other proof",
};
const emptyDocuments = [];

const getDocumentTypeLabel = (type) => documentTypeLabels[type] || documentTypeLabels.other;
const statusConfig = {
  not_started: {
    label: "Not started",
    badge: "bg-gray-100 text-gray-700",
    tone: "text-gray-700",
    icon: Clock3,
  },
  pending: {
    label: "Under review",
    badge: "bg-amber-50 text-amber-700",
    tone: "text-amber-700",
    icon: Clock3,
  },
  verified: {
    label: "Verified",
    badge: "bg-emerald-50 text-emerald-700",
    tone: "text-emerald-700",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    badge: "bg-red-50 text-red-700",
    tone: "text-red-700",
    icon: XCircle,
  },
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
};

const formatBytes = (bytes = 0) => {
  const size = Number(bytes || 0);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const normalizeVerification = (verification = {}) => ({
  ...initialForm,
  ...verification,
  address: {
    ...initialForm.address,
    ...(verification.address || {}),
  },
  socialLinks: {
    ...initialForm.socialLinks,
    ...(verification.socialLinks || {}),
  },
  documents: verification.documents || [],
  status: verification.status || "not_started",
});

function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.not_started;
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black ${config.badge}`}>
      <config.icon size={16} />
      {config.label}
    </span>
  );
}
function InputField({ fieldName, label, value, onChange, placeholder, type = "text", required = false, disabled = false, error = "" }) {
  return (
    <label className="block" data-field={fieldName}>
      <span className="text-sm font-bold text-[#1F2937]">
        {label} {required ? <span className="text-[#F97316]">*</span> : null}
      </span>
      <input
        type={type}
        name={fieldName}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={`mt-2 h-12 w-full rounded-2xl border bg-white px-4 text-sm text-[#111827] outline-none transition focus:ring-4 disabled:bg-gray-50 disabled:text-gray-500 ${error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-orange-100 focus:border-[#F97316] focus:ring-orange-100"}`}
      />
      {error ? <span className="mt-1.5 block text-xs font-semibold text-red-600">{error}</span> : null}
    </label>
  );
}

function InfoCard({ icon: Icon, title, text, tone = "orange" }) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "amber"
        ? "bg-amber-50 text-amber-700"
        : "bg-orange-50 text-[#F97316]";

  return (
    <div className="rounded-[26px] border border-orange-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className={`grid h-12 w-12 place-items-center rounded-2xl ${toneClass}`}>
        <Icon size={22} />
      </div>
      <h3 className="mt-4 font-black text-[#111827]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-gray-500">{text}</p>
    </div>
  );
}

export default function RecruiterVerificationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const onboardingMode = searchParams.get("onboarding") === "1";
  const { user } = useAppSelector((state) => state.auth);
  const [verification, setVerification] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingGstin, setVerifyingGstin] = useState(false);
  const [uploadingType, setUploadingType] = useState("");
  const [deletingDocId, setDeletingDocId] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [previewDocument, setPreviewDocument] = useState(null);
  const errorRef = useRef(null);
  const formRef = useRef(null);

  const focusFirstInvalidField = (errors) => {
    const firstField = Object.keys(errors).find((field) => errors[field]);
    if (!firstField) return;

    window.setTimeout(() => {
      const fieldContainer = formRef.current?.querySelector(`[data-field="${firstField}"]`);
      if (!fieldContainer) return;
      fieldContainer.scrollIntoView({ behavior: "smooth", block: "center" });
      const control = fieldContainer.querySelector?.(
        "input:not([type='hidden']):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])"
      );
      (control || fieldContainer).focus?.({ preventScroll: true });
    }, 0);
  };

  const status = verification?.status || "not_started";
  const isVerified = status === "verified";
  const canEditVerification = !isVerified || Boolean(verification?.updateAllowed);
  const documents = verification?.documents || emptyDocuments;
  const gstLookup = verification?.gstLookup;
  const normalizedFormGstin = form.registrationNumber
    .replace(/\s+/g, "")
    .toUpperCase();
  const isGstVerified = Boolean(
    gstLookup?.verifiedAt &&
      gstLookup?.gstin === normalizedFormGstin &&
      String(gstLookup?.status).toLowerCase() === "active"
  );

  const loadVerification = useCallback(async ({ showLoading = true, preserveDraft = false } = {}) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/recruiter/verification");
      const result = await readApiJson(response, "Unable to load verification details.");
      const nextVerification = normalizeVerification(result.data?.verification || {});
      const recruiterProfile = result.data?.recruiter || {};
      setVerification(nextVerification);
      if (!preserveDraft) setForm({
        verificationMethod:
          nextVerification.verificationMethod ||
          (nextVerification.gstLookup?.verifiedAt ? "gstin" : "manual"),
        companyName:
          nextVerification.companyName ||
          nextVerification.gstLookup?.tradeName ||
          nextVerification.gstLookup?.legalName ||
          "",
        companyLegalName: nextVerification.companyLegalName || "",
        registrationNumber: nextVerification.registrationNumber || "",
        designation: nextVerification.designation || "",
        website: nextVerification.website || recruiterProfile.website || "",
        socialLinks: {
          ...initialForm.socialLinks,
          ...(recruiterProfile.socialLinks || {}),
          ...(nextVerification.socialLinks || {}),
        },
        address: {
          ...initialForm.address,
          ...(nextVerification.address || {}),
        },
      });
    } catch (requestError) {
      setError(requestError.message || "Unable to load verification details.");
      setVerification(null);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadVerification, 0);
    return () => window.clearTimeout(timer);
  }, [loadVerification]);

  useEffect(() => {
    if (!error || loading) return undefined;

    const frame = window.requestAnimationFrame(() => {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      errorRef.current?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [error, loading]);

  const hasRegistrationProof = useMemo(
    () => documents.some((document) => (document.documentType || "other") === "registration"),
    [documents]
  );
  const hasAddressProof = useMemo(
    () => documents.some((document) => (document.documentType || "other") === "address_proof"),
    [documents]
  );
  const hasSocialLink = useMemo(
    () => Object.values(form.socialLinks).some((value) => value.trim()),
    [form.socialLinks]
  );

  const companyDetailsComplete = useMemo(
    () => Boolean(
      form.companyName.trim() &&
        form.companyLegalName.trim() &&
        (form.verificationMethod !== "gstin" || form.registrationNumber.trim()) &&
        form.designation.trim() &&
        form.address.line1.trim() &&
        form.address.city.trim() &&
        form.address.state.trim() &&
        form.address.country.trim() &&
        form.address.countryCode.trim()
    ),
    [form]
  );

  const trustScore = useMemo(() => {
    let score = 0;
    if (user?.email) score += 15;
    if (user?.isPhoneVerified || user?.phone) score += 15;
    if (form.companyLegalName.trim()) score += 15;
    if (form.registrationNumber.trim()) score += 15;
    if (form.designation.trim()) score += 10;
    if (
      form.address.city.trim() &&
      form.address.state.trim() &&
      form.address.country.trim() &&
      form.address.countryCode.trim()
    ) score += 15;
    if (hasAddressProof) score += 10;
    if (hasRegistrationProof) score += 5;
    if (hasSocialLink) score += 5;
    return Math.min(100, score);
  }, [form, hasAddressProof, hasRegistrationProof, hasSocialLink, user]);

  const checklist = useMemo(
    () => [
      {
        title: "Email connected",
        description: user?.email || "Sign in with your official work email.",
        done: Boolean(user?.email),
        icon: Mail,
      },
      {
        title: "Phone connected",
        description: user?.phone ? `Mobile ending ${String(user.phone).slice(-4)}` : "Add and verify recruiter contact number.",
        done: Boolean(user?.isPhoneVerified || user?.phone),
        icon: Phone,
      },
      ...(form.verificationMethod === "gstin"
        ? [
            {
              title: "Live GSTIN verification",
              description: isGstVerified
                ? `${gstLookup.legalName} · ${gstLookup.status}`
                : "Verify the GSTIN against live GST registration data.",
              done: isGstVerified,
              icon: BadgeCheck,
            },
          ]
        : []),
      {
        title: "Company details",
        description: "Company name, legal name, designation and complete business address are required.",
        done: companyDetailsComplete,
        icon: Building2,
      },
      {
        title: "Address proof uploaded",
        description: "Business address proof is required. GST or registration proof is optional.",
        done: hasAddressProof,
        icon: FileText,
      },
      {
        title: "Social profile added",
        description: "Add at least one official social-media profile.",
        done: hasSocialLink,
        icon: BadgeCheck,
      },
    ],
    [companyDetailsComplete, form.verificationMethod, gstLookup, hasAddressProof, hasSocialLink, isGstVerified, user]
  );
  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  const updateAddress = (field, value) => {
    setForm((current) => ({
      ...current,
      address: { ...current.address, [field]: value },
    }));
    setFieldErrors((current) => ({ ...current, [`address.${field}`]: "" }));
  };

  const updateSocialLink = (field, value) => {
    setForm((current) => ({
      ...current,
      socialLinks: { ...current.socialLinks, [field]: value },
    }));
    setFieldErrors((current) => ({
      ...current,
      socialLinks: "",
      [`socialLinks.${field}`]: "",
    }));
  };

  const validateForm = () => {
    const errors = {};
    if (!form.companyName.trim()) errors.companyName = "Enter company name.";
    if (!form.companyLegalName.trim()) errors.companyLegalName = "Enter registered legal name.";
    if (form.verificationMethod === "gstin" && !form.registrationNumber.trim()) {
      errors.registrationNumber = "Enter GSTIN or choose the small-business/manual option.";
    }
    if (!form.designation.trim()) errors.designation = "Enter your recruiter designation.";
    if (form.website.trim() && !/^https:\/\//i.test(form.website.trim())) {
      errors.website = "Company website must start with https://";
    }
    const socialHostRules = {
      linkedin: /^(https:\/\/)(www\.)?linkedin\.com\//i,
      instagram: /^(https:\/\/)(www\.)?instagram\.com\//i,
      facebook: /^(https:\/\/)(www\.)?facebook\.com\//i,
      twitter: /^(https:\/\/)(www\.)?(x\.com|twitter\.com)\//i,
    };
    if (!Object.values(form.socialLinks).some((value) => value.trim())) {
      errors.socialLinks = "Add at least one official social-media profile.";
    }
    for (const [network, value] of Object.entries(form.socialLinks)) {
      if (value.trim() && !socialHostRules[network].test(value.trim())) {
        errors[`socialLinks.${network}`] = `Enter a valid HTTPS ${network === "twitter" ? "X / Twitter" : network} link.`;
      }
    }
    if (!form.address.line1.trim()) errors["address.line1"] = "Enter the complete business address.";
    if (!form.address.city.trim()) errors["address.city"] = "Enter company city.";
    if (!form.address.state.trim()) errors["address.state"] = "Enter company state.";
    if (!form.address.country.trim()) errors["address.country"] = "Enter company country.";
    if (!form.address.countryCode.trim()) errors["address.countryCode"] = "Enter company country code.";
    if (form.verificationMethod === "gstin" && !isGstVerified) {
      errors.registrationNumber = "Verify this GSTIN with the live GST service first.";
    }
    if (!hasAddressProof) errors.addressProof = "Upload a business address proof before submitting.";
    return errors;
  };

  const verifyGstin = async () => {
    if (verifyingGstin || !canEditVerification) return;
    const gstin = normalizedFormGstin;

    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
      setFieldErrors((current) => ({
        ...current,
        registrationNumber: "Enter a valid 15-character GSTIN.",
      }));
      return;
    }

    setVerifyingGstin(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch("/recruiter/verification/gstin", {
        method: "POST",
        body: JSON.stringify({ gstin }),
        timeoutMs: 20000,
      });
      const result = await readApiJson(response, "Unable to verify GSTIN.");
      const nextVerification = normalizeVerification(
        result.data?.verification || {}
      );
      setVerification(nextVerification);
      setFieldErrors((current) => ({ ...current, registrationNumber: "" }));
      setForm((current) => ({
        ...current,
        verificationMethod: "gstin",
        companyName:
          nextVerification.companyName ||
          nextVerification.gstLookup?.tradeName ||
          nextVerification.gstLookup?.legalName ||
          "",
        companyLegalName: nextVerification.companyLegalName || "",
        registrationNumber: nextVerification.registrationNumber || gstin,
        address: {
          ...current.address,
          ...(nextVerification.address || {}),
        },
      }));
      setMessage(result.message || "GSTIN verified successfully.");
    } catch (requestError) {
      setFieldErrors((current) => ({
        ...current,
        registrationNumber: requestError.message || "Unable to verify GSTIN.",
      }));
    } finally {
      setVerifyingGstin(false);
    }
  };
  const uploadDocument = async (file, documentType = "other") => {
    if (!file || uploadingType) return;
    setError("");
    setMessage("");

    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setFieldErrors((current) => ({ ...current, [`document.${documentType}`]: "Upload PDF, JPG, PNG, or WEBP document only." }));
      return;
    }
    if (file.size > 1024 * 1024) {
      setFieldErrors((current) => ({ ...current, [`document.${documentType}`]: "Document must be 1MB or smaller." }));
      return;
    }

    const uploadData = new FormData();
    uploadData.append("document", file);
    uploadData.append("documentType", documentType);

    setUploadingType(documentType);
    try {
      const response = await apiFetch("/recruiter/verification/documents", {
        method: "POST",
        body: uploadData,
        timeoutMs: 30000,
      });
      const result = await readApiJson(response, "Unable to upload document.");
      setFieldErrors((current) => ({
        ...current,
        [`document.${documentType}`]: "",
        ...(documentType === "address_proof" ? { addressProof: "" } : {}),
      }));
      setMessage(result.message || `${getDocumentTypeLabel(documentType)} uploaded successfully.`);
      await loadVerification({ showLoading: false, preserveDraft: true });
    } catch (requestError) {
      setFieldErrors((current) => ({ ...current, [`document.${documentType}`]: requestError.message || "Unable to upload document." }));
    } finally {
      setUploadingType("");
    }
  };
  const deleteDocument = async (document) => {
    const documentId = document?._id || document?.id;
    if (!documentId || deletingDocId) return;
    const confirmed = window.confirm("Remove this verification document?");
    if (!confirmed) return;

    setDeletingDocId(documentId);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/recruiter/verification/documents/${documentId}`, {
        method: "DELETE",
      });
      const result = await readApiJson(response, "Unable to remove document.");
      setMessage(result.message || "Document removed successfully.");
      await loadVerification({ showLoading: false, preserveDraft: true });
    } catch (requestError) {
      setError(requestError.message || "Unable to remove document.");
    } finally {
      setDeletingDocId("");
    }
  };

  const submitVerification = async () => {
    if (submitting) return;
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      setError("");
      focusFirstInvalidField(validationErrors);
      return;
    }

    setSubmitting(true);
    setError("");
    setFieldErrors({});
    setMessage("");
    try {
      const response = await apiFetch("/recruiter/verification/submit", {
        method: "POST",
        body: JSON.stringify({
          verificationMethod: form.verificationMethod,
          companyName: form.companyName.trim(),
          companyLegalName: form.companyLegalName.trim(),
          registrationNumber: form.registrationNumber.trim(),
          designation: form.designation.trim(),
          website: form.website.trim(),
          socialLinks: Object.fromEntries(
            Object.entries(form.socialLinks).map(([key, value]) => [key, value.trim()])
          ),
          address: {
            line1: form.address.line1.trim(),
            line2: form.address.line2.trim(),
            city: form.address.city.trim(),
            state: form.address.state.trim(),
            country: form.address.country.trim() || "India",
            countryCode: form.address.countryCode.trim().toUpperCase() || "IN",
            pincode: form.address.pincode.trim(),
          },
        }),
      });
      const result = await readApiJson(response, "Unable to submit verification.");
      setMessage(result.message || "Verification submitted successfully.");
      await loadVerification({ showLoading: false });
      if (onboardingMode) router.replace("/recruiter/onboarding");
    } catch (requestError) {
      if (Object.keys(requestError.fieldErrors || {}).length) {
        setFieldErrors(requestError.fieldErrors);
        focusFirstInvalidField(requestError.fieldErrors);
      } else {
        setError(requestError.message || "Unable to submit verification.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[420px] place-items-center rounded-[28px] border border-orange-100 bg-white shadow-sm">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#F97316]" />
          <p className="mt-3 text-sm font-bold text-gray-600">Loading verification...</p>
        </div>
      </div>
    );
  }

  const StatusIcon = (statusConfig[status] || statusConfig.not_started).icon;

  return (
    <div ref={formRef} className="min-w-0 space-y-6 overflow-x-hidden">
      {onboardingMode ? (
        <div className="rounded-xl border border-orange-200 bg-orange-50 px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-wider text-orange-600">Recruiter setup · Step 2 of 3</p>
          <p className="mt-1 font-semibold text-gray-900">Submit verification first. We will take you directly to your required company profile next.</p>
        </div>
      ) : null}
      <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.18em] text-[#F97316]">Recruiter Verification</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-[#111827]">Build trust before you hire</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
              Submit your company details and proof documents. Verified companies get better candidate trust and smoother hiring approvals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={status} />
            <button
              type="button"
              onClick={() => loadVerification({ showLoading: true })}
              className="inline-flex h-11 items-center gap-2 rounded-2xl border border-orange-100 bg-white px-4 text-sm font-black text-[#F97316] transition hover:bg-orange-50"
            >
              <RotateCcw size={16} /> Refresh
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700 outline-none focus:ring-4 focus:ring-red-100"
        >
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
          {message}
        </div>
      ) : null}
      {status === "rejected" && verification?.rejectionReason ? (
        <div className="rounded-2xl border border-red-100 bg-white p-5 text-sm text-red-700 shadow-sm">
          <div className="flex gap-3">
            <XCircle className="mt-0.5 shrink-0" size={20} />
            <div>
              <p className="font-black">Verification was rejected</p>
              <p className="mt-1 leading-6">{verification.rejectionReason}</p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
        <main className="space-y-6">
          <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm lg:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#111827]">Verification checklist</h2>
                <p className="mt-1 text-sm text-gray-500">Complete all items before submitting for admin review.</p>
              </div>
              <ShieldCheck className="text-[#F97316]" size={24} />
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {checklist.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="flex items-start gap-4 rounded-2xl border border-orange-50 bg-[#FFFCFA] p-4">
                    <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${step.done ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-[#F97316]"}`}>
                      <Icon size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-black text-[#111827]">{step.title}</h3>
                        {step.done ? <CheckCircle2 className="shrink-0 text-emerald-600" size={18} /> : <Clock3 className="shrink-0 text-amber-600" size={18} />}
                      </div>
                      <p className="mt-1 text-sm leading-6 text-gray-500">{step.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm lg:p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#111827]">Company details</h2>
                <p className="mt-1 text-sm text-gray-500">Use legal details exactly as shown on your document.</p>
              </div>
              <Building2 className="text-[#F97316]" size={24} />
            </div>

            <label className="mb-5 block max-w-md">
              <span className="text-sm font-bold text-[#1F2937]">Verification method</span>
              <select
                value={form.verificationMethod}
                onChange={(event) =>
                  updateField("verificationMethod", event.target.value)
                }
                disabled={!canEditVerification}
                className="mt-2 h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-800 outline-none focus:border-[#F97316] focus:ring-4 focus:ring-orange-100 disabled:bg-gray-50"
              >
                <option value="gstin">Live GSTIN verification (India)</option>
                <option value="manual">Small business / manual verification (GST optional)</option>
              </select>
            </label>

            {form.verificationMethod === "gstin" ? (
              <div className="mb-5 rounded-[24px] border border-gray-200 bg-gray-50/60 p-4 lg:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
                <label data-field="registrationNumber" className="block flex-1">
                  <span className="text-sm font-bold text-[#1F2937]">
                    GSTIN <span className="text-[#F97316]">*</span>
                  </span>
                  <input
                    name="registrationNumber"
                    value={form.registrationNumber}
                    onChange={(event) =>
                      updateField(
                        "registrationNumber",
                        event.target.value.replace(/\s+/g, "").toUpperCase()
                      )
                    }
                    placeholder="27AAAAA0000A1Z5"
                    maxLength={15}
                    disabled={!canEditVerification || isGstVerified}
                    aria-invalid={Boolean(fieldErrors.registrationNumber)}
                    className={`mt-2 h-12 w-full rounded-2xl border bg-white px-4 text-sm font-bold uppercase tracking-wide text-[#111827] outline-none transition focus:ring-4 disabled:bg-gray-50 disabled:text-gray-500 ${fieldErrors.registrationNumber ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-orange-100 focus:border-[#F97316] focus:ring-orange-100"}`}
                  />
                  {fieldErrors.registrationNumber ? <span className="mt-1.5 block text-xs font-semibold text-red-600">{fieldErrors.registrationNumber}</span> : null}
                </label>
                <button
                  type="button"
                  onClick={verifyGstin}
                  disabled={verifyingGstin || !canEditVerification || isGstVerified}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#F97316] px-5 text-sm font-black text-white shadow-lg shadow-orange-100 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {verifyingGstin ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <BadgeCheck size={18} />
                  )}
                  {verifyingGstin
                    ? "Checking live GST data..."
                    : isGstVerified
                      ? "GSTIN verified"
                      : "Verify GSTIN"}
                </button>
              </div>
              <p className="mt-3 text-xs font-semibold leading-5 text-gray-500">
                Enter your GSTIN and we&apos;ll fill in your company details for you.
              </p>

              {isGstVerified ? (
                <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <p><span className="font-bold text-gray-900">Registered legal name:</span> {gstLookup.legalName}</p>
                    <p><span className="font-bold text-gray-900">Company / trade name:</span> {gstLookup.tradeName || gstLookup.legalName}</p>
                    <p><span className="font-bold text-gray-900">Status:</span> {gstLookup.status}</p>
                    <p><span className="font-bold text-gray-900">PAN:</span> {gstLookup.pan || "-"}</p>
                    <p><span className="font-bold text-gray-900">Entity type:</span> {gstLookup.constitution || gstLookup.taxpayerType || "-"}</p>
                    <p><span className="font-bold text-gray-900">Registered:</span> {gstLookup.registrationDate || "-"}</p>
                  </div>
                  {canEditVerification ? (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          registrationNumber: "",
                          companyName: "",
                          companyLegalName: "",
                          address: {
                            ...current.address,
                            line1: "",
                            state: "",
                            pincode: "",
                          },
                        }))
                      }
                      className="mt-4 text-xs font-bold text-gray-700 underline underline-offset-4 hover:text-gray-950"
                    >
                      Use a different GSTIN
                    </button>
                  ) : null}
                </div>
              ) : null}
              </div>
            ) : (
              <div className="mb-5 max-w-xl">
                <InputField
                  fieldName="registrationNumber"
                  label="GST / company registration number (optional)"
                  value={form.registrationNumber}
                  onChange={(value) => updateField("registrationNumber", value)}
                  placeholder="CIN, trade licence, FSSAI or local registration number"
                  disabled={!canEditVerification}
                  error={fieldErrors.registrationNumber}
                />
                <p className="mt-2 text-xs leading-5 text-gray-500">
                  Small shops without GST can leave this empty. Business address proof is still required.
                </p>
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              <InputField fieldName="companyName" label="Company name (trade name)" required error={fieldErrors.companyName} value={form.companyName} onChange={(value) => updateField("companyName", value)} placeholder={form.verificationMethod === "gstin" ? "Filled after GSTIN verification" : "Name customers know your business by"} disabled={!canEditVerification || (form.verificationMethod === "gstin" && isGstVerified)} />
              <InputField fieldName="companyLegalName" label={form.verificationMethod === "gstin" ? "Registered legal name" : "Legal / owner business name"} required error={fieldErrors.companyLegalName} value={form.companyLegalName} onChange={(value) => updateField("companyLegalName", value)} placeholder={form.verificationMethod === "gstin" ? "Filled after GSTIN verification" : "Use the owner or business trade name if not incorporated"} disabled={!canEditVerification || (form.verificationMethod === "gstin" && isGstVerified)} />
              <InputField fieldName="designation" label="Recruiter designation" required error={fieldErrors.designation} value={form.designation} onChange={(value) => updateField("designation", value)} placeholder="HR Manager / Owner / Hiring Manager" disabled={!canEditVerification} />
              <InputField fieldName="website" label="Company website (optional)" type="url" error={fieldErrors.website} value={form.website} onChange={(value) => updateField("website", value)} placeholder="https://company.com" disabled={!canEditVerification} />
              <InputField fieldName="address.line1" label="Registered address" required error={fieldErrors["address.line1"]} value={form.address.line1} onChange={(value) => updateAddress("line1", value)} placeholder={form.verificationMethod === "gstin" ? "Fetched after GSTIN verification" : "Complete shop or business address"} disabled={!canEditVerification || (form.verificationMethod === "gstin" && isGstVerified)} />
              <InputField fieldName="address.line2" label="Address line 2" value={form.address.line2} onChange={(value) => updateAddress("line2", value)} placeholder="Area / landmark" disabled={!canEditVerification} />
              <InputField fieldName="address.city" label="City" required error={fieldErrors["address.city"]} value={form.address.city} onChange={(value) => updateAddress("city", value)} placeholder="Delhi" disabled={!canEditVerification} />
              <InputField fieldName="address.state" label="State" required error={fieldErrors["address.state"]} value={form.address.state} onChange={(value) => updateAddress("state", value)} placeholder="Delhi" disabled={!canEditVerification || (form.verificationMethod === "gstin" && isGstVerified)} />
              <InputField fieldName="address.country" label="Country" required error={fieldErrors["address.country"]} value={form.address.country} onChange={(value) => updateAddress("country", value)} placeholder="India" disabled={!canEditVerification || (form.verificationMethod === "gstin" && isGstVerified)} />
              <InputField fieldName="address.countryCode" label="Country code" required error={fieldErrors["address.countryCode"]} value={form.address.countryCode} onChange={(value) => updateAddress("countryCode", value.toUpperCase())} placeholder="IN" disabled={!canEditVerification || (form.verificationMethod === "gstin" && isGstVerified)} />
              <InputField fieldName="address.pincode" label="Pincode" value={form.address.pincode} onChange={(value) => updateAddress("pincode", value)} placeholder="110051" disabled={!canEditVerification || (form.verificationMethod === "gstin" && isGstVerified)} />
            </div>

            <div data-field="socialLinks" tabIndex={-1} className="mt-6 border-t border-gray-100 pt-6 outline-none">
              <h3 className="text-base font-black text-[#111827]">
                Company social media <span className="text-[#F97316]">*</span>
              </h3>
              <p className="mt-1 text-xs leading-5 text-gray-500">
                Add at least one official profile. These links help verify small businesses without GST.
              </p>
              {fieldErrors.socialLinks ? <p className="mt-2 text-xs font-semibold text-red-600">{fieldErrors.socialLinks}</p> : null}
              <div className="mt-4 grid gap-5 md:grid-cols-2">
                <InputField fieldName="socialLinks.linkedin" label="LinkedIn" type="url" error={fieldErrors["socialLinks.linkedin"]} value={form.socialLinks.linkedin} onChange={(value) => updateSocialLink("linkedin", value)} placeholder="https://linkedin.com/company/your-company" disabled={!canEditVerification} />
                <InputField fieldName="socialLinks.instagram" label="Instagram" type="url" error={fieldErrors["socialLinks.instagram"]} value={form.socialLinks.instagram} onChange={(value) => updateSocialLink("instagram", value)} placeholder="https://instagram.com/your-company" disabled={!canEditVerification} />
                <InputField fieldName="socialLinks.facebook" label="Facebook" type="url" error={fieldErrors["socialLinks.facebook"]} value={form.socialLinks.facebook} onChange={(value) => updateSocialLink("facebook", value)} placeholder="https://facebook.com/your-company" disabled={!canEditVerification} />
                <InputField fieldName="socialLinks.twitter" label="X / Twitter" type="url" error={fieldErrors["socialLinks.twitter"]} value={form.socialLinks.twitter} onChange={(value) => updateSocialLink("twitter", value)} placeholder="https://x.com/your-company" disabled={!canEditVerification} />
              </div>
            </div>
          </section>

          <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm lg:p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#111827]">Company documents</h2>
                <p className="mt-1 text-sm text-gray-500">Upload each proof in its own section so admin can verify quickly.</p>
              </div>
              <FileUp className="text-[#F97316]" size={24} />
            </div>

            {isVerified && !canEditVerification ? (
              <div className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
                Your company is verified. Contact support if you need to update legal documents.
              </div>
            ) : null}
            {isVerified && canEditVerification ? (
              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-800">
                KitchenJobs has enabled verification updates. Replace or add documents, update the allowed details, and resubmit for review.
              </div>
            ) : null}

            <div className="grid gap-4">
              {verificationDocumentSlots.map((slot) => {
                const slotDocuments = documents.filter((document) => (document.documentType || "other") === slot.key);
                const isUploadingSlot = uploadingType === slot.key;

                return (
                  <div
                    key={slot.key}
                    data-field={slot.key === "address_proof" ? "addressProof" : `document.${slot.key}`}
                    tabIndex={-1}
                    className="rounded-[24px] border border-orange-100 bg-white p-4 shadow-sm outline-none"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex min-w-0 gap-3">
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
                          <FileText size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-black text-[#111827]">{slot.title}</h3>
                            {slot.required ? (
                              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-[#F97316]">Required</span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm leading-6 text-gray-500">{slot.description}</p>
                          <p className="mt-1 text-xs font-semibold text-gray-400">PDF, JPG, PNG or WEBP up to 1MB</p>
                          {fieldErrors[`document.${slot.key}`] ? (
                            <p className="mt-2 text-xs font-semibold text-red-600">{fieldErrors[`document.${slot.key}`]}</p>
                          ) : null}
                          {slot.key === "address_proof" && fieldErrors.addressProof ? (
                            <p className="mt-2 text-xs font-semibold text-red-600">{fieldErrors.addressProof}</p>
                          ) : null}
                        </div>
                      </div>

                      {canEditVerification ? (
                        <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-orange-100 bg-orange-50 px-4 text-sm font-black text-[#F97316] transition hover:bg-orange-100 disabled:opacity-60">
                          {isUploadingSlot ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
                          {isUploadingSlot ? "Uploading..." : slotDocuments.length ? "Upload another" : "Upload"}
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={Boolean(uploadingType)}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              event.target.value = "";
                              uploadDocument(file, slot.key);
                            }}
                          />
                        </label>
                      ) : null}
                    </div>

                    <div className="mt-4 space-y-3">
                      {slotDocuments.length === 0 ? (
                        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-500">
                          No {slot.title.toLowerCase()} uploaded yet.
                        </div>
                      ) : (
                        slotDocuments.map((document) => {
                          const documentId = document._id || document.id || document.key || document.originalName;
                          return (
                            <div key={documentId} className="flex flex-col gap-4 rounded-2xl border border-orange-100 bg-orange-50/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex min-w-0 gap-3">
                                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#F97316]">
                                  <FileText size={18} />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-black text-[#111827]">{document.originalName || "Company document"}</p>
                                  <p className="mt-1 text-xs text-gray-500">
                                    {getDocumentTypeLabel(document.documentType)} · {document.fileType || "Document"} · {formatBytes(document.size)} · {formatDate(document.uploadedAt)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {document.signedUrl ? (
                                  <button type="button" onClick={() => setPreviewDocument(document)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-orange-100 bg-white px-4 text-sm font-black text-[#F97316] hover:bg-orange-50">
                                    <ExternalLink size={15} /> View
                                  </button>
                                ) : null}
                                {canEditVerification ? (
                                  <button
                                    type="button"
                                    onClick={() => deleteDocument(document)}
                                    disabled={deletingDocId === (document._id || document.id)}
                                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-100 bg-white px-4 text-sm font-black text-red-600 hover:bg-red-50 disabled:opacity-60"
                                  >
                                    {deletingDocId === (document._id || document.id) ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                                    Remove
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Link href="/recruiter/dashboard" className="inline-flex h-12 items-center justify-center rounded-2xl border border-orange-100 bg-white px-5 text-sm font-black text-[#F97316] transition hover:bg-orange-50">
              Back to dashboard
            </Link>
            <button
              type="button"
              onClick={submitVerification}
              disabled={submitting || !canEditVerification}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#F97316] px-6 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {isVerified && canEditVerification ? "Resubmit verification" : isVerified ? "Already verified" : status === "pending" ? "Update submission" : "Submit verification"}
            </button>
          </div>
        </main>

        <aside className="space-y-6">
          <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
                <StatusIcon size={22} />
              </div>
              <div>
                <h2 className="text-lg font-black text-[#111827]">Verification status</h2>
                <p className="text-sm text-gray-500">Current company approval state</p>
              </div>
            </div>

            <div className="mt-5">
              <StatusBadge status={status} />
              <div className="mt-4 space-y-2 text-sm text-gray-500">
                <p>Submitted: <span className="font-bold text-gray-800">{formatDate(verification?.submittedAt)}</span></p>
                <p>Verified: <span className="font-bold text-gray-800">{formatDate(verification?.verifiedAt)}</span></p>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <BadgeCheck className="text-emerald-600" size={22} />
              <h2 className="text-lg font-black text-[#111827]">Trust score</h2>
            </div>
            <div className="mt-5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Profile strength</span>
                <span className="font-black text-[#111827]">{trustScore}%</span>
              </div>
              <div className="mt-3 h-2.5 rounded-full bg-gray-100">
                <div className="h-2.5 rounded-full bg-[#F97316] transition-all" style={{ width: `${trustScore}%` }} />
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-gray-500">Higher trust improves candidate confidence and job response quality.</p>
          </div>

          <InfoCard icon={AlertCircle} title="Review usually takes 24-48 hours" text="Make sure your registered legal name and uploaded document details match exactly." tone="amber" />
          <InfoCard icon={CheckCircle2} title="Verified benefits" text="Verified badge, stronger candidate trust, smoother job publishing, and higher application quality." tone="green" />
        </aside>
      </div>
      {previewDocument?.signedUrl ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Verification document preview">
          <div className="flex h-[min(90vh,900px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="truncate font-black text-slate-950">{previewDocument.originalName || "Verification document"}</p>
                <p className="mt-0.5 text-xs text-slate-500">{previewDocument.fileType || "Uploaded document"}</p>
              </div>
              <button type="button" onClick={() => setPreviewDocument(null)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gray-200 text-slate-600 hover:bg-gray-50" aria-label="Close document preview">
                <XCircle size={20} />
              </button>
            </div>
            <iframe
              src={previewDocument.signedUrl}
              title={previewDocument.originalName || "Verification document preview"}
              className="min-h-0 flex-1 bg-slate-100"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
