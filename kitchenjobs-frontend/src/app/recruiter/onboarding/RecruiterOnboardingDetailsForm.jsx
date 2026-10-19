"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, Save } from "lucide-react";
import ConnectedLocationFields from "@/components/location/ConnectedLocationFields";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import OnboardingStepNav from "./OnboardingStepNav";
import { focusFirstInvalidField } from "@/lib/formValidation";

const businessTypes = [
  ["restaurant", "Restaurant"],
  ["hotel", "Hotel"],
  ["cloud_kitchen", "Cloud kitchen"],
  ["cafe_bakery", "Cafe / bakery"],
  ["catering", "Catering"],
  ["hospitality_group", "Hospitality group"],
  ["recruitment_agency", "Recruitment agency"],
  ["other", "Other"],
];

const emptyForm = {
  companyName: "",
  businessType: "restaurant",
  description: "",
  contactName: "",
  designation: "",
  addressLine1: "",
  city: "",
  state: "",
  country: "India",
  countryCode: "IN",
  pincode: "",
};

function Field({ label, children, error, required = true }) {
  return (
    <label data-validation-field data-validation-error={error ? "true" : undefined} className={`block ${error ? "rounded-xl ring-2 ring-red-300" : ""}`}>
      <span className="mb-2 block text-sm font-semibold text-slate-800">
        {label}
        {required ? <span className="text-orange-600"> *</span> : null}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs font-bold text-red-600">{error}</span> : null}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100";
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

export default function RecruiterOnboardingDetailsForm() {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const pageRef = useRef(null);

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
        const response = await apiFetch("/recruiter/profile");
        const result = await readApiJson(response, "Unable to load recruiter profile.");
        if (!active) return;
        const recruiter = result.data?.recruiter || {};
        const address = recruiter.address || {};
        setForm({
          companyName: recruiter.companyName || "",
          businessType: recruiter.businessType || "restaurant",
          description: recruiter.description || "",
          contactName: recruiter.contactPerson?.name || recruiter.user?.name || "",
          designation: recruiter.contactPerson?.designation || "",
          addressLine1: address.line1 || "",
          city: address.city || "",
          state: address.state || "",
          country: address.country || "India",
          countryCode: address.countryCode || "IN",
          pincode: address.pincode || "",
        });
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load onboarding.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const validate = () => {
    const errors = {};
    if (!form.companyName.trim()) errors.companyName = "Company name is required.";
    if (!form.businessType) errors.businessType = "Choose business type.";
    if (!form.description.trim()) errors.description = "Company description is required.";
    if (!form.contactName.trim()) errors.contactName = "Contact name is required.";
    if (!form.designation.trim()) errors.designation = "Designation is required.";
    if (!form.addressLine1.trim()) errors.addressLine1 = "Business address is required.";
    if (!form.city.trim()) errors.city = "City is required.";
    if (!form.state.trim()) errors.state = "State is required.";
    const pincodeError = getPincodeError(form.pincode, form.country);
    if (pincodeError) errors.pincode = pincodeError;
    return errors;
  };

  const saveAndContinue = async () => {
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
    setFieldErrors({});

    try {
      const response = await apiFetch("/recruiter/profile", {
        method: "PATCH",
        body: JSON.stringify({
          companyName: form.companyName,
          industry: "Hospitality",
          businessType: form.businessType,
          description: form.description,
          contactPerson: {
            name: form.contactName,
            designation: form.designation,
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
      await readApiJson(response, "Unable to save company details.");
      router.replace("/recruiter/onboarding/verification");
      router.refresh();
    } catch (requestError) {
      const serverFieldErrors = requestError.fieldErrors || {};
      setFieldErrors(serverFieldErrors);
      setError(requestError.message || "Unable to save company details.");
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
          <p className="mt-4 text-sm font-bold text-slate-600">Loading onboarding...</p>
        </div>
      </main>
    );
  }

  return (
    <main ref={pageRef} className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <OnboardingStepNav
        currentStep={2}
        disabled={submitting}
        onVerificationDetails={saveAndContinue}
      />
      <section className="mx-auto mt-8 max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-orange-50 text-orange-600">
            <Building2 size={24} />
          </span>
          <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-orange-600">
            Recruiter setup
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
            Company details
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
            Add the basic company profile details. Verification details are in
            the next step.
          </p>
        </div>

        {error ? (
          <div className="mt-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
            {error}
          </div>
        ) : null}

        <div className="mt-7 grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Company name" error={fieldErrors.companyName}>
              <input
                className={inputClass}
                value={form.companyName}
                onChange={(event) => update("companyName", event.target.value)}
                placeholder="Kitchen business name"
              />
            </Field>
            <Field label="Business type" error={fieldErrors.businessType}>
              <select
                className={inputClass}
                value={form.businessType}
                onChange={(event) => update("businessType", event.target.value)}
              >
                {businessTypes.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Contact person" error={fieldErrors.contactName}>
              <input
                className={inputClass}
                value={form.contactName}
                onChange={(event) => update("contactName", event.target.value)}
                placeholder="Full name"
              />
            </Field>
            <Field label="Your designation" error={fieldErrors.designation}>
              <input
                className={inputClass}
                value={form.designation}
                onChange={(event) => update("designation", event.target.value)}
                placeholder="Owner, Manager, HR"
              />
            </Field>
          </div>

          <Field label="Company description" error={fieldErrors.description}>
            <textarea
              className={`${inputClass} min-h-28 resize-y`}
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              placeholder="Briefly describe your business and hiring needs"
            />
          </Field>

          <Field label="Business address" error={fieldErrors.addressLine1 || fieldErrors["address.line1"]}>
            <input
              className={inputClass}
              value={form.addressLine1}
              onChange={(event) => update("addressLine1", event.target.value)}
              placeholder="Shop/building and street"
            />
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
              city: fieldErrors.city || fieldErrors["address.city"],
              state: fieldErrors.state || fieldErrors["address.state"],
            }}
          />

          <Field label="Pincode" error={fieldErrors.pincode || fieldErrors["address.pincode"]}>
            <input
              className={inputClass}
              inputMode={form.country === "India" ? "numeric" : "text"}
              maxLength={form.country === "India" ? 6 : 12}
              value={form.pincode}
              onChange={(event) => update("pincode", form.country === "India" ? event.target.value.replace(/\D/g, "").slice(0, 6) : event.target.value)}
              placeholder="110001"
            />
          </Field>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={saveAndContinue}
              disabled={submitting}
              className="inline-flex min-w-48 items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {submitting ? "Saving..." : "Save and continue"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
