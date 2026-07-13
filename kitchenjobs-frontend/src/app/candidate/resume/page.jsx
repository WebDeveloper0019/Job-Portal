"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  LayoutTemplate,
  Loader2,
  PenLine,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  WandSparkles,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";
import { getFriendlyErrorMessage, readApiJson } from "@/lib/apiErrors";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

const templates = [
  {
    id: "classic",
    name: "Classic Professional",
    tag: "Clean & formal",
    description: "A polished hotel-style layout for chefs, cooks and kitchen staff.",
    accent: "from-slate-800 to-slate-950",
    color: "#1F2937",
    background: "bg-[#F8FAFC]",
    layout: "classic",
    plan: "Free",
  },
  {
    id: "modern",
    name: "Executive Pro",
    tag: "Most popular",
    description: "A premium two-column resume with strong skills and experience focus.",
    accent: "from-white to-slate-50",
    color: "#111827",
    background: "bg-[#F8FAFC]",
    layout: "modern",
    plan: "PRO",
  },
  {
    id: "compact",
    name: "ATS Compact",
    tag: "Recruiter friendly",
    description: "A simple ATS-readable structure for fast screening and job portals.",
    accent: "from-slate-700 to-slate-950",
    color: "#334155",
    background: "bg-[#F8FAFC]",
    layout: "compact",
    plan: "Free",
  },
  {
    id: "minimal",
    name: "Minimal Pro",
    tag: "Premium layout",
    description: "A sharp one-page resume with elegant sections and strong hierarchy.",
    accent: "from-[#0F172A] to-[#334155]",
    color: "#0F172A",
    background: "bg-[#F8FAFC]",
    layout: "minimal",
    plan: "PRO",
  },
];

const emptyDraft = {
  name: "",
  headline: "",
  city: "",
  phone: "",
  email: "",
  summary: "",
  skills: [],
  languages: [],
  experience: [
    {
      title: "",
      company: "",
      city: "",
      duration: "",
      description: "",
    },
  ],
  education: [
    {
      course: "",
      institute: "",
      city: "",
      year: "",
    },
  ],
  certifications: [],
};

const splitCsv = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const joinCsv = (items) => (Array.isArray(items) ? items.join(", ") : "");

const safeText = (value, fallback = "Not added") =>
  String(value || "").trim() || fallback;

const metaJoin = (items) => items.filter(Boolean).join(" â€¢ ");

const resumeTextClass = "text-[12.5px] leading-[1.58] text-slate-600";
const resumeMetaClass = "text-[10.5px] font-medium leading-[1.45] text-slate-500";
const resumeRoleClass = "text-[13px] font-bold leading-snug text-slate-950";

const formatSize = (bytes) =>
  bytes ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : "";

const formatMonthExperience = (months) => {
  const value = Number(months || 0);
  if (!value) return "";
  if (value < 12) return `${value} month${value === 1 ? "" : "s"}`;
  const years = Math.floor(value / 12);
  const remaining = value % 12;
  return remaining ? `${years} yr ${remaining} mo` : `${years} yr`;
};

const buildDraftFromCandidate = (candidate = {}) => ({
  ...emptyDraft,
  name: candidate.user?.name || "",
  headline:
    candidate.headline ||
    candidate.jobPreferences?.preferredRoles?.[0] ||
    "Hospitality Professional",
  city: candidate.currentCity || "",
  phone: candidate.user?.phone || "",
  email: candidate.user?.email || "",
  summary: candidate.bio || "",
  skills: candidate.skills || [],
  languages: candidate.languages || [],
  experience: candidate.experience?.length
    ? candidate.experience.map((item) => ({
        title: item.title || "",
        company: item.company || "",
        city: item.city || "",
        duration: item.currentlyWorking
          ? "Present"
          : formatMonthExperience(candidate.totalExperienceMonths),
        description: item.description || "",
      }))
    : emptyDraft.experience,
  education: candidate.education?.length
    ? candidate.education.map((item) => ({
        course: item.course || item.level || "",
        institute: item.institute || "",
        city: item.city || "",
        year: item.endYear || item.startYear || "",
      }))
    : emptyDraft.education,
});

function Field({ label, value, onChange, placeholder, textarea = false }) {
  const className =
    "w-full rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-[#F97316] focus:bg-white focus:ring-4 focus:ring-orange-50";

  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
        {label}
      </span>
      {textarea ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={4}
          className={className}
        />
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={className}
        />
      )}
    </label>
  );
}

function TemplateCard({ template, selected, onSelect }) {
  const isPro = template.plan === "PRO";

  return (
    <button
      type="button"
      onClick={() => onSelect(template.id)}
      className={`group relative overflow-hidden rounded-[18px] border bg-white text-left shadow-[0_12px_35px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(15,23,42,0.16)] ${
        selected
          ? "border-slate-900 ring-4 ring-slate-100"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <span
        className={`absolute right-3 top-3 z-10 rounded-md border px-2.5 py-1 text-[10px] font-black uppercase tracking-wide shadow-sm ${
          isPro
            ? "border-slate-300 bg-slate-900 text-white"
            : "border-slate-200 bg-white text-slate-600"
        }`}
      >
        {template.plan}
      </span>

      <div className={`p-5 ${template.background}`}>
        <TemplateMiniPreview template={template} />
      </div>

      <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-4">
        <span className="flex h-12 w-full items-center justify-center rounded-full bg-slate-950 text-sm font-black text-white shadow-[0_12px_24px_rgba(15,23,42,0.20)] transition group-hover:bg-slate-800">
          {selected ? "Selected template" : "Choose template"}
        </span>
      </div>

      <div className="border-t border-slate-100 bg-white p-4 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-bold text-[#1F2937]">{template.name}</p>
            <p className="mt-1 text-xs font-semibold text-slate-600">{template.tag}</p>
          </div>
          {selected && <CheckCircle2 size={20} className="shrink-0 text-slate-900" />}
        </div>
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-gray-500">
          {template.description}
        </p>
      </div>
    </button>
  );
}

function TemplateMiniPreview({ template }) {
  if (template.layout === "modern") {
    return (
      <div className="mx-auto aspect-[0.707] w-full max-w-[320px] rounded-sm bg-white p-5 shadow-[0_14px_34px_rgba(15,23,42,0.12)]">
        <div className="border-b border-slate-200 pb-3 text-center">
          <div className="mx-auto mb-3 h-1 w-20 rounded-full bg-slate-900" />
          <div className="mx-auto h-2 w-24 rounded-full bg-slate-900" />
          <div className="mx-auto mt-2 h-1.5 w-40 rounded-full bg-slate-200" />
          <div className="mx-auto mt-1 h-1.5 w-32 rounded-full bg-slate-200" />
        </div>

        <div className="mt-4 grid h-[calc(100%-42px)] grid-cols-[0.8fr_1.2fr] gap-3">
          <aside className="space-y-3 bg-slate-50 p-3">
            {["Skills", "Languages", "Certifications", "Contact"].map((item) => (
              <MiniBlock key={item} titleWidth="w-14" lines={2} />
            ))}
          </aside>

          <main className="space-y-3">
            <MiniBlock titleWidth="w-20" lines={3} />
            <MiniTimeline />
            <MiniTimeline compact />
            <MiniBlock titleWidth="w-16" lines={2} />
          </main>
        </div>
      </div>
    );
  }

  if (template.layout === "minimal") {
    return (
      <div className="mx-auto aspect-[0.707] w-full max-w-[320px] rounded-sm bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.16)]">
        <div className="border-b-[3px] border-slate-900 pb-3">
          <div className="h-3 w-28 rounded-full bg-slate-950" />
          <div className="mt-2 h-1.5 w-44 rounded-full bg-slate-300" />
          <div className="mt-1 h-1.5 w-52 rounded-full bg-slate-200" />
        </div>
        <div className="mt-4 space-y-3">
          <MiniBlock titleWidth="w-14" lines={3} />
          <MiniBlock titleWidth="w-20" lines={2} />
          <MiniTimeline />
          <MiniTimeline compact />
          <MiniBlock titleWidth="w-16" lines={2} />
        </div>
      </div>
    );
  }

  if (template.layout === "compact") {
    return (
      <div className="mx-auto aspect-[0.707] w-full max-w-[320px] rounded-sm bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.14)]">
        <div className="border-b border-gray-200 pb-3">
          <div className="h-3 w-32 rounded-full bg-slate-900" />
          <div className="mt-2 h-2 w-48 rounded-full bg-slate-500" />
          <div className="mt-2 h-1.5 w-52 rounded-full bg-gray-200" />
        </div>
        <div className="mt-3 space-y-3">
          {["Summary", "Skills", "Experience", "Education", "Certification", "Languages"].map((item, index) => (
            <div key={item}>
              <div className="h-2 w-20 rounded-full bg-slate-700" />
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-200" />
              <div className={`mt-1 h-1.5 rounded-full bg-gray-200 ${index % 2 ? "w-3/4" : "w-5/6"}`} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto aspect-[0.707] w-full max-w-[320px] overflow-hidden rounded-sm bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.14)]">
      <div className="grid h-full grid-cols-[0.72fr_1.28fr] gap-3">
        <aside className="space-y-3 bg-slate-100 p-3">
          <div className="aspect-square rounded-sm bg-gradient-to-br from-slate-200 to-slate-300" />
          <MiniBlock titleWidth="w-12" lines={3} muted />
          <MiniBlock titleWidth="w-10" lines={3} muted />
          <MiniBlock titleWidth="w-14" lines={2} muted />
        </aside>
        <main>
          <div className="border-b-[3px] border-slate-900 pb-3">
            <div className="h-3 w-24 rounded-full bg-slate-900" />
            <div className="mt-1.5 h-2 w-28 rounded-full bg-slate-500" />
            <div className="mt-2 h-1.5 w-36 rounded-full bg-slate-200" />
          </div>
          <div className="mt-3 space-y-3">
            <MiniBlock titleWidth="w-16" lines={3} />
            <MiniTimeline />
            <MiniTimeline compact />
            <MiniBlock titleWidth="w-16" lines={2} />
          </div>
        </main>
      </div>
    </div>
  );
}

function MiniBlock({ titleWidth = "w-16", lines = 2, muted = false }) {
  return (
    <div>
      <div className={`h-2 rounded-full bg-slate-800 ${titleWidth}`} />
      <div className="mt-2 space-y-1">
        {Array.from({ length: lines }).map((_, index) => (
          <div
            key={index}
            className={`h-1.5 rounded-full ${
              muted ? "bg-slate-200" : "bg-slate-200"
            } ${index % 2 ? "w-4/5" : "w-full"}`}
          />
        ))}
      </div>
    </div>
  );
}

function MiniTimeline({ compact = false }) {
  return (
    <div>
      <div className="h-2 w-20 rounded-full bg-slate-800" />
      <div className="mt-2 border-l-2 border-slate-300 pl-2">
        <div className="h-2 w-28 rounded-full bg-slate-700" />
        <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200" />
        <div className="mt-1 h-1.5 w-10/12 rounded-full bg-slate-200" />
        {!compact && <div className="mt-1 h-1.5 w-8/12 rounded-full bg-slate-200" />}
      </div>
    </div>
  );
}

function ResumePreview({ draft, templateId }) {
  const selectedTemplate =
    templates.find((template) => template.id === templateId) || templates[0];
  const isCompact = templateId === "compact";
  const isModern = templateId === "modern";
  const isClassic = templateId === "classic";
  const isMinimal = templateId === "minimal";

  return (
    <div className="sticky top-28 rounded-[30px] border border-orange-100 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-[#F97316]">
            Live Preview
          </p>
          <h3 className="text-lg font-bold text-[#1F2937]">
            {selectedTemplate.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-orange-200 px-4 text-xs font-bold text-[#F97316] hover:bg-orange-50"
        >
          <Download size={15} />
          Print PDF
        </button>
      </div>

      {isClassic && (
        <article className="resume-print-area mx-auto min-h-[760px] overflow-hidden rounded-sm border border-gray-100 bg-white font-sans text-slate-800 shadow-inner">
          <div className="grid min-h-[760px] grid-cols-[0.72fr_1.28fr]">
            <aside className="bg-[#F1F5F9] p-8">
              <div className="mb-7 aspect-square overflow-hidden rounded-sm bg-gradient-to-br from-slate-200 to-slate-300" />
              <h2 className="text-[28px] font-black leading-[0.95] tracking-tight text-slate-950">
                {safeText(draft.name, "Your Name").split(" ")[0]}
              </h2>
              <h3 className="mt-1 text-[22px] font-black leading-none tracking-tight text-slate-800">
                {safeText(draft.name, "Your Name").split(" ").slice(1).join(" ") || "Candidate"}
              </h3>
              <p className="mt-3 text-[10.5px] font-bold uppercase leading-[1.45] tracking-[0.12em] text-slate-600">
                {safeText(draft.headline, "Hospitality Professional")}
              </p>

              <div className="mt-7 space-y-6">
                <PreviewSection title="Personal Info">
                  <div className="space-y-1.5 text-[11.5px] leading-[1.5] text-slate-600">
                    <p>{safeText(draft.phone, "Phone number")}</p>
                    <p>{safeText(draft.email, "Email address")}</p>
                    <p>{safeText(draft.city, "City")}</p>
                  </div>
                </PreviewSection>
                <PreviewSection title="Skills">
                  <ChipList items={draft.skills} compact />
                </PreviewSection>
                <PreviewSection title="Languages">
                  <ChipList items={draft.languages} compact />
                </PreviewSection>
              </div>
            </aside>

            <main className="space-y-6 p-8">
              <div className="h-1 w-40 rounded-full bg-slate-900" />
              <PreviewSection title="Profile Summary">
                <p className={resumeTextClass}>
                  {safeText(
                    draft.summary,
                    "Add a short summary about your hospitality experience, strengths and career goal."
                  )}
                </p>
              </PreviewSection>
              <ResumeExperience draft={draft} />
              <ResumeEducation draft={draft} />
              <PreviewSection title="Certification">
                <ChipList items={draft.certifications} compact />
              </PreviewSection>
            </main>
          </div>
        </article>
      )}

      {isMinimal && (
        <article className="resume-print-area mx-auto min-h-[760px] rounded-sm border border-gray-100 bg-white p-10 font-sans text-slate-800 shadow-inner">
          <header className="border-b-[4px] border-slate-950 pb-6">
            <h2 className="text-[30px] font-black uppercase leading-[1.05] tracking-tight text-slate-950">
              {safeText(draft.name, "Your Name")}
            </h2>
            <p className="mt-2 text-[13px] font-bold leading-snug text-slate-600">
              {safeText(draft.headline, "Hospitality Professional")}
            </p>
            <p className={`mt-3 ${resumeMetaClass}`}>
              {metaJoin([draft.city, draft.phone, draft.email])}
            </p>
          </header>
          <main className="mt-7 space-y-6">
            <PreviewSection title="Profile">
              <p className={resumeTextClass}>
                {safeText(
                  draft.summary,
                  "Add a short summary about your hospitality experience, strengths and career goal."
                )}
              </p>
            </PreviewSection>
            <PreviewSection title="Core Skills">
              <ChipList items={draft.skills} />
            </PreviewSection>
            <ResumeExperience draft={draft} />
            <ResumeEducation draft={draft} />
            <div className="grid gap-5 sm:grid-cols-2">
              <PreviewSection title="Languages">
                <ChipList items={draft.languages} compact />
              </PreviewSection>
              <PreviewSection title="Certifications">
                <ChipList items={draft.certifications} compact />
              </PreviewSection>
            </div>
          </main>
        </article>
      )}

      {!isClassic && !isMinimal && (
      <article
        className={`resume-print-area min-h-[760px] overflow-hidden rounded-sm border border-gray-100 bg-white font-sans text-slate-800 shadow-inner ${
          isCompact ? "p-8" : "p-0"
        }`}
      >
        {!isCompact && (
          <header className="border-b border-slate-200 bg-white p-8 text-slate-950">
            <div className="mb-5 h-1 w-28 rounded-full bg-slate-900" />
            <h2 className="text-[28px] font-black leading-[1.05] tracking-tight">{safeText(draft.name, "Your Name")}</h2>
            <p className="mt-1.5 text-[13px] font-semibold leading-snug text-slate-700">
              {safeText(draft.headline, "Hospitality Professional")}
            </p>
            <p className="mt-4 text-[10.5px] font-medium leading-[1.45] text-slate-500">
              {metaJoin([draft.city, draft.phone, draft.email])}
            </p>
          </header>
        )}

        {isCompact && (
          <header className="border-b border-gray-200 pb-5">
            <h2 className="text-[28px] font-black leading-[1.05] tracking-tight text-slate-950">
              {safeText(draft.name, "Your Name")}
            </h2>
            <p className="mt-1.5 text-[13px] font-bold leading-snug text-slate-700">
              {safeText(draft.headline, "Hospitality Professional")}
            </p>
            <p className={`mt-2 ${resumeMetaClass}`}>
              {metaJoin([draft.city, draft.phone, draft.email])}
            </p>
          </header>
        )}

        <div className={isModern ? "grid gap-0 md:grid-cols-[0.78fr_1.22fr]" : "space-y-6 p-8"}>
          {isModern && (
            <aside className="space-y-6 bg-slate-50 p-7">
              <PreviewSection title="Skills">
                <ChipList items={draft.skills} />
              </PreviewSection>
              <PreviewSection title="Languages">
                <ChipList items={draft.languages} />
              </PreviewSection>
              <PreviewSection title="Certifications">
                <ChipList items={draft.certifications} />
              </PreviewSection>
            </aside>
          )}

          <main className={isModern ? "space-y-6 p-7" : "space-y-6"}>
            <PreviewSection title="Professional Summary">
              <p className={resumeTextClass}>
                {safeText(
                  draft.summary,
                  "Add a short summary about your hospitality experience, strengths and career goal."
                )}
              </p>
            </PreviewSection>

            {!isModern && (
              <PreviewSection title="Core Skills">
                <ChipList items={draft.skills} />
              </PreviewSection>
            )}

            <ResumeExperience draft={draft} />

            <ResumeEducation draft={draft} />

            {!isModern && (
              <div className="grid gap-4 sm:grid-cols-2">
                <PreviewSection title="Languages">
                  <ChipList items={draft.languages} />
                </PreviewSection>
                <PreviewSection title="Certifications">
                  <ChipList items={draft.certifications} />
                </PreviewSection>
              </div>
            )}
          </main>
        </div>
      </article>
      )}
    </div>
  );
}

function ResumeExperience({ draft }) {
  return (
    <PreviewSection title="Work Experience">
      <div className="space-y-4">
        {draft.experience.map((item, index) => (
          <div
            key={`${item.title}-${index}`}
            className="border-l-2 border-slate-300 pl-4"
          >
            <p className={resumeRoleClass}>
              {safeText(item.title, "Job Title")}
            </p>
            <p className={`mt-0.5 ${resumeMetaClass}`}>
              {metaJoin([item.company, item.city, item.duration])}
            </p>
            <p className={`mt-2 ${resumeTextClass}`}>
              {safeText(item.description, "Add your key responsibilities and achievements.")}
            </p>
          </div>
        ))}
      </div>
    </PreviewSection>
  );
}

function ResumeEducation({ draft }) {
  return (
    <PreviewSection title="Education">
      <div className="space-y-3.5">
        {draft.education.map((item, index) => (
          <div key={`${item.course}-${index}`}>
            <p className={resumeRoleClass}>
              {safeText(item.course, "Course / Qualification")}
            </p>
            <p className={`mt-0.5 ${resumeMetaClass}`}>
              {metaJoin([item.institute, item.city, item.year])}
            </p>
          </div>
        ))}
      </div>
    </PreviewSection>
  );
}

function PreviewSection({ title, children }) {
  return (
    <section>
      <h4 className="mb-2.5 border-b border-slate-200 pb-1.5 text-[10.5px] font-black uppercase leading-none tracking-[0.16em] text-slate-700">
        {title}
      </h4>
      {children}
    </section>
  );
}

function ChipList({ items, compact = false }) {
  const list = Array.isArray(items) && items.length ? items : ["Add details"];
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((item) => (
        <span
          key={item}
          className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold leading-none ${
            compact ? "bg-white/70 text-slate-700" : "bg-slate-100 text-gray-700"
          }`}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function ResumePrintStyles() {
  return (
    <style jsx global>{`
      @page {
        size: A4;
        margin: 10mm;
      }

      @media print {
        html,
        body {
          background: #ffffff !important;
        }

        body * {
          visibility: hidden !important;
        }

        .resume-print-area,
        .resume-print-area * {
          visibility: visible !important;
        }

        .resume-print-area {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 190mm !important;
          min-height: 277mm !important;
          margin: 0 !important;
          border: 0 !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          print-color-adjust: exact;
          -webkit-print-color-adjust: exact;
        }
      }
    `}</style>
  );
}

export default function CandidateResumePage() {
  const { t } = useCandidateLanguage();
  const fileInputRef = useRef(null);
  const [resume, setResume] = useState(null);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("modern");
  const [draft, setDraft] = useState(emptyDraft);
  const [aiOptions, setAiOptions] = useState({
    targetRole: "Commis Chef",
    tone: "professional",
  });

  const completionScore = useMemo(() => {
    const checks = [
      draft.name,
      draft.headline,
      draft.city,
      draft.email || draft.phone,
      draft.summary,
      draft.skills.length,
      draft.experience.some((item) => item.title || item.company),
      draft.education.some((item) => item.course || item.institute),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [draft]);

  const updateDraft = (field, value) =>
    setDraft((current) => ({ ...current, [field]: value }));

  const updateArrayItem = (field, index, key, value) =>
    setDraft((current) => ({
      ...current,
      [field]: current[field].map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item
      ),
    }));

  const addArrayItem = (field, value) =>
    setDraft((current) => ({ ...current, [field]: [...current[field], value] }));

  const loadResume = async () => {
    const [resumeResponse, profileResponse] =
      await Promise.all([
        apiFetch("/candidate/resume"),
        apiFetch("/candidate/me"),
      ]);

    const resumeResult = await resumeResponse.json().catch(() => ({}));
    const profileResult = await profileResponse.json().catch(() => ({}));

    if (resumeResponse.ok) {
      setResume(
        resumeResult.data?.resume?.originalName ? resumeResult.data.resume : null
      );
    }
    if (profileResponse.ok && profileResult.data?.candidate) {
      setDraft(buildDraftFromCandidate(profileResult.data.candidate));
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadResume().catch(() => setMessage("Unable to load resume information."));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const uploadResume = async (file) => {
    if (!file) return;
    setBusy(true);
    setMessage("");
    const formData = new FormData();
    formData.append("resume", file);

    try {
      const response = await apiFetch("/candidate/resume/upload", {
        method: "POST",
        body: formData,
      });
      const result = await readApiJson(response, "Resume upload failed.");
      setResume(result.data?.resume || null);
      setMessage(result.message || "Resume uploaded successfully.");
    } catch (error) {
      setMessage(getFriendlyErrorMessage(error, "Resume upload failed."));
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openResume = () => {
    if (resume?.signedUrl) {
      window.open(resume.signedUrl, "_blank", "noopener,noreferrer");
    }
  };

  const generateWithAi = async () => {
    setAiBusy(true);
    setMessage("");

    try {
      const response = await apiFetch("/candidate/resume/ai", {
        method: "POST",
        body: JSON.stringify({
          resumeData: draft,
          targetRole: aiOptions.targetRole,
          tone: aiOptions.tone,
        }),
      });
      const result = await readApiJson(
        response,
        "AI Resume Pro is temporarily unavailable."
      );
      setDraft((current) => ({
        ...current,
        ...result.data?.resumeDraft,
      }));
      setMessage("AI Resume Pro improved your draft. Review before downloading.");
    } catch (error) {
      setMessage(
        getFriendlyErrorMessage(
          error,
          "AI Resume Pro is temporarily unavailable."
        )
      );
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <ResumePrintStyles />
      <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-orange-100/60 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#F97316]">
              <Sparkles size={16} />
              {t("resumeStudio")}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">
              {t("resumeHeroTitle")}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
              Choose a free template, edit your details, preview instantly, or
              use AI Resume Pro to improve your resume wording.
            </p>
          </div>
          <div className="rounded-2xl bg-orange-50 px-5 py-4 text-sm">
            <p className="font-black text-[#F97316]">{completionScore}% {t("ready")}</p>
            <p className="mt-1 text-xs font-medium text-gray-500">
              {t("resumeReadyText")}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1fr_520px]">
        <div className="space-y-8">
          <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
                  <LayoutTemplate size={24} />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-[#F97316]">
                    {t("templateGallery")}
                  </p>
                  <h2 className="text-xl font-bold text-[#1F2937]">
                    {t("chooseResumeDesign")}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {t("resumeDesignText")}
                  </p>
                </div>
              </div>
              <div className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-xs font-black text-emerald-700">
                <CheckCircle2 size={15} />
                {t("freeProTemplates")}
              </div>
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {templates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  selected={selectedTemplate === template.id}
                  onSelect={setSelectedTemplate}
                />
              ))}
            </div>
          </section>

          <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-[#F97316]">
                <PenLine size={23} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#1F2937]">
                  {t("resumeDetails")}
                </h2>
                <p className="text-sm text-gray-500">
                  {t("resumeDetailsText")}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Field label={t("fullName")} value={draft.name} onChange={(value) => updateDraft("name", value)} placeholder="Rahul Sharma" />
              <Field label={t("headline")} value={draft.headline} onChange={(value) => updateDraft("headline", value)} placeholder="Commis Chef | Indian Cuisine" />
              <Field label={t("city")} value={draft.city} onChange={(value) => updateDraft("city", value)} placeholder="Delhi" />
              <Field label={t("phone")} value={draft.phone} onChange={(value) => updateDraft("phone", value)} placeholder="+91 98765 43210" />
              <Field label={t("email")} value={draft.email} onChange={(value) => updateDraft("email", value)} placeholder="you@example.com" />
              <Field label={t("skillsComma")} value={joinCsv(draft.skills)} onChange={(value) => updateDraft("skills", splitCsv(value))} placeholder="Food prep, Tandoor, Hygiene" />
              <div className="md:col-span-2">
                <Field label={t("professionalSummary")} value={draft.summary} onChange={(value) => updateDraft("summary", value)} placeholder="Write 3-4 lines about your experience and strengths." textarea />
              </div>
              <Field label={t("languagesComma")} value={joinCsv(draft.languages)} onChange={(value) => updateDraft("languages", splitCsv(value))} placeholder="Hindi, English" />
              <Field label={t("certificationsComma")} value={joinCsv(draft.certifications)} onChange={(value) => updateDraft("certifications", splitCsv(value))} placeholder="FSSAI, Food Safety" />
            </div>
          </section>

          <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#1F2937]">{t("experience")}</h2>
            <div className="mt-5 space-y-5">
              {draft.experience.map((item, index) => (
                <div key={index} className="rounded-3xl border border-orange-100 bg-[#FFFCFA] p-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label={t("role")} value={item.title} onChange={(value) => updateArrayItem("experience", index, "title", value)} placeholder="Commis Chef" />
                    <Field label={t("company")} value={item.company} onChange={(value) => updateArrayItem("experience", index, "company", value)} placeholder="Taj Hotel" />
                    <Field label={t("city")} value={item.city} onChange={(value) => updateArrayItem("experience", index, "city", value)} placeholder="Mumbai" />
                    <Field label={t("duration")} value={item.duration} onChange={(value) => updateArrayItem("experience", index, "duration", value)} placeholder="2022 - Present" />
                    <div className="md:col-span-2">
                      <Field label={t("responsibilities")} value={item.description} onChange={(value) => updateArrayItem("experience", index, "description", value)} placeholder="Prepared mise en place, supported live kitchen operations..." textarea />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addArrayItem("experience", emptyDraft.experience[0])}
              className="mt-4 rounded-xl border border-orange-200 px-4 py-2 text-sm font-bold text-[#F97316] hover:bg-orange-50"
            >
              {t("addExperience")}
            </button>
          </section>

          <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#1F2937]">{t("education")}</h2>
            <div className="mt-5 space-y-5">
              {draft.education.map((item, index) => (
                <div key={index} className="rounded-3xl border border-orange-100 bg-[#FFFCFA] p-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label={t("course")} value={item.course} onChange={(value) => updateArrayItem("education", index, "course", value)} placeholder="Diploma in Hotel Management" />
                    <Field label={t("institute")} value={item.institute} onChange={(value) => updateArrayItem("education", index, "institute", value)} placeholder="Institute name" />
                    <Field label={t("city")} value={item.city} onChange={(value) => updateArrayItem("education", index, "city", value)} placeholder="Delhi" />
                    <Field label={t("year")} value={item.year} onChange={(value) => updateArrayItem("education", index, "year", value)} placeholder="2024" />
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addArrayItem("education", emptyDraft.education[0])}
              className="mt-4 rounded-xl border border-orange-200 px-4 py-2 text-sm font-bold text-[#F97316] hover:bg-orange-50"
            >
              {t("addEducation")}
            </button>
          </section>

          <section className="overflow-hidden rounded-[30px] border border-orange-100 bg-white shadow-sm">
            <div className="bg-gradient-to-br from-[#111827] via-[#1F2937] to-[#F97316] p-6 text-white">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-black uppercase tracking-wide">
                <Bot size={15} />
                AI Resume Pro
              </p>
              <h2 className="mt-4 text-2xl font-black">Let AI improve your resume</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80">
                Pro users can generate ATS-friendly summary, polished bullet points,
                stronger skills and recruiter-ready wording from their profile.
              </p>
            </div>
            <div className="grid gap-4 p-6 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <Field label="Target role" value={aiOptions.targetRole} onChange={(value) => setAiOptions((current) => ({ ...current, targetRole: value }))} placeholder="Sous Chef" />
              <Field label="Tone" value={aiOptions.tone} onChange={(value) => setAiOptions((current) => ({ ...current, tone: value }))} placeholder="professional" />
              <button
                type="button"
                onClick={generateWithAi}
                disabled={aiBusy}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#F97316] px-6 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:opacity-60"
              >
                {aiBusy ? <Loader2 size={17} className="animate-spin" /> : <WandSparkles size={17} />}
                {aiBusy ? "Generating..." : "Generate with AI"}
              </button>
            </div>
          </section>

          <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-50 text-[#F97316]">
                  <FileText size={30} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#1F2937]">
                    {resume?.originalName || "Uploaded Resume"}
                  </h2>
                  <p className="mt-2 text-sm text-gray-500">
                    {resume
                      ? `Uploaded on ${new Date(resume.uploadedAt).toLocaleDateString("en-IN")} â€¢ ${resume.fileType || "Document"} â€¢ ${formatSize(resume.size)}`
                      : "Upload your existing PDF/DOC resume if you already have one."}
                  </p>
                  <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
                    <ShieldCheck size={14} />
                    Secure file validation enabled
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={openResume} disabled={!resume?.signedUrl} className="inline-flex h-11 items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 text-sm font-semibold text-[#F97316] hover:bg-orange-50 disabled:opacity-50">
                  <Eye size={16} />
                  Preview
                </button>
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F97316] px-5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60">
                  <RefreshCw size={16} />
                  {resume ? "Replace Resume" : "Upload Resume"}
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              onChange={(event) => uploadResume(event.target.files?.[0])}
            />
            {message && (
              <p className="mt-5 rounded-2xl bg-orange-50 px-4 py-3 text-sm font-semibold text-gray-700">
                {message}
              </p>
            )}
          </section>
        </div>

        <ResumePreview draft={draft} templateId={selectedTemplate} />
      </div>
    </div>
  );
}
