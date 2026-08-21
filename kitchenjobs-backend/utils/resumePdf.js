import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";

const A4 = [595.28, 841.89];
const MARGIN = 42;
const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptFonts = [
  [/\p{Script=Devanagari}/u, "noto-sans-devanagari", "devanagari"],
  [/\p{Script=Bengali}/u, "noto-sans-bengali", "bengali"],
  [/\p{Script=Tamil}/u, "noto-sans-tamil", "tamil"],
  [/\p{Script=Telugu}/u, "noto-sans-telugu", "telugu"],
  [/\p{Script=Gujarati}/u, "noto-sans-gujarati", "gujarati"],
  [/\p{Script=Kannada}/u, "noto-sans-kannada", "kannada"],
  [/\p{Script=Malayalam}/u, "noto-sans-malayalam", "malayalam"],
  [/\p{Script=Gurmukhi}/u, "noto-sans-gurmukhi", "gurmukhi"],
  [/\p{Script=Arabic}/u, "noto-sans-arabic", "arabic"],
];
const TEMPLATE_COLORS = {
  classic: "#1f2937",
  compact: "#334155",
  modern: "#f97316",
  minimal: "#0f172a",
};

const clean = (value) => String(value || "").trim();
const list = (value) => (Array.isArray(value) ? value.filter((item) => clean(item)) : []);

const resolveFont = () => {
  const configured = clean(process.env.RESUME_UNICODE_FONT_PATH);
  return configured && fs.existsSync(configured) ? configured : "Helvetica";
};

const resolveBoldFont = () => {
  const configured = clean(process.env.RESUME_UNICODE_BOLD_FONT_PATH);
  return configured && fs.existsSync(configured) ? configured : "Helvetica-Bold";
};

const fontForText = (value, bold = false) => {
  const text = clean(value);
  const match = scriptFonts.find(([expression]) => expression.test(text));
  if (!match) return bold ? resolveBoldFont() : resolveFont();
  const [, packageName, subset] = match;
  return path.join(backendRoot, "node_modules", "@fontsource", packageName, "files", `${packageName}-${subset}-${bold ? 700 : 400}-normal.woff`);
};

const textRuns = (value, bold = false) => {
  const text = clean(value);
  const runs = [];
  let currentFont = bold ? resolveBoldFont() : resolveFont();
  let currentText = "";
  for (const character of text) {
    const isNeutral = /[\p{Z}\p{P}\p{N}\p{M}\p{S}]/u.test(character);
    const nextFont = isNeutral ? currentFont : fontForText(character, bold);
    if (nextFont !== currentFont && currentText) {
      runs.push({ text: currentText, font: currentFont });
      currentText = "";
    }
    currentFont = nextFont;
    currentText += character;
  }
  if (currentText) runs.push({ text: currentText, font: currentFont });
  return runs;
};

const richText = (doc, value, options = {}) => {
  const runs = textRuns(value, options.bold);
  runs.forEach((run, index) => {
    doc.font(run.font).fontSize(options.size || 9.5).fillColor(options.color || "#334155").text(run.text, {
      lineGap: options.lineGap ?? 2.4,
      align: options.align || "left",
      continued: index < runs.length - 1,
    });
  });
};

const writeWatermark = (doc) => {
  const previousX = doc.x;
  const previousY = doc.y;
  doc.save();
  doc.fillColor("#94a3b8").fillOpacity(0.18).font(resolveBoldFont()).fontSize(36);
  doc.rotate(-32, { origin: [A4[0] / 2, A4[1] / 2] });
  doc.text("KITCHENJOBS.IN", 110, A4[1] / 2 - 25, { width: 380, align: "center", lineBreak: false });
  doc.restore();
  doc.x = previousX;
  doc.y = previousY;
};

const ensureSpace = (doc, requiredHeight) => {
  const bottom = A4[1] - MARGIN;
  if (doc.y + requiredHeight > bottom && requiredHeight < bottom - MARGIN) doc.addPage();
};

const heading = (doc, title, accent) => {
  ensureSpace(doc, 42);
  doc.moveDown(0.6).font(resolveBoldFont()).fontSize(11).fillColor(accent).text(title.toUpperCase(), { characterSpacing: 0.7 });
  doc.moveTo(MARGIN, doc.y + 3).lineTo(A4[0] - MARGIN, doc.y + 3).strokeColor("#e2e8f0").lineWidth(0.7).stroke();
  doc.moveDown(0.65);
};

const paragraph = (doc, value, options = {}) => {
  const text = clean(value);
  if (!text) return;
  richText(doc, text, options);
};

const entryHeight = (doc, entry) => {
  const width = A4[0] - MARGIN * 2;
  return 34 + doc.font(resolveFont()).fontSize(9.5).heightOfString(clean(entry.description), { width, lineGap: 2.4 });
};

const writeEntry = (doc, entry, accent, subtitle) => {
  ensureSpace(doc, Math.min(entryHeight(doc, entry), A4[1] - MARGIN * 2));
  const title = clean(entry.title || entry.name || entry.course);
  richText(doc, title, { bold: true, size: 10.5, color: "#0f172a" });
  const meta = [entry.company || entry.institute, entry.city, subtitle].map(clean).filter(Boolean).join(" • ");
  if (meta) doc.font(resolveFont()).fontSize(8.7).fillColor(accent).text(meta);
  paragraph(doc, entry.description);
  for (const achievement of list(entry.achievements)) paragraph(doc, `- ${achievement}`);
  doc.moveDown(0.65);
};

const dateRange = (entry) => {
  const start = clean(entry.startDate);
  const end = entry.currentlyWorking ? "Present" : clean(entry.endDate);
  return [start, end].filter(Boolean).join(" – ") || clean(entry.duration);
};

const has = (draft, field) => list(draft[field]).length > 0;

export const generateResumePdf = async ({ draft, templateId = "classic", watermark = false }) => {
  const accent = TEMPLATE_COLORS[templateId] || TEMPLATE_COLORS.classic;
  const doc = new PDFDocument({ size: "A4", margins: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN }, bufferPages: true, autoFirstPage: true, info: { Title: `${clean(draft.name) || "Candidate"} Resume`, Author: clean(draft.name) || "KitchenJobs candidate", Creator: "KitchenJobs.in Resume Studio" } });
  const chunks = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const completed = new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  if (watermark) {
    writeWatermark(doc);
    doc.on("pageAdded", () => writeWatermark(doc));
  }

  const candidateName = clean(draft.name) || "Candidate Name";
  richText(doc, candidateName, { bold: true, size: templateId === "compact" ? 20 : 25, color: accent, lineGap: 1 });
  if (clean(draft.headline)) richText(doc, draft.headline, { bold: true, size: 11, color: "#475569" });
  const contact = [draft.email, draft.phone, draft.city].map(clean).filter(Boolean).join("  •  ");
  if (contact) doc.moveDown(0.25).font(resolveFont()).fontSize(8.8).fillColor("#64748b").text(contact);
  doc.moveDown(0.7);

  if (clean(draft.summary)) { heading(doc, "Professional Summary", accent); paragraph(doc, draft.summary); }
  if (has(draft, "skills")) { heading(doc, "Skills", accent); paragraph(doc, list(draft.skills).join(", ")); }
  if (has(draft, "experience")) { heading(doc, "Experience", accent); for (const item of list(draft.experience)) writeEntry(doc, item, accent, dateRange(item)); }
  if (has(draft, "internships")) { heading(doc, "Internships", accent); for (const item of list(draft.internships)) writeEntry(doc, item, accent, dateRange(item)); }
  if (has(draft, "education")) { heading(doc, "Education", accent); for (const item of list(draft.education)) writeEntry(doc, item, accent, item.year); }
  if (has(draft, "projects")) { heading(doc, "Projects", accent); for (const item of list(draft.projects)) writeEntry(doc, { ...item, title: item.name, company: item.role, city: list(item.skills).join(", ") }, accent, item.date); }
  for (const [field, title] of [["certifications", "Certifications"], ["training", "Training"], ["achievements", "Achievements"], ["extracurricularActivities", "Extracurricular Activities"], ["languages", "Languages"]]) {
    if (!has(draft, field)) continue;
    heading(doc, title, accent);
    for (const item of list(draft[field])) paragraph(doc, `- ${item}`);
  }

  const range = doc.bufferedPageRange();
  for (let page = range.start; page < range.start + range.count; page += 1) {
    doc.switchToPage(page);
    doc.font(resolveFont()).fontSize(7.5).fillColor("#94a3b8").text(`Page ${page + 1} of ${range.count}`, MARGIN, A4[1] - 27, { width: A4[0] - MARGIN * 2, align: "right", lineBreak: false });
  }
  doc.end();
  return completed;
};
