"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
  IndianRupee,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";

const customQuestionLimits = {
  free: 0,
  starter: 3,
  growth: 5,
  professional: 8,
  enterprise: 15,
};

const getCustomQuestionLimit = (planName) =>
  customQuestionLimits[String(planName || "free").trim().toLowerCase()] ?? 0;

const categoryOptions = [
  { value: "chef", label: "Chef" },
  { value: "bakery", label: "Bakery" },
  { value: "kitchen_staff", label: "Kitchen Staff" },
  { value: "hotel", label: "Hotel" },
  { value: "restaurant", label: "Restaurant" },
  { value: "barista", label: "Barista" },
  { value: "housekeeping", label: "Housekeeping" },
  { value: "front_office", label: "Front Office" },
  { value: "other", label: "Other" },
];

const jobTypeOptions = [
  { value: "full_time", label: "Full Time" },
  { value: "part_time", label: "Part Time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
  { value: "temporary", label: "Temporary" },
  { value: "freelance", label: "Freelance" },
];

const workModeOptions = [
  { value: "onsite", label: "On-site" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
];

const experienceLevelOptions = [
  { value: "any", label: "Any experience" },
  { value: "fresher", label: "Fresher" },
  { value: "experienced", label: "Experienced" },
];

const initialForm = {
  outletId: "",
  title: "",
  category: "chef",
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
  skills: [],
  tags: [],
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
};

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

const toNumberOrUndefined = (value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

const normalizeMessage = (error) => {
  const message = error?.message || "Unable to publish this job right now.";
  if (/verify|verification/i.test(message)) {
    return {
      text: "Complete company verification before publishing jobs.",
      actionLabel: "Go to Verification",
      actionHref: "/recruiter/verification",
    };
  }
  if (/credit|plan|limit|subscription/i.test(message)) {
    return {
      text: message,
      actionLabel: "View Plans",
      actionHref: "/recruiter/billing",
    };
  }
  return { text: message };
};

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

function TextInput(props) {
  return (
    <input
      {...props}
      className={`w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 ${props.className || ""}`}
    />
  );
}

function SelectInput(props) {
  return (
    <select
      {...props}
      className={`w-full rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 ${props.className || ""}`}
    />
  );
}

function TextArea(props) {
  return (
    <textarea
      {...props}
      className={`min-h-32 w-full resize-y rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 ${props.className || ""}`}
    />
  );
}

function TagInput({ label, value, onChange, placeholder, hint }) {
  const [draft, setDraft] = useState("");

  const addItem = () => {
    const clean = draft.trim();
    if (!clean || value.some((item) => item.toLowerCase() === clean.toLowerCase())) return;
    onChange([...value, clean]);
    setDraft("");
  };

  return (
    <div>
      <span className="mb-2 block text-sm font-semibold text-slate-800">{label}</span>
      <div className="rounded-2xl border border-orange-100 bg-white p-2 focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
        <div className="flex flex-wrap gap-2">
          {value.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700"
            >
              {item}
              <button
                type="button"
                onClick={() => onChange(value.filter((entry) => entry !== item))}
                className="rounded-full p-0.5 hover:bg-orange-100"
                aria-label={`Remove ${item}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                addItem();
              }
            }}
            onBlur={addItem}
            placeholder={placeholder}
            className="min-w-44 flex-1 px-2 py-2 text-sm outline-none"
          />
        </div>
      </div>
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </div>
  );
}

function Section({ title, description, icon: Icon, children }) {
  return (
    <section className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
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

export default function NewRecruiterJobPage() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitMode, setSubmitMode] = useState("publish");
  const [planName, setPlanName] = useState(null);
  const [outlets, setOutlets] = useState([]);

  useEffect(() => {
    let active = true;
    const loadPlan = async () => {
      try {
        const response = await apiFetch("/recruiter/profile");
        const result = await readApiJson(response, "Unable to load recruiter plan.");
        if (active) {
          setPlanName(result.data?.recruiter?.plan?.name || "Free");
          const companyId = result.data?.recruiter?.company;
          if (companyId) {
            const locationsResponse = await apiFetch(`/companies/${companyId}/locations`);
            const locationsResult = await readApiJson(locationsResponse, "Unable to load company outlets.");
            if (active) setOutlets(locationsResult.data?.locations?.filter((item) => item.status === "active") || []);
          }
        }
      } catch {
        if (active) setPlanName("Free");
      }
    };
    loadPlan();
    return () => { active = false; };
  }, []);

  const screeningQuestionLimit = getCustomQuestionLimit(planName);

  const selectedJobType = useMemo(
    () => jobTypeOptions.find((option) => option.value === form.jobType)?.label || "Job",
    [form.jobType]
  );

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
    const salaryMin = toNumberOrUndefined(form.salaryMin);
    const salaryMax = toNumberOrUndefined(form.salaryMax);
    if (salaryMin !== undefined && salaryMax !== undefined && salaryMax < salaryMin) {
      errors.salaryMax = "Maximum salary must be higher than minimum salary.";
    }
    const expMin = toNumberOrUndefined(form.experienceMin);
    const expMax = toNumberOrUndefined(form.experienceMax);
    if (expMin !== undefined && expMax !== undefined && expMax < expMin) {
      errors.experienceMax = "Maximum experience must be higher than minimum experience.";
    }
    if (form.jobType === "internship" && !form.durationMonths) {
      errors.durationMonths = "Internship duration is required.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const buildPayload = () => {
    const payload = {
      title: form.title.trim(),
      outletId: form.outletId || undefined,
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
      skills: form.skills,
      tags: form.tags,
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
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    const action = event.nativeEvent?.submitter?.dataset?.mode || submitMode;
    setSubmitMode(action);
    const shouldPublish = action !== "draft";
    setSubmitting(true);
    try {
      const response = await apiFetch("/recruiter/jobs", {
        method: "POST",
        body: JSON.stringify({ ...buildPayload(), publish: shouldPublish }),
      });
      const result = await readApiJson(
        response,
        shouldPublish
          ? "Unable to publish this job right now."
          : "Unable to save this draft right now."
      );
      const createdJob = result.data?.job || result.data;
      router.push(createdJob?._id ? `/recruiter/dashboard/${createdJob._id}` : "/recruiter/dashboard");
    } catch (error) {
      setFieldErrors(error.fieldErrors || {});
      setSubmitError(normalizeMessage(error));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  const addScreeningQuestion = () => {
    if (form.screeningQuestions.length >= screeningQuestionLimit) return;
    updateField("screeningQuestions", [
      ...form.screeningQuestions,
      {
        question: "",
        type: "short_text",
        options: "",
        required: false,
      },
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/recruiter/dashboard"
            className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-500">Create job post</p>
          <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">Post a new opening</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Create a clean, searchable job post. Submitted listings go through platform quality review before candidates can see them.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-2xl bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-700">
          <ShieldCheck className="h-5 w-5" />
          Plan and verification checked on submission
        </div>
      </div>

      {submitError ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-semibold">{submitError.text}</span>
          {submitError.actionHref ? (
            <Link
              href={submitError.actionHref}
              className="inline-flex justify-center rounded-xl bg-white px-4 py-2 font-bold text-red-700 shadow-sm hover:bg-red-100"
            >
              {submitError.actionLabel}
            </Link>
          ) : null}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,360px)]">
        <div className="space-y-6">
          <Section
            title="Role basics"
            description="Start with the role title, department and employment type."
            icon={BriefcaseBusiness}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Job title" error={fieldErrors.title}>
                <TextInput
                  value={form.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  placeholder="Example: Commis Chef"
                  maxLength={140}
                />
              </Field>
              <Field label="Hospitality category">
                <SelectInput value={form.category} onChange={(event) => updateField("category", event.target.value)}>
                  {categoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Job type">
                <SelectInput value={form.jobType} onChange={(event) => updateField("jobType", event.target.value)}>
                  {jobTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Work mode">
                <SelectInput value={form.workMode} onChange={(event) => updateField("workMode", event.target.value)}>
                  {workModeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Openings" error={fieldErrors.openings}>
                <TextInput
                  type="number"
                  min="1"
                  value={form.openings}
                  onChange={(event) => updateField("openings", event.target.value)}
                />
              </Field>
            </div>
          </Section>

          <Section title="Location" description="Tell candidates where they will work." icon={MapPin}>
            <div className="grid gap-4 md:grid-cols-2">
              {outlets.length ? (
                <div className="md:col-span-2">
                  <Field label="Company outlet / workplace" hint="Enterprise teams can manage outlets from Company & Team.">
                    <SelectInput value={form.outletId} onChange={(event) => {
                      const nextId = event.target.value;
                      const selected = outlets.find((item) => item._id === nextId);
                      updateField("outletId", nextId);
                      if (selected) {
                        updateField("city", selected.address?.city || "");
                        updateField("state", selected.address?.state || "");
                        updateField("address", selected.address?.line1 || selected.name || "");
                      }
                    }}>
                      <option value="">No specific outlet</option>
                      {outlets.map((item) => <option key={item._id} value={item._id}>{item.name} — {item.address?.city}</option>)}
                    </SelectInput>
                  </Field>
                </div>
              ) : null}
              <Field label="City" error={fieldErrors.city}>
                <TextInput
                  value={form.city}
                  onChange={(event) => updateField("city", event.target.value)}
                  placeholder="Delhi"
                  maxLength={80}
                />
              </Field>
              <Field label="State">
                <TextInput
                  value={form.state}
                  onChange={(event) => updateField("state", event.target.value)}
                  placeholder="Delhi"
                  maxLength={80}
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="Address / locality" hint="Keep it short. Full address can be shared after shortlisting.">
                  <TextInput
                    value={form.address}
                    onChange={(event) => updateField("address", event.target.value)}
                    placeholder="Example: Connaught Place"
                    maxLength={240}
                  />
                </Field>
              </div>
            </div>
          </Section>

          <Section title="Salary and experience" description="Accurate salary improves candidate response quality." icon={IndianRupee}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Minimum salary" error={fieldErrors.salaryMin}>
                <TextInput
                  type="number"
                  min="0"
                  value={form.salaryMin}
                  onChange={(event) => updateField("salaryMin", event.target.value)}
                  placeholder="300000"
                />
              </Field>
              <Field label="Maximum salary" error={fieldErrors.salaryMax}>
                <TextInput
                  type="number"
                  min="0"
                  value={form.salaryMax}
                  onChange={(event) => updateField("salaryMax", event.target.value)}
                  placeholder="600000"
                />
              </Field>
              <Field label="Salary period">
                <SelectInput value={form.salaryPeriod} onChange={(event) => updateField("salaryPeriod", event.target.value)}>
                  <option value="yearly">Yearly</option>
                  <option value="monthly">Monthly</option>
                  <option value="daily">Daily</option>
                  <option value="hourly">Hourly</option>
                </SelectInput>
              </Field>
              <Field label="Experience level">
                <SelectInput
                  value={form.experienceLevel}
                  onChange={(event) => updateField("experienceLevel", event.target.value)}
                >
                  {experienceLevelOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Minimum experience">
                <TextInput
                  type="number"
                  min="0"
                  value={form.experienceMin}
                  onChange={(event) => updateField("experienceMin", event.target.value)}
                  placeholder="0"
                />
              </Field>
              <Field label="Maximum experience" error={fieldErrors.experienceMax}>
                <TextInput
                  type="number"
                  min="0"
                  value={form.experienceMax}
                  onChange={(event) => updateField("experienceMax", event.target.value)}
                  placeholder="3"
                />
              </Field>
              <label className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm font-semibold text-slate-700 md:col-span-2">
                <input
                  type="checkbox"
                  checked={form.salaryDisclosed}
                  onChange={(event) => updateField("salaryDisclosed", event.target.checked)}
                  className="h-4 w-4 accent-orange-600"
                />
                Show salary to candidates
              </label>
            </div>
          </Section>

          <Section title="Skills and job details" description="Use bullet-style lines for easy scanning." icon={Plus}>
            <div className="space-y-5">
              <TagInput
                label="Skills"
                value={form.skills}
                onChange={(value) => updateField("skills", value)}
                placeholder="Type skill and press Enter"
                hint="Example: Continental, Bakery, Food Safety"
              />
              <TagInput
                label="Search tags"
                value={form.tags}
                onChange={(value) => updateField("tags", value)}
                placeholder="Type tag and press Enter"
                hint="Tags help matching. Example: urgent, hotel, fine-dining"
              />
              <Field label="Job description" error={fieldErrors.description}>
                <TextArea
                  value={form.description}
                  onChange={(event) => updateField("description", event.target.value)}
                  placeholder="Describe the role, team, shift, growth path, and who should apply."
                  maxLength={5000}
                />
              </Field>
              <Field label="Responsibilities" hint="One point per line.">
                <TextArea
                  value={form.responsibilities}
                  onChange={(event) => updateField("responsibilities", event.target.value)}
                  placeholder={"Prepare mise en place\nMaintain kitchen hygiene\nCoordinate with senior chefs"}
                />
              </Field>
              <Field label="Requirements" hint="One point per line.">
                <TextArea
                  value={form.requirements}
                  onChange={(event) => updateField("requirements", event.target.value)}
                  placeholder={"Hotel management diploma preferred\nKnowledge of food safety standards\nFlexible with shifts"}
                />
              </Field>
              <Field label="Benefits" hint="One point per line.">
                <TextArea
                  value={form.benefits}
                  onChange={(event) => updateField("benefits", event.target.value)}
                  placeholder={"Staff meals\nUniform provided\nCareer growth opportunities"}
                />
              </Field>
            </div>
          </Section>

          <Section
            title="Application questions"
            description="Ask candidates role-specific questions before they apply."
            icon={CheckCircle2}
          >
            <div className="space-y-4">
              {planName === null ? (
                <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm font-semibold text-gray-600">
                  Checking your plan allowance...
                </div>
              ) : screeningQuestionLimit === 0 ? (
                <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-slate-700">
                  <p className="font-black text-slate-900">Free plan: default questions only</p>
                  <p className="mt-1 leading-6">KitchenJobs default application questions will still appear. Upgrade to add your own job-specific questions.</p>
                  <Link href="/recruiter/billing" className="mt-3 inline-flex font-black text-orange-600 underline underline-offset-4">View plans</Link>
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                  {planName} plan: {form.screeningQuestions.length} of {screeningQuestionLimit} custom questions used for this job.
                </div>
              )}
              {form.screeningQuestions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/40 p-4 text-sm text-slate-600">
                  No custom questions added. KitchenJobs will still ask smart default questions during apply.
                </div>
              ) : null}

              {form.screeningQuestions.map((question, index) => (
                <div
                  key={`question-${index}`}
                  className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-black text-slate-900">
                      Question {index + 1}
                    </p>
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
                        <TextInput
                          value={question.question}
                          onChange={(event) =>
                            updateScreeningQuestion(index, "question", event.target.value)
                          }
                          placeholder="Example: Are you comfortable with rotational shifts?"
                          maxLength={300}
                        />
                      </Field>
                    </div>
                    <Field label="Answer type">
                      <SelectInput
                        value={question.type}
                        onChange={(event) =>
                          updateScreeningQuestion(index, "type", event.target.value)
                        }
                      >
                        <option value="short_text">Short text</option>
                        <option value="long_text">Long text</option>
                        <option value="yes_no">Yes / No</option>
                        <option value="single_select">Single select</option>
                        <option value="multi_select">Multi select</option>
                        <option value="number">Number</option>
                        <option value="date">Date</option>
                      </SelectInput>
                    </Field>
                    <label className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(question.required)}
                        onChange={(event) =>
                          updateScreeningQuestion(index, "required", event.target.checked)
                        }
                        className="h-4 w-4 accent-orange-600"
                      />
                      Required question
                    </label>
                    {["single_select", "multi_select"].includes(question.type) ? (
                      <div className="md:col-span-2">
                        <Field label="Options" hint="Separate options with comma or new line.">
                          <TextArea
                            value={question.options}
                            onChange={(event) =>
                              updateScreeningQuestion(index, "options", event.target.value)
                            }
                            placeholder={"Immediate\nWithin 15 days\nWithin 30 days"}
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
                  disabled={form.screeningQuestions.length >= screeningQuestionLimit}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-orange-200 px-4 py-3 text-sm font-black text-orange-600 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  Add question ({Math.max(screeningQuestionLimit - form.screeningQuestions.length, 0)} remaining)
                </button>
              ) : null}
            </div>
          </Section>

          {form.jobType === "internship" ? (
            <Section title="Internship details" description="Extra fields for internship listings." icon={CheckCircle2}>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Duration in months" error={fieldErrors.durationMonths}>
                  <TextInput
                    type="number"
                    min="1"
                    max="24"
                    value={form.durationMonths}
                    onChange={(event) => updateField("durationMonths", event.target.value)}
                    placeholder="3"
                  />
                </Field>
                <Field label="Application deadline">
                  <TextInput
                    type="date"
                    value={form.applicationDeadline}
                    onChange={(event) => updateField("applicationDeadline", event.target.value)}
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
            </Section>
          ) : null}
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <div className="rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-500">Preview</p>
            <h2 className="mt-3 text-xl font-black text-slate-950">{form.title || "Job title preview"}</h2>
            <p className="mt-2 text-sm text-slate-500">
              {selectedJobType} · {workModeOptions.find((option) => option.value === form.workMode)?.label}
            </p>
            <div className="mt-5 space-y-3 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-orange-500" />
                {form.city || "City"}{form.state ? `, ${form.state}` : ""}
              </div>
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-orange-500" />
                {form.salaryDisclosed
                  ? `${form.salaryMin || "Min"} - ${form.salaryMax || "Max"} / ${form.salaryPeriod}`
                  : "Salary not disclosed"}
              </div>
              <div className="flex items-center gap-2">
                <BriefcaseBusiness className="h-4 w-4 text-orange-500" />
                {form.openings || 1} opening{Number(form.openings || 1) === 1 ? "" : "s"}
              </div>
            </div>
            {form.skills.length ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {form.skills.slice(0, 8).map((skill) => (
                  <span key={skill} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {skill}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="mt-6 grid gap-3">
              <button
                type="submit"
                data-mode="publish"
                onClick={() => setSubmitMode("publish")}
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:from-orange-600 hover:to-orange-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting && submitMode === "publish" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {submitting && submitMode === "publish" ? "Submitting..." : "Submit for Review"}
              </button>
              <button
                type="submit"
                data-mode="draft"
                onClick={() => setSubmitMode("draft")}
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-white px-5 py-3 text-sm font-black text-orange-600 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting && submitMode === "draft" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                {submitting && submitMode === "draft" ? "Saving draft..." : "Save Draft"}
              </button>
            </div>
            <p className="mt-3 text-center text-xs text-slate-500">
              Submission uses 1 job credit after backend validation. Drafts do not consume credits or appear publicly.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
