"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, Loader2, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const categoryOptions = [
  ["chef", "Chef"],
  ["bakery", "Bakery"],
  ["kitchen_staff", "Kitchen Staff"],
  ["hotel", "Hotel"],
  ["restaurant", "Restaurant"],
  ["barista", "Barista"],
  ["housekeeping", "Housekeeping"],
  ["front_office", "Front Office"],
  ["other", "Other"],
];

const jobTypeOptions = [
  ["full_time", "Full Time"],
  ["part_time", "Part Time"],
  ["contract", "Contract"],
  ["internship", "Internship"],
  ["temporary", "Temporary"],
];

const workModeOptions = [
  ["onsite", "On-site"],
  ["remote", "Remote"],
  ["hybrid", "Hybrid"],
];

const emptyForm = {
  title: "",
  category: "other",
  jobType: "full_time",
  workMode: "onsite",
  city: "",
  state: "",
  address: "",
  salaryMin: "",
  salaryMax: "",
  salaryPeriod: "yearly",
  salaryDisclosed: true,
  experienceLevel: "any",
  experienceMin: "0",
  experienceMax: "",
  openings: "1",
  skills: "",
  tags: "",
  description: "",
  responsibilities: "",
  requirements: "",
  benefits: "",
  durationMonths: "",
  applicationDeadline: "",
  certificateProvided: false,
  letterOfRecommendation: false,
  prePlacementOffer: false,
};

const joinLines = (items) => (Array.isArray(items) ? items.join("\n") : "");
const splitItems = (value) =>
  String(value || "")
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
const splitLines = (value) =>
  String(value || "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
const toInputDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");
const toNumberOrUndefined = (value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

function mapJobToForm(job) {
  return {
    title: job?.title || "",
    category: job?.category || "other",
    jobType: job?.jobType || "full_time",
    workMode: job?.workMode || "onsite",
    city: job?.location?.city || "",
    state: job?.location?.state || "",
    address: job?.location?.address || "",
    salaryMin: job?.salary?.min ?? "",
    salaryMax: job?.salary?.max ?? "",
    salaryPeriod: job?.salary?.period || "yearly",
    salaryDisclosed: job?.salary?.isDisclosed !== false,
    experienceLevel: job?.experience?.level || "any",
    experienceMin: job?.experience?.min ?? "0",
    experienceMax: job?.experience?.max ?? "",
    openings: job?.openings ?? "1",
    skills: Array.isArray(job?.skills) ? job.skills.join(", ") : "",
    tags: Array.isArray(job?.tags) ? job.tags.join(", ") : "",
    description: job?.description || "",
    responsibilities: joinLines(job?.responsibilities),
    requirements: joinLines(job?.requirements),
    benefits: joinLines(job?.benefits),
    durationMonths: job?.internshipDetails?.durationMonths ?? "",
    applicationDeadline: toInputDate(job?.internshipDetails?.applicationDeadline),
    certificateProvided: Boolean(job?.internshipDetails?.certificateProvided),
    letterOfRecommendation: Boolean(job?.internshipDetails?.letterOfRecommendation),
    prePlacementOffer: Boolean(job?.internshipDetails?.prePlacementOffer),
  };
}

function buildPayload(form) {
  const payload = {
    title: form.title.trim(),
    category: form.category,
    jobType: form.jobType,
    workMode: form.workMode,
    location: {
      city: form.city.trim(),
      state: form.state.trim(),
      country: "India",
      address: form.address.trim(),
    },
    salary: {
      min: toNumberOrUndefined(form.salaryMin),
      max: toNumberOrUndefined(form.salaryMax),
      currency: "INR",
      period: form.salaryPeriod,
      isDisclosed: Boolean(form.salaryDisclosed),
    },
    experience: {
      min: toNumberOrUndefined(form.experienceMin) ?? 0,
      max: toNumberOrUndefined(form.experienceMax),
      level: form.experienceLevel,
    },
    openings: toNumberOrUndefined(form.openings) ?? 1,
    skills: splitItems(form.skills),
    tags: splitItems(form.tags),
    description: form.description.trim(),
    responsibilities: splitLines(form.responsibilities),
    requirements: splitLines(form.requirements),
    benefits: splitLines(form.benefits),
  };

  if (form.jobType === "internship") {
    payload.internshipDetails = {
      durationMonths: toNumberOrUndefined(form.durationMonths),
      applicationDeadline: form.applicationDeadline || undefined,
      certificateProvided: Boolean(form.certificateProvided),
      letterOfRecommendation: Boolean(form.letterOfRecommendation),
      prePlacementOffer: Boolean(form.prePlacementOffer),
      trainingMode: form.workMode,
      learningOutcomes: splitLines(form.benefits),
    };
  }

  return payload;
}

function Field({ label, children, error, hint }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-800">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
      {error ? <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span> : null}
    </label>
  );
}

function Input(props) {
  return (
    <input
      {...props}
      className={`w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 ${props.className || ""}`}
    />
  );
}

function Select(props) {
  return (
    <select
      {...props}
      className={`w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 ${props.className || ""}`}
    />
  );
}

function Textarea(props) {
  return (
    <textarea
      {...props}
      className={`min-h-28 w-full resize-y rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 ${props.className || ""}`}
    />
  );
}

function Card({ title, description, icon: Icon, children }) {
  return (
    <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex gap-3">
        <span className="rounded-2xl bg-orange-50 p-3 text-orange-600">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-slate-950">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function EditRecruiterJobPage() {
  const router = useRouter();
  const params = useParams();
  const jobId = params?.jobId;
  const [form, setForm] = useState(emptyForm);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    const loadJob = async () => {
      if (!jobId) return;
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch(`/recruiter/jobs/${jobId}`);
        const result = await readApiJson(response, "Unable to load this job post.");
        const loadedJob = result.data?.job;
        if (!active) return;
        setJob(loadedJob || null);
        setForm(mapJobToForm(loadedJob));
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load this job post.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadJob();
    return () => {
      active = false;
    };
  }, [jobId]);

  const jobTitle = useMemo(() => form.title || job?.title || "Edit job post", [form.title, job?.title]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const validate = () => {
    const errors = {};
    if (!form.title.trim()) errors.title = "Job title is required.";
    if (!form.city.trim()) errors.city = "City is required.";
    if (!form.description.trim() || form.description.trim().length < 40) {
      errors.description = "Add a clear description of at least 40 characters.";
    }
    if (Number(form.openings || 0) < 1) errors.openings = "Openings must be at least 1.";
    if (
      toNumberOrUndefined(form.salaryMin) !== undefined &&
      toNumberOrUndefined(form.salaryMax) !== undefined &&
      Number(form.salaryMax) < Number(form.salaryMin)
    ) {
      errors.salaryMax = "Maximum salary must be higher than minimum salary.";
    }
    if (
      toNumberOrUndefined(form.experienceMin) !== undefined &&
      toNumberOrUndefined(form.experienceMax) !== undefined &&
      Number(form.experienceMax) < Number(form.experienceMin)
    ) {
      errors.experienceMax = "Maximum experience must be higher than minimum experience.";
    }
    if (form.jobType === "internship" && !form.durationMonths) {
      errors.durationMonths = "Internship duration is required.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!validate()) return;

    setSaving(true);
    try {
      const response = await apiFetch(`/recruiter/jobs/${jobId}`, {
        method: "PATCH",
        body: JSON.stringify(buildPayload(form)),
      });
      await readApiJson(response, "Unable to update this job post.");
      router.push(`/recruiter/dashboard/${jobId}`);
    } catch (requestError) {
      setFieldErrors(requestError.fieldErrors || {});
      setError(requestError.message || "Unable to update this job post.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-[28px] border border-orange-100 bg-white p-8 text-center text-sm font-semibold text-slate-500 shadow-sm">
        Loading job post...
      </div>
    );
  }

  if (error && !job) {
    return (
      <div className="rounded-[28px] border border-red-100 bg-red-50 p-8 text-center">
        <p className="font-semibold text-red-700">{error}</p>
        <Link href="/recruiter/dashboard" className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-bold text-red-700">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
        <Link href={`/recruiter/dashboard/${jobId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-orange-600">
          <ArrowLeft className="h-4 w-4" />
          Back to applications
        </Link>
        <p className="mt-4 text-sm font-bold uppercase tracking-[0.22em] text-orange-500">Edit job post</p>
        <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">{jobTitle}</h1>
        <p className="mt-2 text-sm text-slate-600">
          Update role details without consuming another job credit. Public slug will refresh automatically if title or city changes.
        </p>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Role basics" description="Update the main job information." icon={BriefcaseBusiness}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Job title" error={fieldErrors.title}>
              <Input value={form.title} onChange={(event) => updateField("title", event.target.value)} />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={(event) => updateField("category", event.target.value)}>
                {categoryOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Job type">
              <Select value={form.jobType} onChange={(event) => updateField("jobType", event.target.value)}>
                {jobTypeOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Work mode">
              <Select value={form.workMode} onChange={(event) => updateField("workMode", event.target.value)}>
                {workModeOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Openings" error={fieldErrors.openings}>
              <Input type="number" min="1" value={form.openings} onChange={(event) => updateField("openings", event.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Location, salary and experience" description="Keep candidate-facing details accurate." icon={MapPin}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="City" error={fieldErrors.city}>
              <Input value={form.city} onChange={(event) => updateField("city", event.target.value)} />
            </Field>
            <Field label="State">
              <Input value={form.state} onChange={(event) => updateField("state", event.target.value)} />
            </Field>
            <Field label="Address / locality">
              <Input value={form.address} onChange={(event) => updateField("address", event.target.value)} />
            </Field>
            <Field label="Salary period">
              <Select value={form.salaryPeriod} onChange={(event) => updateField("salaryPeriod", event.target.value)}>
                <option value="yearly">Yearly</option>
                <option value="monthly">Monthly</option>
                <option value="daily">Daily</option>
                <option value="hourly">Hourly</option>
              </Select>
            </Field>
            <Field label="Minimum salary">
              <Input type="number" min="0" value={form.salaryMin} onChange={(event) => updateField("salaryMin", event.target.value)} />
            </Field>
            <Field label="Maximum salary" error={fieldErrors.salaryMax}>
              <Input type="number" min="0" value={form.salaryMax} onChange={(event) => updateField("salaryMax", event.target.value)} />
            </Field>
            <Field label="Experience level">
              <Select value={form.experienceLevel} onChange={(event) => updateField("experienceLevel", event.target.value)}>
                <option value="any">Any experience</option>
                <option value="fresher">Fresher</option>
                <option value="experienced">Experienced</option>
              </Select>
            </Field>
            <Field label="Minimum experience">
              <Input type="number" min="0" value={form.experienceMin} onChange={(event) => updateField("experienceMin", event.target.value)} />
            </Field>
            <Field label="Maximum experience" error={fieldErrors.experienceMax}>
              <Input type="number" min="0" value={form.experienceMax} onChange={(event) => updateField("experienceMax", event.target.value)} />
            </Field>
            <label className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.salaryDisclosed}
                onChange={(event) => updateField("salaryDisclosed", event.target.checked)}
                className="h-4 w-4 accent-orange-600"
              />
              Show salary to candidates
            </label>
          </div>
        </Card>

        <Card title="Job content" description="Use one bullet per line for responsibilities, requirements and benefits." icon={CheckCircle2}>
          <div className="space-y-4">
            <Field label="Skills" hint="Separate with comma or new line.">
              <Input value={form.skills} onChange={(event) => updateField("skills", event.target.value)} />
            </Field>
            <Field label="Tags" hint="Separate with comma or new line.">
              <Input value={form.tags} onChange={(event) => updateField("tags", event.target.value)} />
            </Field>
            <Field label="Description" error={fieldErrors.description}>
              <Textarea value={form.description} onChange={(event) => updateField("description", event.target.value)} />
            </Field>
            <Field label="Responsibilities">
              <Textarea value={form.responsibilities} onChange={(event) => updateField("responsibilities", event.target.value)} />
            </Field>
            <Field label="Requirements">
              <Textarea value={form.requirements} onChange={(event) => updateField("requirements", event.target.value)} />
            </Field>
            <Field label="Benefits">
              <Textarea value={form.benefits} onChange={(event) => updateField("benefits", event.target.value)} />
            </Field>
          </div>
        </Card>

        {form.jobType === "internship" ? (
          <Card title="Internship details" description="These fields are shown only for internship posts." icon={CheckCircle2}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Duration in months" error={fieldErrors.durationMonths}>
                <Input type="number" min="1" max="24" value={form.durationMonths} onChange={(event) => updateField("durationMonths", event.target.value)} />
              </Field>
              <Field label="Application deadline">
                <Input type="date" value={form.applicationDeadline} onChange={(event) => updateField("applicationDeadline", event.target.value)} />
              </Field>
              {[
                ["certificateProvided", "Certificate provided"],
                ["letterOfRecommendation", "Letter of recommendation"],
                ["prePlacementOffer", "Pre-placement offer"],
              ].map(([field, label]) => (
                <label key={field} className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(form[field])}
                    onChange={(event) => updateField(field, event.target.checked)}
                    className="h-4 w-4 accent-orange-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </Card>
        ) : null}

        <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white/95 p-4 shadow-xl shadow-orange-100 backdrop-blur sm:flex-row sm:items-center sm:justify-end">
          <Link href={`/recruiter/dashboard/${jobId}`} className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 px-5 text-sm font-bold text-slate-600 hover:bg-gray-50">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 text-sm font-black text-white shadow-lg shadow-orange-200 disabled:opacity-70"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
