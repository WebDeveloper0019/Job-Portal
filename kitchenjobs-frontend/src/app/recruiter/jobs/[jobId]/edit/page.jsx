"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, Clock3, FileText, Loader2, MapPin, Plus, X } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import OpportunityTitleCombobox from "@/components/jobs/OpportunityTitleCombobox";
import VisualDescriptionEditor from "@/components/jobs/VisualDescriptionEditor";
import RecruiterDatePicker from "@/components/recruiters/RecruiterDatePicker";
import { focusFirstInvalidField } from "@/lib/formValidation";

const customQuestionLimits = { free: 0, starter: 3, growth: 5, professional: 8, enterprise: 15 };
const getCustomQuestionLimit = (planName) =>
  customQuestionLimits[String(planName || "free").trim().toLowerCase()] ?? 0;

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
  ["freelance", "Freelance"],
];

const workModeOptions = [
  ["onsite", "On-site"],
  ["remote", "Remote"],
  ["hybrid", "Hybrid"],
];

const emptyForm = {
  title: "",
  canonicalRoleId: "",
  titleMode: "custom",
  customTitle: "",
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
  screeningQuestions: [],
  durationMonths: "",
  applicationDeadline: "",
  certificateProvided: false,
  letterOfRecommendation: false,
  prePlacementOffer: false,
  socialPromotionAllowed: true,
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
const splitOptions = (value) =>
  String(value || "")
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 12);
const toInputDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");
const toNumberOrUndefined = (value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

function mapJobToForm(job) {
  return {
    title: job?.title || "",
    canonicalRoleId: job?.canonicalRoleId || "",
    titleMode: job?.titleMode || (job?.canonicalRoleId ? "catalog" : "custom"),
    customTitle: job?.customTitle || "",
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
    screeningQuestions: Array.isArray(job?.screeningQuestions)
      ? job.screeningQuestions.map((question) => ({
          question: question.question || "",
          type: question.type || "short_text",
          options: Array.isArray(question.options) ? question.options.join("\n") : "",
          required: Boolean(question.required),
        }))
      : [],
    durationMonths: job?.internshipDetails?.durationMonths ?? "",
    applicationDeadline: toInputDate(job?.internshipDetails?.applicationDeadline),
    certificateProvided: Boolean(job?.internshipDetails?.certificateProvided),
    letterOfRecommendation: Boolean(job?.internshipDetails?.letterOfRecommendation),
    prePlacementOffer: Boolean(job?.internshipDetails?.prePlacementOffer),
    socialPromotionAllowed: job?.socialPromotion?.allowed !== false,
  };
}

function buildPayload(form) {
  const payload = {
    title: form.title.trim(),
    canonicalRoleId: form.canonicalRoleId || undefined,
    titleMode: form.titleMode,
    customTitle: form.titleMode === "custom" ? form.customTitle.trim() || form.title.trim() : undefined,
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
    screeningQuestions: form.screeningQuestions
      .map((question) => ({
        question: question.question?.trim(),
        type: question.type || "short_text",
        options: splitOptions(question.options),
        required: Boolean(question.required),
      }))
      .filter((question) => question.question),
    socialPromotionAllowed: Boolean(form.socialPromotionAllowed),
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
    <label data-validation-field data-validation-error={error ? "true" : undefined} className={`block ${error ? "rounded-2xl ring-2 ring-red-300" : ""}`}>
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
  const [planName, setPlanName] = useState(null);
  const [initialQuestionCount, setInitialQuestionCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [submitMode, setSubmitMode] = useState("save");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadJob = async () => {
      if (!jobId) return;
      setLoading(true);
      setError("");
      try {
        const [response, profileResponse] = await Promise.all([
          apiFetch(`/recruiter/jobs/${jobId}`),
          apiFetch("/recruiter/profile"),
        ]);
        const [result, profileResult] = await Promise.all([
          readApiJson(response, "Unable to load this job post."),
          readApiJson(profileResponse, "Unable to load recruiter plan."),
        ]);
        const loadedJob = result.data?.job;
        if (!active) return;
        setJob(loadedJob || null);
        setForm(mapJobToForm(loadedJob));
        setInitialQuestionCount(loadedJob?.screeningQuestions?.length || 0);
        setPlanName(profileResult.data?.recruiter?.plan?.name || "Free");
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
  const isApprovedListing =
    job?.moderationStatus === "approved" && ["active", "paused"].includes(job?.status);
  const descriptionEditUsed = Boolean(job?.recruiterDescriptionEditedAt);
  const screeningQuestionLimit = getCustomQuestionLimit(planName);
  const effectiveQuestionLimit = Math.max(screeningQuestionLimit, initialQuestionCount);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const addScreeningQuestion = () => {
    if (form.screeningQuestions.length >= effectiveQuestionLimit) return;
    updateField("screeningQuestions", [
      ...form.screeningQuestions,
      { question: "", type: "short_text", options: "", required: false },
    ]);
  };

  const updateScreeningQuestion = (index, field, value) => {
    updateField(
      "screeningQuestions",
      form.screeningQuestions.map((question, questionIndex) =>
        questionIndex === index ? { ...question, [field]: value } : question
      )
    );
  };

  const removeScreeningQuestion = (index) => {
    updateField(
      "screeningQuestions",
      form.screeningQuestions.filter((_, questionIndex) => questionIndex !== index)
    );
  };

  const validate = ({ publish = true } = {}) => {
    const errors = {};
    if (!publish) {
      setFieldErrors(errors);
      return true;
    }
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
    const action = event.nativeEvent?.submitter?.dataset?.mode || submitMode;
    setSubmitMode(action);
    const shouldPublish = action === "publish";
    if (isApprovedListing) {
      const description = form.description.trim();
      if (description.length < 40) {
        setFieldErrors({ description: "Add a clear description of at least 40 characters." });
        focusFirstInvalidField(formRef.current);
        return;
      }
      if (description === String(job?.description || "").trim()) {
        setFieldErrors({ description: "Change the description before saving." });
        focusFirstInvalidField(formRef.current);
        return;
      }
    } else if (!validate({ publish: shouldPublish })) {
      focusFirstInvalidField(formRef.current);
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch(`/recruiter/jobs/${jobId}`, {
        method: "PATCH",
        body: JSON.stringify(
          isApprovedListing
            ? { description: form.description.trim() }
            : { ...buildPayload(form), publish: shouldPublish }
        ),
      });
      await readApiJson(response, "Unable to update this job post.");
      router.push(`/recruiter/dashboard/${jobId}`);
    } catch (requestError) {
      const serverFieldErrors = requestError.fieldErrors || {};
      setFieldErrors(serverFieldErrors);
      setError(requestError.message || "Unable to update this job post.");
      if (Object.keys(serverFieldErrors).length) focusFirstInvalidField(formRef.current);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  const isPendingReview =
    job?.status === "draft" && job?.moderationStatus === "pending";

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

  if (isApprovedListing) {
    return (
      <div className="space-y-6">
        <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
          <Link href={`/recruiter/dashboard/${jobId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-orange-600">
            <ArrowLeft className="h-4 w-4" />
            Back to applications
          </Link>
          <p className="mt-4 text-sm font-bold uppercase tracking-[0.22em] text-emerald-600">Active job</p>
          <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">{jobTitle}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Published job details are locked. You may correct the description once; the job will remain active and will not return to draft or moderation.
          </p>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-6">
          <Card
            title="One-time description correction"
            description={descriptionEditUsed ? "The one-time edit has already been used." : "This is the only field that can be changed after activation."}
            icon={FileText}
          >
            <Field label="Job description" error={fieldErrors.description}>
              <VisualDescriptionEditor
                value={form.description}
                onChange={(value) => updateField("description", value)}
                disabled={descriptionEditUsed}
                placeholder="Describe the role, shifts, team and growth opportunities."
              />
            </Field>
            <p className="mt-3 text-xs font-semibold text-slate-500">
              Job title, category, type, location, salary, experience, skills, benefits and application questions cannot be changed.
            </p>
          </Card>

          <div className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm sm:flex-row sm:justify-end">
            <Link href={`/recruiter/dashboard/${jobId}`} className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 px-5 text-sm font-bold text-slate-600 hover:bg-gray-50">
              Cancel
            </Link>
            <button
              type="submit"
              data-mode="save"
              disabled={saving || descriptionEditUsed}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 text-sm font-black text-white shadow-lg shadow-orange-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              {descriptionEditUsed ? "Description Edit Used" : saving ? "Saving..." : "Save One-Time Correction"}
            </button>
          </div>
        </form>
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

      <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-6">
        <Card title="Role basics" description="Update the main job information." icon={BriefcaseBusiness}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Job title" error={fieldErrors.title}>
              <OpportunityTitleCombobox
                value={form.title}
                canonicalRoleId={form.canonicalRoleId}
                titleMode={form.titleMode}
                jobType={form.jobType}
                category={form.category}
                onChange={(selection) => {
                  setForm((current) => ({
                    ...current,
                    title: selection.title,
                    canonicalRoleId: selection.canonicalRoleId,
                    titleMode: selection.titleMode,
                    customTitle: selection.customTitle || "",
                    category: selection.suggestedCategory || current.category,
                  }));
                  setFieldErrors((current) => ({ ...current, title: "" }));
                }}
              />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={(event) => updateField("category", event.target.value)}>
                {categoryOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Job type">
              <Select value={form.jobType} disabled>
                {jobTypeOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
              <p className="mt-1 text-xs text-slate-500">Job and internship type is locked after the first draft save.</p>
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
              <VisualDescriptionEditor value={form.description} onChange={(value) => updateField("description", value)} placeholder="Describe the role, shifts, team and growth opportunities." />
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

        <Card title="Application questions" description="Customize what candidates answer before applying." icon={CheckCircle2}>
          <div className="space-y-4">
            {screeningQuestionLimit === 0 ? (
              <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-slate-700">
                <p className="font-black text-slate-900">Free plan: default questions only</p>
                <p className="mt-1 leading-6">You cannot add custom questions. KitchenJobs default questions remain active for applicants.</p>
                <Link href="/recruiter/billing" className="mt-3 inline-flex font-black text-orange-600 underline underline-offset-4">View plans</Link>
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                {planName} plan: {form.screeningQuestions.length} of {screeningQuestionLimit} custom questions used for this job.
              </div>
            )}
            {form.screeningQuestions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/40 p-4 text-sm text-slate-600">
                No custom questions added. KitchenJobs default apply questions will be used.
              </div>
            ) : null}

            {form.screeningQuestions.map((question, index) => (
              <div key={`question-${index}`} className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-black text-slate-900">Question {index + 1}</p>
                  <button
                    type="button"
                    onClick={() => removeScreeningQuestion(index)}
                    className="rounded-full p-1 text-slate-400 hover:bg-orange-100 hover:text-orange-600"
                    aria-label={`Remove question ${index + 1}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <Field label="Question">
                      <Input
                        value={question.question}
                        onChange={(event) => updateScreeningQuestion(index, "question", event.target.value)}
                        maxLength={300}
                      />
                    </Field>
                  </div>
                  <Field label="Answer type">
                    <Select
                      value={question.type}
                      onChange={(event) => updateScreeningQuestion(index, "type", event.target.value)}
                    >
                      <option value="short_text">Short text</option>
                      <option value="long_text">Long text</option>
                      <option value="yes_no">Yes / No</option>
                      <option value="single_select">Single select</option>
                      <option value="multi_select">Multi select</option>
                      <option value="number">Number</option>
                      <option value="date">Date</option>
                    </Select>
                  </Field>
                  <label className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(question.required)}
                      onChange={(event) => updateScreeningQuestion(index, "required", event.target.checked)}
                      className="h-4 w-4 accent-orange-600"
                    />
                    Required question
                  </label>
                  {["single_select", "multi_select"].includes(question.type) ? (
                    <div className="md:col-span-2">
                      <Field label="Options" hint="Separate options with comma or new line.">
                        <Textarea
                          value={question.options}
                          onChange={(event) => updateScreeningQuestion(index, "options", event.target.value)}
                        />
                      </Field>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            {screeningQuestionLimit > 0 ? (
              <button
                type="button"
                onClick={addScreeningQuestion}
                disabled={form.screeningQuestions.length >= effectiveQuestionLimit}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-orange-200 px-4 py-3 text-sm font-black text-orange-600 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Add question ({Math.max(screeningQuestionLimit - form.screeningQuestions.length, 0)} remaining)
              </button>
            ) : null}
          </div>
        </Card>

        {form.jobType === "internship" ? (
          <Card title="Internship details" description="These fields are shown only for internship posts." icon={CheckCircle2}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Duration in months" error={fieldErrors.durationMonths}>
                <Input type="number" min="1" max="24" value={form.durationMonths} onChange={(event) => updateField("durationMonths", event.target.value)} />
              </Field>
              <Field
                label="Application deadline"
                hint="Choose the last date candidates can apply."
              >
                <RecruiterDatePicker
                  id="edit-internship-application-deadline"
                  value={form.applicationDeadline}
                  onChange={(value) => updateField("applicationDeadline", value)}
                />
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

        <Card title="External promotion" description="Control whether KitchenJobs may promote this opportunity." icon={BriefcaseBusiness}>
          <label className="flex items-start gap-3 rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-4 text-sm text-slate-700">
            <input type="checkbox" checked={Boolean(form.socialPromotionAllowed)} onChange={(event) => updateField("socialPromotionAllowed", event.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-600" />
            <span><strong className="block text-slate-900">Allow KitchenJobs social promotion</strong><span className="mt-1 block leading-6">Approved listings may be shared from official KitchenJobs social pages with a link back to this listing. Private recruiter contact information is not shared.</span></span>
          </label>
        </Card>

        <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white/95 p-4 shadow-xl shadow-orange-100 backdrop-blur sm:flex-row sm:items-center sm:justify-end">
          <Link href={`/recruiter/dashboard/${jobId}`} className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-200 px-5 text-sm font-bold text-slate-600 hover:bg-gray-50">
            Cancel
          </Link>
          {isPendingReview ? (
            <button
              type="button"
              disabled
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-50 px-6 text-sm font-black text-blue-700"
            >
              <Clock3 className="h-4 w-4" />
              Pending Review
            </button>
          ) : job?.status !== "active" ? (
            <button
              type="submit"
              data-mode="publish"
              onClick={() => setSubmitMode("publish")}
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 text-sm font-black text-white shadow-lg shadow-orange-200 disabled:opacity-70"
            >
              {saving && submitMode === "publish" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {saving && submitMode === "publish" ? "Submitting..." : "Submit for Review"}
            </button>
          ) : null}
          <button
            type="submit"
            data-mode="save"
            onClick={() => setSubmitMode("save")}
            disabled={saving}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-black shadow-lg disabled:opacity-70 ${
              job?.status !== "active"
                ? "border border-orange-200 bg-white text-orange-600 shadow-none hover:bg-orange-50"
                : "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-orange-200"
            }`}
          >
            {saving && submitMode === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            {saving && submitMode === "save" ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
