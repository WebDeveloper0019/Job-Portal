"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
  GraduationCap,
  IndianRupee,
  Loader2,
  MapPin,
  Plus,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { readApiJson } from "@/lib/apiErrors";
import OpportunityTitleCombobox from "@/components/jobs/OpportunityTitleCombobox";
import VisualDescriptionEditor from "@/components/jobs/VisualDescriptionEditor";
import ConnectedLocationFields from "@/components/location/ConnectedLocationFields";
import RecruiterDatePicker from "@/components/recruiters/RecruiterDatePicker";
import { focusFirstInvalidField } from "@/lib/formValidation";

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
];

const TAG_SUGGESTIONS = [
  "Urgent hiring", "Immediate joining", "Hotel", "Restaurant", "Fine dining", "Cloud kitchen",
  "Quick service restaurant", "Full time", "Part time", "Night shift", "Staff meals",
  "Accommodation", "Fresher friendly",
];

const RESPONSIBILITY_SUGGESTIONS = [
  "Prepare and organize the workstation before service",
  "Follow recipes, portion standards and presentation guidelines",
  "Maintain food safety, hygiene and cleaning standards",
  "Coordinate with the kitchen and service team",
  "Monitor ingredients and report low stock",
];

const REQUIREMENT_SUGGESTIONS = [
  "Relevant hospitality experience preferred",
  "Basic knowledge of food safety and hygiene",
  "Ability to work in a fast-paced environment",
  "Comfortable with rotational shifts and weekends",
  "Good teamwork and communication skills",
];

const BENEFIT_SUGGESTIONS = [
  "Staff meals provided",
  "Uniform provided",
  "Performance incentives",
  "Accommodation assistance",
  "Paid leave",
  "Training and career growth opportunities",
  "Employee discounts",
  "Transport for late shifts",
];

const DEFAULT_APPLICATION_QUESTIONS = {
  job: [
    "How many years of relevant hospitality experience do you have?",
    "When can you join?",
    "Are you comfortable with rotational or late shifts?",
    "What is your expected salary?",
  ],
  internship: [
    "What are you currently studying or recently completed?",
    "When can you start the internship?",
    "How long are you available for this internship?",
    "Why do you want this internship?",
  ],
};

const experienceLevelOptions = [
  { value: "any", label: "Any experience" },
  { value: "fresher", label: "Fresher" },
  { value: "experienced", label: "Experienced" },
];

const initialForm = {
  outletId: "",
  title: "",
  canonicalRoleId: "",
  titleMode: "custom",
  customTitle: "",
  category: "chef",
  jobType: "full_time",
  workMode: "onsite",
  city: "",
  state: "",
  address: "",
  salaryMin: "",
  salaryMax: "",
  salaryPeriod: "monthly",
  salaryDisclosed: true,
  experienceLevel: "any",
  experienceMin: "0",
  experienceMax: "",
  openings: "1",
  skills: [],
  tags: [],
  description: "",
  responsibilities: [""],
  requirements: [""],
  benefits: [""],
  screeningQuestions: [],
  durationMonths: "",
  applicationDeadline: "",
  certificateProvided: false,
  letterOfRecommendation: false,
  prePlacementOffer: false,
  socialPromotionAllowed: true,
};

const splitLines = (value) =>
  String(value || "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

const cleanList = (value) => (Array.isArray(value) ? value : splitLines(value))
  .map((item) => String(item || "").trim())
  .filter(Boolean);

const normalizeQuestionText = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();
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

const toTitleCase = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

const normalizeMessage = (error) => {
  const message = error?.message || "Unable to publish this job right now.";
  if (/verify|verification/i.test(message)) {
    return {
      text: "Complete recruiter onboarding before publishing jobs.",
      actionLabel: "Go to Onboarding",
      actionHref: "/recruiter/onboarding",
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
    <label data-validation-field data-validation-error={error ? "true" : undefined} className={`block ${error ? "rounded-2xl ring-2 ring-red-300" : ""}`}>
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

function TagInput({ label, value, onChange, placeholder, hint, suggestions = [], onQuery }) {
  const [draft, setDraft] = useState("");

  const addItem = (nextValue = draft) => {
    const clean = toTitleCase(nextValue);
    if (!clean || value.some((item) => item.toLowerCase() === clean.toLowerCase())) return;
    onChange([...value, clean]);
    setDraft("");
  };

  const visibleSuggestions = suggestions
    .map((item) => typeof item === "string" ? item : item?.name)
    .filter(Boolean)
    .filter((item) => !value.some((entry) => entry.toLowerCase() === item.toLowerCase()))
    .filter((item) => !draft.trim() || item.toLowerCase().includes(draft.trim().toLowerCase()))
    .slice(0, 8);

  return (
    <div className="relative">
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
            onChange={(event) => {
              setDraft(event.target.value);
              onQuery?.(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                addItem();
              }
            }}
            onBlur={() => window.setTimeout(() => addItem(), 120)}
            placeholder={placeholder}
            className="min-w-44 flex-1 px-2 py-2 text-sm outline-none"
          />
        </div>
      </div>
      {visibleSuggestions.length ? (
        <div className="mt-2 flex flex-wrap gap-2" aria-label={`${label} suggestions`}>
          {visibleSuggestions.map((item) => (
            <button
              key={item}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => addItem(item)}
              className="rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 hover:border-orange-300 hover:bg-orange-100"
            >
              + {item}
            </button>
          ))}
        </div>
      ) : null}
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </div>
  );
}
function ListEditor({ label, items, onChange, suggestions, hint }) {
  const updateItem = (index, nextValue) => onChange(items.map((item, itemIndex) => itemIndex === index ? nextValue : item));
  const removeItem = (index) => onChange(items.filter((_, itemIndex) => itemIndex !== index));
  const addSuggestion = (suggestion) => {
    if (items.some((item) => item.trim().toLowerCase() === suggestion.toLowerCase())) return;
    onChange([...items.filter((item) => item.trim()), suggestion]);
  };

  return (
    <div>
      <span className="mb-2 block text-sm font-semibold text-slate-800">{label}</span>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={`${label}-${index}`} className="flex items-center gap-2">
            <span className="w-6 shrink-0 text-center text-sm font-bold text-orange-500">{index + 1}.</span>
            <TextInput value={item} onChange={(event) => updateItem(index, event.target.value)} placeholder={`Add ${label.toLowerCase()} point`} />
            <button type="button" onClick={() => removeItem(index)} className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${label.toLowerCase()} point ${index + 1}`}>
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...items, ""])} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-orange-600 hover:text-orange-700">
        <Plus className="h-4 w-4" /> Add your own point
      </button>
      <div className="mt-3 flex flex-wrap gap-2">
        {suggestions.filter((suggestion) => !items.some((item) => item.trim().toLowerCase() === suggestion.toLowerCase())).slice(0, 5).map((suggestion) => (
          <button key={suggestion} type="button" onClick={() => addSuggestion(suggestion)} className="rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-left text-xs font-semibold text-orange-700 hover:bg-orange-100">
            + {suggestion}
          </button>
        ))}
      </div>
      {hint ? <span className="mt-2 block text-xs text-slate-500">{hint}</span> : null}
    </div>
  );
}

function Section({ title, description, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="rounded-xl bg-orange-50 p-2.5 text-orange-600">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-black text-slate-950">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function PostingTypeSwitch({ value, onChange }) {
  const options = [
    {
      value: "job",
      label: "Job",
      description: "Full-time, part-time, contract or temporary hiring",
      icon: BriefcaseBusiness,
    },
    {
      value: "internship",
      label: "Internship",
      description: "Training roles with duration and internship benefits",
      icon: GraduationCap,
    },
  ];

  return (
    <div className="grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 sm:grid-cols-2">
      {options.map((option) => {
        const Icon = option.icon;
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`flex min-h-20 items-start gap-3 rounded-xl border px-4 py-3 text-left transition ${
              active
                ? "border-orange-300 bg-white text-slate-950 shadow-sm"
                : "border-transparent text-slate-600 hover:bg-white"
            }`}
            aria-pressed={active}
          >
            <span className={`rounded-lg p-2 ${active ? "bg-orange-50 text-orange-600" : "bg-white text-slate-400"}`}>
              <Icon className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-sm font-black">{option.label}</span>
              <span className="mt-1 block text-xs leading-5 text-slate-500">{option.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function NewRecruiterJobPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState(() => ({
    ...initialForm,
    jobType: searchParams.get("type") === "internship" ? "internship" : initialForm.jobType,
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitMode, setSubmitMode] = useState("publish");
  const [planName, setPlanName] = useState(null);
  const [accountMode, setAccountMode] = useState("normal");
  const [outlets, setOutlets] = useState([]);
  const [suggestions, setSuggestions] = useState({ cities: [], skills: [] });
  const suggestionTimersRef = useRef({});

  useEffect(() => {
    let active = true;
    const loadPlan = async () => {
      try {
        const response = await apiFetch("/recruiter/profile");
        const result = await readApiJson(response, "Unable to load recruiter plan.");
        if (active) {
          const recruiter = result.data?.recruiter || {};
          const mode = recruiter.accountMode || "normal";
          setPlanName(recruiter.plan?.name || "Free");
          setAccountMode(mode);
          const companyId = recruiter.company?._id || recruiter.company;
          if (companyId && mode !== "normal") {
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
  const defaultQuestions = DEFAULT_APPLICATION_QUESTIONS[form.jobType === "internship" ? "internship" : "job"];

  useEffect(() => () => {
    Object.values(suggestionTimersRef.current).forEach((timer) => window.clearTimeout(timer));
  }, []);

  const requestSuggestions = (key, type, query) => {
    window.clearTimeout(suggestionTimersRef.current[key]);
    if (!String(query || "").trim()) return;
    suggestionTimersRef.current[key] = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ type, q: String(query).trim(), country: "India", limit: "12" });
        const response = await apiFetch(`/master-data/search?${params.toString()}`);
        const result = await readApiJson(response, "Unable to load suggestions.");
        setSuggestions((current) => ({ ...current, [key]: result.data?.suggestions || [] }));
      } catch {
        setSuggestions((current) => ({ ...current, [key]: [] }));
      }
    }, 220);
  };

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

  const switchPostingType = (nextType) => {
    setForm((current) => {
      const jobType = nextType === "internship"
        ? "internship"
        : current.jobType === "internship"
          ? "full_time"
          : current.jobType;
      return {
        ...current,
        jobType,
        canonicalRoleId: "",
        titleMode: current.title ? "custom" : current.titleMode,
        customTitle: current.title,
      };
    });
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.durationMonths;
      return next;
    });
    const params = new URLSearchParams(searchParams.toString());
    if (nextType === "internship") params.set("type", "internship");
    else params.delete("type");
    const query = params.toString();
    router.replace(`/recruiter/jobs/new${query ? `?${query}` : ""}`, { scroll: false });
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
    const salaryMin = toNumberOrUndefined(form.salaryMin);
    const salaryMax = toNumberOrUndefined(form.salaryMax);
    if (salaryMin !== undefined && salaryMax !== undefined && salaryMax < salaryMin) {
      errors.salaryMax = "Maximum salary must be higher than minimum salary.";
    }
    if (form.experienceLevel !== "fresher") {
      const expMin = toNumberOrUndefined(form.experienceMin);
      const expMax = toNumberOrUndefined(form.experienceMax);
      if (expMin !== undefined && expMax !== undefined && expMax < expMin) {
        errors.experienceMax = "Maximum experience must be higher than minimum experience.";
      }
    }
    if (form.jobType === "internship" && !form.durationMonths) {
      errors.durationMonths = "Internship duration is required.";
    }
    const seenQuestions = new Set(defaultQuestions.map(normalizeQuestionText));
    for (const question of form.screeningQuestions) {
      const normalized = normalizeQuestionText(question.question);
      if (!normalized) continue;
      if (seenQuestions.has(normalized)) {
        errors.screeningQuestions = "Custom questions must be different from the default questions and from each other.";
        break;
      }
      seenQuestions.add(normalized);
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const buildPayload = () => {
    const payload = {
      title: form.title.trim(),
      canonicalRoleId: form.canonicalRoleId || undefined,
      titleMode: form.titleMode,
      customTitle: form.titleMode === "custom" ? form.customTitle.trim() || form.title.trim() : undefined,
      outletId: accountMode === "normal" ? undefined : form.outletId || undefined,
      category: form.category,
      jobType: form.jobType,
      workMode: "onsite",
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
        min: form.experienceLevel === "fresher" ? 0 : toNumberOrUndefined(form.experienceMin) ?? 0,
        max: form.experienceLevel === "fresher" ? 0 : toNumberOrUndefined(form.experienceMax),
        level: form.experienceLevel,
      },
      openings: toNumberOrUndefined(form.openings) ?? 1,
      skills: form.skills.map(toTitleCase),
      tags: form.tags.map(toTitleCase),
      description: form.description.trim(),
      responsibilities: cleanList(form.responsibilities),
      requirements: cleanList(form.requirements),
      benefits: cleanList(form.benefits),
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
        learningOutcomes: cleanList(form.benefits),
      };
    }

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError(null);
    const action = event.nativeEvent?.submitter?.dataset?.mode || submitMode;
    setSubmitMode(action);
    const shouldPublish = action !== "draft";
    if (!validate({ publish: shouldPublish })) {
      focusFirstInvalidField(formRef.current);
      return;
    }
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
      const serverFieldErrors = error.fieldErrors || {};
      setFieldErrors(serverFieldErrors);
      setSubmitError(normalizeMessage(error));
      if (Object.keys(serverFieldErrors).length) focusFirstInvalidField(formRef.current);
      else window.scrollTo({ top: 0, behavior: "smooth" });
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
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <Link
              href="/recruiter/dashboard"
              className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to dashboard
            </Link>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-500">
              {form.jobType === "internship" ? "Create internship" : "Create job post"}
            </p>
            <h1 className="mt-2 text-2xl font-black text-slate-950">
              {form.jobType === "internship" ? "Post an internship" : "Post a new job"}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              Keep it clear and focused. You can switch the posting type here if you opened this page by mistake.
            </p>
          </div>
          <div className="rounded-xl border border-orange-100 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">
            Plan and verification checked on publish
          </div>
        </div>
        <div className="mt-5">
          <PostingTypeSwitch
            value={form.jobType === "internship" ? "internship" : "job"}
            onChange={switchPostingType}
          />
        </div>
      </div>

      {form.jobType === "internship" ? (
        <div className="rounded-2xl border border-orange-100 bg-orange-50/60 px-4 py-3 text-sm font-semibold text-orange-800">
          Internship mode is active. Duration and internship benefits will appear near the end of the form.
        </div>
      ) : null}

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

      <form ref={formRef} noValidate onSubmit={handleSubmit} className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Section
            title="Role basics"
            description={form.jobType === "internship" ? "Start with the internship title and department." : "Start with the role title, department and employment type."}
            icon={BriefcaseBusiness}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={form.jobType === "internship" ? "Internship title" : "Job title"} error={fieldErrors.title}>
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
                  placeholder="Example: Commis Chef"
                />
              </Field>
              <Field label="Hospitality department">
                <SelectInput value={form.category} onChange={(event) => updateField("category", event.target.value)}>
                  {categoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              {form.jobType !== "internship" ? (
                <Field label="Employment type">
                  <SelectInput value={form.jobType} onChange={(event) => {
                    const jobType = event.target.value;
                    setForm((current) => ({
                      ...current,
                      jobType,
                      canonicalRoleId: "",
                      titleMode: current.title ? "custom" : current.titleMode,
                      customTitle: current.title,
                    }));
                  }}>
                    {jobTypeOptions.filter((option) => option.value !== "internship").map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              ) : (
                <div className="rounded-2xl border border-orange-100 bg-orange-50 px-4 py-3">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-orange-600">Posting type</p>
                  <p className="mt-1 text-sm font-black text-slate-900">Internship</p>
                </div>
              )}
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
              {accountMode !== "normal" && outlets.length ? (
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
              <div className="md:col-span-2">
                <ConnectedLocationFields
                  value={{ city: form.city, state: form.state, country: "India", countryCode: "IN" }}
                  errors={{ city: fieldErrors.city, state: fieldErrors.state }}
                  onChange={(location) => {
                    updateField("city", location.city || "");
                    updateField("state", location.state || "");
                  }}
                />
              </div>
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
              <Field label="Experience level">
                <SelectInput
                  value={form.experienceLevel}
                  onChange={(event) => {
                    const level = event.target.value;
                    setForm((current) => ({
                      ...current,
                      experienceLevel: level,
                      ...(level === "fresher" ? { experienceMin: "0", experienceMax: "0" } : {}),
                    }));
                  }}
                >
                  {experienceLevelOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              {form.experienceLevel !== "fresher" ? (
                <>
                  <Field label="Minimum experience (years)">
                    <TextInput type="number" min="0" value={form.experienceMin} onChange={(event) => updateField("experienceMin", event.target.value)} placeholder="0" />
                  </Field>
                  <Field label="Maximum experience (years)" error={fieldErrors.experienceMax}>
                    <TextInput type="number" min="0" value={form.experienceMax} onChange={(event) => updateField("experienceMax", event.target.value)} placeholder="3" />
                  </Field>
                </>
              ) : null}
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
                suggestions={suggestions.skills}
                onQuery={(query) => requestSuggestions("skills", "skill", query)}
              />
              <TagInput
                label="Search tags"
                value={form.tags}
                onChange={(value) => updateField("tags", value)}
                placeholder="Type tag and press Enter"
                hint="Tags help matching. Example: urgent, hotel, fine-dining"
                suggestions={TAG_SUGGESTIONS}
              />
              <Field label="Job description" error={fieldErrors.description}>
                <VisualDescriptionEditor
                  value={form.description}
                  onChange={(value) => updateField("description", value)}
                  placeholder="Describe the role, team, shift, growth path, and who should apply."
                  maxLength={5000}
                />
              </Field>
              <ListEditor label="Responsibilities" items={form.responsibilities} onChange={(value) => updateField("responsibilities", value)} suggestions={RESPONSIBILITY_SUGGESTIONS} hint="Choose a suggestion or add your own point." />
              <ListEditor label="Requirements" items={form.requirements} onChange={(value) => updateField("requirements", value)} suggestions={REQUIREMENT_SUGGESTIONS} hint="Only include requirements that are truly necessary." />
              <ListEditor
                label="Benefits"
                items={form.benefits}
                onChange={(value) => updateField("benefits", value)}
                suggestions={BENEFIT_SUGGESTIONS}
                hint="Choose the benefits you actually provide or add your own. Leave it empty if there are no benefits."
              />
            </div>
          </Section>

          <Section
            title="Application questions"
            description="Ask candidates role-specific questions before they apply."
            icon={CheckCircle2}
          >
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-black text-slate-900">Default questions</p>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-500">Always included</span>
                </div>
                <ol className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                  {defaultQuestions.map((question, index) => (
                    <li key={question} className="flex gap-2"><span className="font-bold text-orange-500">{index + 1}.</span><span>{question}</span></li>
                  ))}
                </ol>
              </div>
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
              {fieldErrors.screeningQuestions ? (
                <p data-validation-error="true" role="alert" className="text-sm font-semibold text-red-600">{fieldErrors.screeningQuestions}</p>
              ) : null}
              {form.screeningQuestions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/40 p-4 text-sm text-slate-600">
                  No custom questions added. The default questions above will still appear when candidates apply.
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
                <Field
                  label="Application deadline"
                  hint="Choose the last date candidates can apply."
                >
                  <RecruiterDatePicker
                    id="new-internship-application-deadline"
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
            </Section>
          ) : null}

          <Section title="External promotion" description="Let KitchenJobs bring more relevant candidates to this listing." icon={BriefcaseBusiness}>
            <label className="flex items-start gap-3 rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-4 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form.socialPromotionAllowed)}
                onChange={(event) => updateField("socialPromotionAllowed", event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-orange-600"
              />
              <span><strong className="block text-slate-900">Allow KitchenJobs to promote this opportunity</strong><span className="mt-1 block leading-6">KitchenJobs may format and share this approved listing through its official social-media pages and approved distribution channels. Candidates will return to KitchenJobs to view details and apply. Private recruiter contact details are never included.</span></span>
            </label>
          </Section>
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
                {submitting && submitMode === "publish" ? "Processing..." : "Publish"}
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
              Most jobs and internships become active within 1 to 2 hours. One credit is used only when the post becomes live.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
