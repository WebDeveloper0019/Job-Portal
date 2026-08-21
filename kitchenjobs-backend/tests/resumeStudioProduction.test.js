import assert from "node:assert/strict";
import test from "node:test";
import { PDFParse } from "pdf-parse";
import Candidate from "../models/Candidate.js";
import { generateResumePdf } from "../utils/resumePdf.js";
import {
  FREE_AI_GENERATIONS_PER_DAY,
  FREE_RESUME_DOWNLOADS_PER_DAY,
  getResumeUsage,
} from "../utils/resumeUsage.js";
import { mapResumeTextToDraft } from "../utils/resumeImport.js";

const longDraft = {
  name: "Aarav Sharma",
  headline: "Hospitality Intern",
  city: "New Delhi",
  email: "aarav@example.com",
  phone: "+91 9876543210",
  summary: "Hospitality student seeking an internship while building practical guest-service and kitchen operations skills.",
  skills: ["Guest relations", "Food safety", "MS Office", "Teamwork"],
  languages: ["English", "Hindi"],
  experience: [],
  internships: Array.from({ length: 24 }, (_, index) => ({
    title: `Hospitality Internship ${index + 1}`,
    company: `Training Hotel ${index + 1}`,
    city: "Delhi",
    startDate: "2025-01",
    endDate: "2025-03",
    description: "Supported supervised guest service, mise en place, hygiene checks, and shift handovers. Recorded only duties supplied by the candidate.",
  })),
  education: [{ course: "BSc Hospitality", institute: "Example Institute", year: "2026" }],
  projects: [{ name: "Guest feedback study", role: "Student researcher", description: "Grouped anonymous feedback into service themes and presented improvement ideas.", skills: ["Research"] }],
  certifications: ["Food Safety Basics"],
  training: [], achievements: [], extracurricularActivities: [],
};

test("free resume and AI allowances use separate configurable daily counters", () => {
  assert.equal(FREE_RESUME_DOWNLOADS_PER_DAY, 1);
  assert.equal(FREE_AI_GENERATIONS_PER_DAY, 3);
  const usage = getResumeUsage({ plan: { name: "free" }, resumeDailyUsage: {} });
  assert.deepEqual({ limit: usage.pdf.limit, used: usage.pdf.used }, { limit: 1, used: 0 });
  assert.deepEqual({ limit: usage.ai.limit, used: usage.ai.used }, { limit: 3, used: 0 });
});

test("resume studio is stored as typed structured candidate data", () => {
  const studio = Candidate.schema.path("resume.studio.data");
  assert.ok(studio, "structured Studio draft must exist");
  assert.ok(Candidate.schema.path("resume.studio.data.internships").schema.path("department"));
  assert.ok(Candidate.schema.path("resume.studio.data.internships").schema.path("skills"));
  assert.ok(Candidate.schema.path("resumeDailyUsage.pdfDownloads"));
  assert.ok(Candidate.schema.path("resumeDailyUsage.aiGenerations"));
});

test("resume import maps common alternate section headings without overwriting a Studio draft", () => {
  const imported = mapResumeTextToDraft(`Aarav Sharma\nHotel Management Graduate\naarav@example.com\n9876543210\n\nCareer Objective\nSeeking a supervised hospitality internship.\n\nCore Competencies\nGuest Relations, MS Office, Food Safety\n\nInternships\nFront Office Intern\nABC Hotel\nAssisted supervised check-in and guest queries.\n\nAcademic Background\nBSc Hospitality\nExample Institute\n2026\n\nAcademic Projects\nGuest Feedback Study\nGrouped feedback themes.`);
  assert.equal(imported.name, "Aarav Sharma");
  assert.equal(imported.email, "aarav@example.com");
  assert.ok(imported.skills.includes("Guest Relations"));
  assert.equal(imported.internships[0].title, "Front Office Intern");
  assert.equal(imported.education[0].course, "BSc Hospitality");
  assert.equal(imported.projects[0].name, "Guest Feedback Study");
});

test("long free resume generates searchable multi-page A4 PDF with watermark on every page", async () => {
  const buffer = await generateResumePdf({ draft: longDraft, templateId: "compact", watermark: true });
  assert.equal(buffer.subarray(0, 4).toString("ascii"), "%PDF");
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    assert.ok(result.pages.length >= 3, `expected at least 3 pages, received ${result.pages.length}`);
    assert.match(result.text, /Aarav Sharma/);
    assert.match(result.text, /Hospitality Internship 24/);
    const watermarkCount = (result.text.match(/KITCHENJOBS\.IN/g) || []).length;
    assert.equal(watermarkCount, result.pages.length);
  } finally {
    await parser.destroy();
  }
});

test("mixed English and Hindi remain searchable instead of becoming missing glyph boxes", async () => {
  const buffer = await generateResumePdf({ draft: { ...longDraft, name: "Aarav आरव", headline: "Hospitality प्रशिक्षु", summary: "Guest service और खाद्य सुरक्षा skills.", internships: [] }, templateId: "compact" });
  const parser = new PDFParse({ data: buffer });
  try {
    const text = (await parser.getText()).text;
    assert.match(text, /Aarav/);
    assert.match(text, /Guest service/);
    assert.match(text, /और/);
    assert.doesNotMatch(text, /\u0000{2,}/);
  } finally {
    await parser.destroy();
  }
});
