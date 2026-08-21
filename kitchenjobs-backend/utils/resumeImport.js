import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import ApiError from "./ApiError.js";

const normalize = (text) => String(text || "").replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
const sectionAliases = new Map([
  ["summary", ["professional summary", "profile", "about me", "objective", "career objective"]],
  ["experience", ["work experience", "employment", "experience", "professional experience"]],
  ["internships", ["internship", "internships", "industrial training"]],
  ["education", ["education", "academic background", "academics"]],
  ["projects", ["projects", "academic projects", "project experience"]],
  ["skills", ["skills", "technical skills", "core competencies", "key skills"]],
  ["certifications", ["certifications", "certificates", "training and certifications"]],
  ["languages", ["languages", "language proficiency"]],
]);

const headingKey = (line) => {
  const normalized = line.toLowerCase().replace(/[:|]+$/, "").trim();
  for (const [key, aliases] of sectionAliases) if (aliases.includes(normalized)) return key;
  return "";
};

const splitList = (value) => [...new Set(String(value || "").split(/[,•|;\n]/).map((item) => item.replace(/^[-–—]\s*/, "").trim()).filter(Boolean))].slice(0, 40);

const sectionEntry = (text, kind) => {
  const blocks = text.split(/\n\s*\n/).map(normalize).filter(Boolean).slice(0, 12);
  return blocks.map((block) => {
    const lines = block.split("\n").filter(Boolean);
    if (kind === "projects") return { name: lines[0] || "", role: "", description: lines.slice(1).join(" "), skills: [], date: "", achievements: [] };
    if (kind === "education") return { course: lines[0] || "", institute: lines[1] || "", city: "", year: lines.find((line) => /\b(?:19|20)\d{2}\b/.test(line)) || "" };
    return { title: lines[0] || "", company: lines[1] || "", city: "", startDate: "", endDate: "", currentlyWorking: false, description: lines.slice(2).join(" ") || lines.slice(1).join(" "), achievements: [] };
  });
};

export const mapResumeTextToDraft = (source) => {
  const text = normalize(source);
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const sections = {};
  let current = "header";
  for (const line of lines) {
    const key = headingKey(line);
    if (key) { current = key; sections[current] ||= []; continue; }
    sections[current] ||= [];
    sections[current].push(line);
  }
  const header = sections.header || [];
  const email = text.match(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[A-Za-z]{2,}/u)?.[0] || "";
  const phone = text.match(/(?:\+?91[-\s]?)?[6-9]\d{9}/)?.[0] || "";
  return {
    name: header.find((line) => !line.includes("@") && !/\d{7,}/.test(line) && line.length <= 100) || "",
    headline: header.filter((line) => line !== email && line !== phone)[1] || "",
    city: "",
    phone,
    email,
    summary: (sections.summary || []).join(" ").slice(0, 2000),
    skills: splitList((sections.skills || []).join("\n")),
    languages: splitList((sections.languages || []).join("\n")),
    experience: sectionEntry((sections.experience || []).join("\n"), "experience"),
    internships: sectionEntry((sections.internships || []).join("\n"), "internships"),
    education: sectionEntry((sections.education || []).join("\n"), "education"),
    projects: sectionEntry((sections.projects || []).join("\n"), "projects"),
    certifications: splitList((sections.certifications || []).join("\n")),
    training: [], achievements: [], extracurricularActivities: [],
  };
};

export const parseResumeUpload = async (file) => {
  let text = "";
  if (file.mimetype === "application/pdf") {
    const parser = new PDFParse({ data: file.buffer });
    try { text = (await parser.getText()).text; } finally { await parser.destroy(); }
  } else if (file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    text = (await mammoth.extractRawText({ buffer: file.buffer })).value;
  } else {
    throw new ApiError(400, "Only text-based PDF and DOCX resumes are supported.");
  }
  if (normalize(text).length < 40) {
    throw new ApiError(422, "This resume contains too little extractable text. Scanned or image-only PDFs require OCR and cannot be imported safely yet.", { code: "RESUME_OCR_REQUIRED" });
  }
  return { draft: mapResumeTextToDraft(text), extractedCharacters: normalize(text).length };
};
