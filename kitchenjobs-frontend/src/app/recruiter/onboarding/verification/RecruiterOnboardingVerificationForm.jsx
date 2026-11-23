"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, FileUp, Loader2, Send, ShieldCheck, Trash2 } from "lucide-react";
import ConnectedLocationFields from "@/components/location/ConnectedLocationFields";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import OnboardingStepNav from "../OnboardingStepNav";
import { focusFirstInvalidField } from "@/lib/formValidation";

const documentSlots = [
  {
    key: "address_proof",
    label: "Address proof",
    required: true,
    hint: "Utility bill, rent agreement, shop license, or any business address proof.",
  },
  {
    key: "registration",
    label: "Registration certificate",
    required: false,
    hint: "Optional business registration or incorporation proof.",
  },
  {
    key: "license",
    label: "License",
    required: false,
    hint: "Optional FSSAI, shop, trade, or similar license.",
  },
  {
    key: "authorization",
    label: "Authorization letter / employee ID",
    required: false,
    hint: "Optional proof if you are submitting on behalf of a company.",
  },
  {
    key: "other",
    label: "Other proof",
    required: false,
    hint: "Optional supporting document.",
  },
];
const MAX_OTHER_DOCUMENTS = 5;

const emptyForm = {
  verificationMethod: "manual",
  companyName: "",
  companyLegalName: "",
  registrationNumber: "",
  designation: "",
  website: "",
  linkedin: "",
  instagram: "",
  facebook: "",
  twitter: "",
  addressLine1: "",
  city: "",
  state: "",
  country: "India",
  countryCode: "IN",
  pincode: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:bg-slate-50 disabled:text-slate-500";

function Field({ label, children, error, hint, required = true }) {
  return (
    <label data-validation-field data-validation-error={error ? "true" : undefined} className={`block ${error ? "rounded-xl ring-2 ring-red-300" : ""}`}>
      <span className="mb-2 block text-sm font-semibold text-slate-800">
        {label}
        {required ? <span className="text-orange-600"> *</span> : null}
      </span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
      {error ? <span className="mt-1 block text-xs font-bold text-red-600">{error}</span> : null}
    </label>
  );
}

const normalizeOptionalUrl = (value) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  return /^https:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^http:\/\//i, "")}`;
};
const getPincodeError = (pincode, country = "India") => {
  const value = String(pincode || "").trim();
  if (!value) return "Pincode is required.";
  if (String(country || "").trim().toLowerCase() === "india" && !/^[1-9][0-9]{5}$/.test(value)) {
    return "Enter a valid 6-digit Indian pincode.";
  }
  if (String(country || "").trim().toLowerCase() !== "india" && !/^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/.test(value)) {
    return "Enter a valid postal code.";
  }
  return "";
};

export default function RecruiterOnboardingVerificationForm() {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [documents, setDocuments] = useState([]);
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingGstin, setVerifyingGstin] = useState(false);
  const [deletingDocumentId, setDeletingDocumentId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const pageRef = useRef(null);

  const uploadedByType = useMemo(
    () =>
      documents.reduce((map, document) => {
        map[document.documentType || "other"] = document;
        return map;
      }, {}),
    [documents]
  );
  const otherDocuments = useMemo(
    () =>
      documents.filter(
        (document) => (document.documentType || "other") === "other"
      ),
    [documents]
  );
  const selectedOtherDocuments = useMemo(
    () => (Array.isArray(files.other) ? files.other : []),
    [files.other]
  );
  const locationValue = useMemo(
    () => ({
      city: form.city,
      state: form.state,
      country: form.country,
      countryCode: form.countryCode,
    }),
    [form.city, form.country, form.countryCode, form.state]
  );

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [profileResponse, verificationResponse] = await Promise.all([
          apiFetch("/recruiter/profile"),
          apiFetch("/recruiter/verification"),
        ]);
        const profileResult = await readApiJson(profileResponse, "Unable to load profile.");
        const verificationResult = await readApiJson(
          verificationResponse,
          "Unable to load verification details."
        );
        if (!active) return;

        const recruiter = profileResult.data?.recruiter || {};
        const verification = verificationResult.data?.verification || {};
        const address = verification.address || recruiter.address || {};
        const socialLinks = verification.socialLinks || recruiter.socialLinks || {};

        setForm({
          verificationMethod: verification.verificationMethod || "manual",
          companyName:
            verification.companyName ||
            recruiter.companyName ||
            verification.gstLookup?.tradeName ||
            "",
          companyLegalName:
            verification.companyLegalName ||
            verification.gstLookup?.legalName ||
            recruiter.companyName ||
            "",
          registrationNumber:
            verification.registrationNumber || verification.gstLookup?.gstin || "",
          designation:
            verification.designation || recruiter.contactPerson?.designation || "",
          website: verification.website || recruiter.website || "",
          linkedin: socialLinks.linkedin || "",
          instagram: socialLinks.instagram || "",
          facebook: socialLinks.facebook || "",
          twitter: socialLinks.twitter || "",
          addressLine1: address.line1 || "",
          city: address.city || "",
          state: address.state || "",
          country: address.country || "India",
          countryCode: address.countryCode || "IN",
          pincode: address.pincode || "",
        });
        setDocuments(verification.documents || []);
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load verification.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const verifyGstin = async () => {
    if (!form.registrationNumber.trim() || verifyingGstin) {
      if (!form.registrationNumber.trim()) {
        setFieldErrors((current) => ({
          ...current,
          registrationNumber: "Enter GSTIN first.",
        }));
      }
      return;
    }

    setVerifyingGstin(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch("/recruiter/verification/gstin", {
        method: "POST",
        body: JSON.stringify({ gstin: form.registrationNumber }),
      });
      const result = await readApiJson(response, "Unable to verify GSTIN.");
      const verification = result.data?.verification || {};
      const gst = result.data?.gst || {};
      const address = verification.address || {};
      setForm((current) => ({
        ...current,
        verificationMethod: "gstin",
        companyName: verification.companyName || gst.tradeName || gst.legalName || current.companyName,
        companyLegalName: verification.companyLegalName || gst.legalName || current.companyLegalName,
        registrationNumber: verification.registrationNumber || gst.gstin || current.registrationNumber,
        addressLine1: address.line1 || current.addressLine1,
        state: address.state || current.state,
        country: address.country || "India",
        countryCode: address.countryCode || "IN",
        pincode: address.pincode || current.pincode,
      }));
      setMessage(result.message || "GSTIN verified.");
    } catch (requestError) {
      setFieldErrors(requestError.fieldErrors || {});
      setError(requestError.message || "Unable to verify GSTIN.");
    } finally {
      setVerifyingGstin(false);
    }
  };

  const validate = () => {
    const errors = {};
    if (!form.companyName.trim()) errors.companyName = "Company name is required.";
    if (!form.companyLegalName.trim()) errors.companyLegalName = "Legal name is required.";
    if (form.verificationMethod === "gstin" && !form.registrationNumber.trim()) {
      errors.registrationNumber = "GSTIN is required.";
    }
    if (!form.designation.trim()) errors.designation = "Designation is required.";
    if (!form.instagram.trim()) {
      errors["socialLinks.instagram"] = "Instagram link is required.";
    }
    if (!form.addressLine1.trim()) errors["address.line1"] = "Business address is required.";
    if (!form.city.trim()) errors["address.city"] = "City is required.";
    if (!form.state.trim()) errors["address.state"] = "State is required.";
    if (!form.country.trim()) errors["address.country"] = "Country is required.";
    if (!form.countryCode.trim()) errors["address.countryCode"] = "Country code is required.";
    const pincodeError = getPincodeError(form.pincode, form.country);
    if (pincodeError) errors["address.pincode"] = pincodeError;
    if (!uploadedByType.address_proof && !files.address_proof) {
      errors.addressProof = "Upload address proof.";
    }
    if (otherDocuments.length + selectedOtherDocuments.length > MAX_OTHER_DOCUMENTS) {
      errors.otherDocuments = `You can upload a maximum of ${MAX_OTHER_DOCUMENTS} other documents.`;
    }
    if (otherDocuments.length > MAX_OTHER_DOCUMENTS) {
      const excess = otherDocuments.length - MAX_OTHER_DOCUMENTS;
      errors.otherDocuments = `Delete ${excess} other document${excess === 1 ? "" : "s"} to continue.`;
    }
    return errors;
  };

  const uploadSelectedDocuments = async () => {
    const entries = Object.entries(files).flatMap(([documentType, value]) => {
      const selectedFiles = Array.isArray(value) ? value : value ? [value] : [];
      return selectedFiles.map((file) => ({ documentType, file }));
    });
    for (const { documentType, file } of entries) {
      try {
        const formData = new FormData();
        formData.set("documentType", documentType);
        formData.set("document", file);
        const response = await apiFetch("/recruiter/verification/documents", {
          method: "POST",
          body: formData,
        });
        const result = await readApiJson(response, `Unable to upload ${file.name}.`);
        const uploadedDocument = result.data?.document;
        if (uploadedDocument) {
          setDocuments((current) => [...current, uploadedDocument]);
        }
        setFiles((current) => {
          if (documentType !== "other") {
            return { ...current, [documentType]: null };
          }
          return {
            ...current,
            other: (Array.isArray(current.other) ? current.other : []).filter(
              (selectedFile) => selectedFile !== file
            ),
          };
        });
      } catch (requestError) {
        if (requestError.fieldErrors?.otherDocuments) {
          setFieldErrors((current) => ({
            ...current,
            otherDocuments: requestError.fieldErrors.otherDocuments,
          }));
        }
        throw requestError;
      }
    }
  };

  const deleteOtherDocument = async (document) => {
    const documentId = document?._id;
    if (!documentId || deletingDocumentId) return;
    if (!window.confirm(`Delete ${document.originalName || "this document"}?`)) return;

    setDeletingDocumentId(documentId);
    setError("");
    try {
      const response = await apiFetch(
        `/recruiter/verification/documents/${documentId}`,
        { method: "DELETE" }
      );
      await readApiJson(response, "Unable to delete the document.");
      setDocuments((current) =>
        current.filter((item) => String(item._id) !== String(documentId))
      );
      setFieldErrors((current) => ({ ...current, otherDocuments: undefined }));
    } catch (requestError) {
      setError(requestError.message || "Unable to delete the document.");
    } finally {
      setDeletingDocumentId("");
    }
  };

  const submit = async () => {
    if (submitting) return;
    const validationErrors = validate();
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      setError("Please complete the highlighted fields.");
      focusFirstInvalidField(pageRef.current);
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");
    setFieldErrors({});

    try {
      await uploadSelectedDocuments();
      const response = await apiFetch("/recruiter/verification/submit", {
        method: "POST",
        body: JSON.stringify({
          verificationMethod: form.verificationMethod,
          companyName: form.companyName,
          companyLegalName: form.companyLegalName,
          registrationNumber: form.registrationNumber,
          designation: form.designation,
          website: normalizeOptionalUrl(form.website),
          socialLinks: {
            linkedin: normalizeOptionalUrl(form.linkedin),
            instagram: normalizeOptionalUrl(form.instagram),
            facebook: normalizeOptionalUrl(form.facebook),
            twitter: normalizeOptionalUrl(form.twitter),
          },
          address: {
            line1: form.addressLine1,
            city: form.city,
            state: form.state,
            country: form.country || "India",
            countryCode: form.countryCode || "IN",
            pincode: form.pincode,
          },
        }),
      });
      await readApiJson(response, "Unable to submit verification.");
      router.replace("/recruiter/onboarding/submitted");
      router.refresh();
    } catch (requestError) {
      const serverFieldErrors = requestError.fieldErrors || {};
      setFieldErrors(serverFieldErrors);
      setError(requestError.message || "Unable to submit verification.");
      if (Object.keys(serverFieldErrors).length) focusFirstInvalidField(pageRef.current);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto grid min-h-[60vh] w-full max-w-3xl place-items-center px-4">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-orange-500" size={34} />
          <p className="mt-4 text-sm font-bold text-slate-600">Loading verification...</p>
        </div>
      </main>
    );
  }

  return (
    <main ref={pageRef} className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <OnboardingStepNav currentStep={3} disabled={submitting || verifyingGstin} />
      <section className="mx-auto mt-8 max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-orange-50 text-orange-600">
            <ShieldCheck size={24} />
          </span>
          <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-orange-600">
            Recruiter setup
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
            Verification details
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
            Choose GST or manual registration, then upload proof documents.
          </p>
        </div>

        {error ? (
          <div className="mt-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
            {error}
          </div>
        ) : null}
        {message ? (
          <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
            {message}
          </div>
        ) : null}

        <div className="mt-7 grid gap-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["manual", "Manual registration"],
              ["gstin", "Live GST verification"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => update("verificationMethod", value)}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-black transition ${
                  form.verificationMethod === value
                    ? "border-orange-500 bg-orange-50 text-orange-700"
                    : "border-slate-200 bg-white text-slate-700 hover:border-orange-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Company name" error={fieldErrors.companyName}>
              <input className={inputClass} value={form.companyName} onChange={(event) => update("companyName", event.target.value)} />
            </Field>
            <Field label="Registered legal name" error={fieldErrors.companyLegalName}>
              <input className={inputClass} value={form.companyLegalName} onChange={(event) => update("companyLegalName", event.target.value)} />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field
              label={form.verificationMethod === "gstin" ? "GSTIN" : "Registration number"}
              error={fieldErrors.registrationNumber}
              required={form.verificationMethod === "gstin"}
              hint={form.verificationMethod === "manual" ? "Optional for manual verification." : "Verify GSTIN before submitting."}
            >
              <input
                className={inputClass}
                value={form.registrationNumber}
                onChange={(event) => update("registrationNumber", event.target.value.toUpperCase())}
                placeholder={form.verificationMethod === "gstin" ? "22AAAAA0000A1Z5" : "Optional"}
              />
            </Field>
            {form.verificationMethod === "gstin" ? (
              <button
                type="button"
                onClick={verifyGstin}
                disabled={verifyingGstin}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 text-sm font-black text-orange-600 transition hover:bg-orange-50 disabled:opacity-60"
              >
                {verifyingGstin ? <Loader2 size={17} className="animate-spin" /> : <BadgeCheck size={17} />}
                Verify
              </button>
            ) : null}
          </div>

          <Field label="Designation" error={fieldErrors.designation}>
            <input className={inputClass} value={form.designation} onChange={(event) => update("designation", event.target.value)} />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Website" error={fieldErrors.website} required={false}>
              <input className={inputClass} value={form.website} onChange={(event) => update("website", event.target.value)} placeholder="example.com" />
            </Field>
            <Field label="LinkedIn" error={fieldErrors["socialLinks.linkedin"]} required={false}>
              <input className={inputClass} value={form.linkedin} onChange={(event) => update("linkedin", event.target.value)} placeholder="linkedin.com/company/..." />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Instagram" error={fieldErrors["socialLinks.instagram"]} required>
              <input className={inputClass} value={form.instagram} onChange={(event) => update("instagram", event.target.value)} placeholder="instagram.com/..." />
            </Field>
            <Field label="Facebook" error={fieldErrors["socialLinks.facebook"]} required={false}>
              <input className={inputClass} value={form.facebook} onChange={(event) => update("facebook", event.target.value)} placeholder="facebook.com/..." />
            </Field>
            <Field label="X / Twitter" error={fieldErrors["socialLinks.twitter"]} required={false}>
              <input className={inputClass} value={form.twitter} onChange={(event) => update("twitter", event.target.value)} placeholder="x.com/..." />
            </Field>
          </div>
          {fieldErrors.socialLinks ? (
            <p className="-mt-3 text-xs font-bold text-red-600">{fieldErrors.socialLinks}</p>
          ) : null}

          <Field label="Registered address" error={fieldErrors["address.line1"]}>
            <input className={inputClass} value={form.addressLine1} onChange={(event) => update("addressLine1", event.target.value)} />
          </Field>

          <ConnectedLocationFields
            value={locationValue}
            onChange={(nextLocation) =>
              setForm((current) => ({
                ...current,
                city: nextLocation.city || "",
                state: nextLocation.state || "",
                country: nextLocation.country || "India",
                countryCode: nextLocation.countryCode || "IN",
              }))
            }
            errors={{
              city: fieldErrors["address.city"],
              state: fieldErrors["address.state"],
            }}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Pincode" error={fieldErrors["address.pincode"]}>
              <input
                className={inputClass}
                inputMode={form.country === "India" ? "numeric" : "text"}
                maxLength={form.country === "India" ? 6 : 12}
                value={form.pincode}
                onChange={(event) => update("pincode", form.country === "India" ? event.target.value.replace(/\D/g, "").slice(0, 6) : event.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4">
            {documentSlots.map((slot) => {
              const isOther = slot.key === "other";
              const uploaded = uploadedByType[slot.key];
              const selected = isOther ? selectedOtherDocuments : files[slot.key];
              const selectedFiles = isOther
                ? selectedOtherDocuments
                : selected
                  ? [selected]
                  : [];
              const remainingOtherSlots = Math.max(
                0,
                MAX_OTHER_DOCUMENTS - otherDocuments.length
              );
              const otherLimitReached =
                isOther && selectedOtherDocuments.length >= remainingOtherSlots;
              return (
                <div
                  key={slot.key}
                  data-validation-field={isOther ? true : undefined}
                  data-validation-error={isOther && fieldErrors.otherDocuments ? "true" : undefined}
                  className={`rounded-xl border bg-slate-50 p-4 ${
                    isOther && fieldErrors.otherDocuments
                      ? "border-red-300 ring-2 ring-red-100"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black text-slate-900">
                        {slot.label}
                        {slot.required ? <span className="text-orange-600"> *</span> : null}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {slot.hint} Max file size: 10MB.{isOther ? ` Maximum ${MAX_OTHER_DOCUMENTS} files.` : ""}
                      </p>
                      {isOther ? (
                        <p className={`mt-1 text-xs font-bold ${otherDocuments.length >= MAX_OTHER_DOCUMENTS ? "text-amber-700" : "text-emerald-700"}`}>
                          {otherDocuments.length} of {MAX_OTHER_DOCUMENTS} uploaded
                        </p>
                      ) : uploaded ? (
                        <p className="mt-1 text-xs font-bold text-emerald-700">
                          Uploaded: {uploaded.originalName || "Document"}
                        </p>
                      ) : null}
                      {selectedFiles.map((file) => (
                        <p key={`${file.name}-${file.lastModified}`} className="mt-1 truncate text-xs font-bold text-slate-700">
                          Selected: {file.name}
                        </p>
                      ))}
                    </div>
                    <label className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-black transition ${
                      otherLimitReached
                        ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                        : "cursor-pointer border-orange-200 bg-white text-orange-600 hover:bg-orange-50"
                    }`}>
                      <FileUp size={17} />
                      {isOther ? "Choose files" : "Choose file"}
                      <input
                        type="file"
                        className="sr-only"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        multiple={isOther}
                        disabled={otherLimitReached}
                        onChange={(event) => {
                          if (isOther) {
                            const chosenFiles = Array.from(event.target.files || []);
                            const acceptedFiles = chosenFiles.slice(0, remainingOtherSlots);
                            setFiles((current) => ({ ...current, other: acceptedFiles }));
                            setFieldErrors((current) => ({
                              ...current,
                              otherDocuments:
                                chosenFiles.length > remainingOtherSlots
                                  ? `Only ${remainingOtherSlots} more other document${remainingOtherSlots === 1 ? "" : "s"} can be uploaded.`
                                  : undefined,
                            }));
                          } else {
                            const file = event.target.files?.[0] || null;
                            setFiles((current) => ({ ...current, [slot.key]: file }));
                          }
                          setFieldErrors((current) => ({
                            ...current,
                            addressProof: undefined,
                          }));
                          event.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {isOther && otherDocuments.length ? (
                    <div className="mt-3 max-h-56 space-y-2 overflow-y-auto border-t border-slate-200 pt-3">
                      {otherDocuments.map((document) => (
                        <div key={document._id || document.key} className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2">
                          <span className="min-w-0 truncate text-xs font-bold text-slate-700">
                            {document.originalName || "Other document"}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteOtherDocument(document)}
                            disabled={deletingDocumentId === document._id || submitting}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-black text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            {deletingDocumentId === document._id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {isOther && fieldErrors.otherDocuments ? (
                    <p role="alert" className="mt-2 text-xs font-bold text-red-600">
                      {fieldErrors.otherDocuments}
                    </p>
                  ) : null}
                </div>
              );
            })}
            {fieldErrors.addressProof ? (
              <p data-validation-error="true" role="alert" className="-mt-2 text-xs font-bold text-red-600">{fieldErrors.addressProof}</p>
            ) : null}
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={submit}
              disabled={submitting || verifyingGstin}
              className="inline-flex min-w-48 items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              {submitting ? "Submitting..." : "Submit verification"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
