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
    const textOptions = {
      lineGap: options.lineGap ?? 2.4,
      align: options.align || "left",
      ...(options.width ? { width: options.width } : {}),
      continued: index < runs.length - 1,
    };
    const writer = doc.font(run.font).fontSize(options.size || 9.5).fillColor(options.color || "#334155");
    if (index === 0 && Number.isFinite(options.x) && Number.isFinite(options.y)) {
      writer.text(run.text, options.x, options.y, textOptions);
    } else {
      writer.text(run.text, textOptions);
    }
  });
};

const writeWatermark = (doc) => {
  const previousX = doc.x;
  const previousY = doc.y;
  doc.save();
  doc.fillColor("#94a3b8").fillOpacity(0.18).font(resolveBoldFont()).fontSize(36);
  doc.text("KITCHENJOBS.IN", 108, A4[1] / 2 - 22, { width: 380, height: 50, align: "center", lineBreak: false });
  doc.restore();
  doc.x = previousX;
  doc.y = previousY;
};

const dateRange = (entry) => {
  const start = clean(entry.startDate);
  const end = entry.currentlyWorking ? "Present" : clean(entry.endDate);
  return [start, end].filter(Boolean).join(" – ") || clean(entry.duration);
};

const has = (draft, field) => list(draft[field]).length > 0;

const TEMPLATE_LABELS = {
  en: {
    profile: "Professional Summary", skills: "Skills", experience: "Work Experience",
    internships: "Internships", education: "Education", projects: "Projects",
    certifications: "Certifications", training: "Training", achievements: "Achievements",
    activities: "Extracurricular Activities", languages: "Languages", personal: "Personal Info",
  },
  hi: {
    profile: "प्रोफाइल सारांश", skills: "कौशल", experience: "कार्य अनुभव",
    internships: "इंटर्नशिप", education: "शिक्षा", projects: "प्रोजेक्ट",
    certifications: "प्रमाणपत्र", training: "प्रशिक्षण", achievements: "उपलब्धियाँ",
    activities: "अतिरिक्त गतिविधियाँ", languages: "भाषाएँ", personal: "व्यक्तिगत जानकारी",
  },
};

const labelsFor = (language) => TEMPLATE_LABELS[language === "hi" ? "hi" : "en"];

const createFlow = (doc, { x, width, top, bottom = A4[1] - MARGIN }) => {
  let y = top;
  const ensure = (height) => {
    if (y + height <= bottom) return;
    doc.addPage();
    y = top;
  };
  const text = (value, options = {}) => {
    const content = clean(value);
    if (!content) return;
    const size = options.size || 9.5;
    const font = fontForText(content, options.bold);
    const height = doc.font(font).fontSize(size).heightOfString(content, { width, lineGap: options.lineGap ?? 2.2 });
    ensure(Math.min(height + (options.after ?? 5), bottom - top));
    richText(doc, content, { ...options, x, y, width });
    y = doc.y + (options.after ?? 5);
  };
  const headingAt = (title, accent) => {
    ensure(29);
    richText(doc, title.toUpperCase(), { bold: true, size: 10, color: accent, x, y, width, lineGap: 1 });
    y = doc.y + 4;
    doc.moveTo(x, y).lineTo(x + width, y).strokeColor("#e2e8f0").lineWidth(0.7).stroke();
    y += 8;
  };
  const entry = (item, accent, subtitle) => {
    const title = clean(item.title || item.name || item.course);
    const meta = [item.company || item.institute || item.role, item.city, subtitle].map(clean).filter(Boolean).join(" • ");
    const description = clean(item.description);
    const estimated = 28 + doc.font(resolveFont()).fontSize(9).heightOfString(description, { width, lineGap: 2 });
    ensure(Math.min(estimated, bottom - top));
    text(title, { bold: true, size: 10.5, color: "#0f172a", after: 2 });
    if (meta) text(meta, { size: 8.4, color: accent, after: 4 });
    if (description) text(description, { size: 9, color: "#475569", after: 4 });
    for (const achievement of list(item.achievements)) text(`- ${achievement}`, { size: 8.8, after: 2 });
    y += 4;
  };
  return { ensure, text, heading: headingAt, entry, get y() { return y; }, set y(value) { y = value; } };
};

const drawSidebarSection = (doc, title, values, { x, y, width, accent = "#334155" }) => {
  const items = list(values);
  if (!items.length) return y;
  richText(doc, title.toUpperCase(), { bold: true, size: 9, color: accent, x, y, width, lineGap: 1 });
  let nextY = doc.y + 7;
  for (const item of items.slice(0, 20)) {
    richText(doc, `• ${item}`, { size: 8.2, color: "#475569", x, y: nextY, width, lineGap: 1.5 });
    nextY = doc.y + 4;
  }
  return nextY + 7;
};

const renderSections = (flow, draft, accent, labels, { includeSkills = true, includeLanguages = true, includeCertifications = true } = {}) => {
  if (clean(draft.summary)) { flow.heading(labels.profile, accent); flow.text(draft.summary); }
  if (includeSkills && has(draft, "skills")) { flow.heading(labels.skills, accent); flow.text(list(draft.skills).join(" • ")); }
  for (const [field, title] of [["experience", labels.experience], ["internships", labels.internships], ["education", labels.education], ["projects", labels.projects]]) {
    if (!has(draft, field)) continue;
    flow.heading(title, accent);
    for (const item of list(draft[field])) {
      const entry = field === "projects" ? { ...item, title: item.name, company: item.role } : item;
      flow.entry(entry, accent, field === "education" ? item.year : field === "projects" ? item.date : dateRange(item));
    }
  }
  for (const [field, title, include] of [
    ["certifications", labels.certifications, includeCertifications], ["training", labels.training, true],
    ["achievements", labels.achievements, true], ["extracurricularActivities", labels.activities, true],
    ["languages", labels.languages, includeLanguages],
  ]) {
    if (!include || !has(draft, field)) continue;
    flow.heading(title, accent);
    for (const item of list(draft[field])) flow.text(`• ${item}`, { after: 2 });
  }
};

const renderClassic = (doc, draft, avatarBuffer, labels) => {
  const sidebarWidth = 205;
  let page = 0;
  const decorate = () => {
    doc.save().rect(0, 0, sidebarWidth, A4[1]).fill("#f1f5f9").restore();
    if (page > 0) {
      richText(doc, clean(draft.name) || "Candidate", { bold: true, size: 13, color: "#0f172a", x: 28, y: 36, width: 150 });
      richText(doc, clean(draft.headline) || "Hospitality Professional", { bold: true, size: 8.5, color: "#64748b", x: 28, y: doc.y + 4, width: 150 });
      doc.save().rect(235, 42, 150, 4).fill("#0f172a").restore();
    }
  };
  decorate();
  doc.on("pageAdded", () => { page += 1; decorate(); });
  const sideX = 28;
  const sideWidth = 149;
  let sideY = 38;
  if (Buffer.isBuffer(avatarBuffer) && avatarBuffer.length) {
    doc.save().roundedRect(sideX, sideY, 112, 112, 5).clip();
    doc.image(avatarBuffer, sideX, sideY, { fit: [112, 112], align: "center", valign: "center" });
    doc.restore();
    sideY += 132;
  }
  richText(doc, clean(draft.name) || "Candidate Name", { bold: true, size: 21, color: "#0f172a", x: sideX, y: sideY, width: sideWidth, lineGap: 0.5 });
  sideY = doc.y + 7;
  richText(doc, clean(draft.headline) || "Hospitality Professional", { bold: true, size: 9.5, color: "#475569", x: sideX, y: sideY, width: sideWidth });
  sideY = doc.y + 24;
  sideY = drawSidebarSection(doc, labels.personal, [draft.phone, draft.email, draft.city], { x: sideX, y: sideY, width: sideWidth });
  sideY = drawSidebarSection(doc, labels.skills, draft.skills, { x: sideX, y: sideY, width: sideWidth });
  sideY = drawSidebarSection(doc, labels.languages, draft.languages, { x: sideX, y: sideY, width: sideWidth });
  drawSidebarSection(doc, labels.certifications, draft.certifications, { x: sideX, y: sideY, width: sideWidth });
  const flow = createFlow(doc, { x: 235, width: 318, top: 61 });
  doc.save().rect(235, 42, 150, 4).fill("#0f172a").restore();
  renderSections(flow, draft, "#1f2937", labels, { includeSkills: false, includeLanguages: false, includeCertifications: false });
};

const renderModern = (doc, draft, labels) => {
  const headerHeight = 128;
  const sidebarWidth = 205;
  const drawHeader = () => {
    doc.save().rect(0, 0, A4[0], headerHeight).fill("#ffffff").rect(42, 42, 112, 4).fill("#0f172a").restore();
    richText(doc, clean(draft.name) || "Candidate Name", { bold: true, size: 24, color: "#0f172a", x: 42, y: 57, width: 500 });
    richText(doc, clean(draft.headline) || "Hospitality Professional", { bold: true, size: 10.5, color: "#475569", x: 42, y: doc.y + 3, width: 500 });
    richText(doc, [draft.city, draft.phone, draft.email].map(clean).filter(Boolean).join(" • "), { size: 8.5, color: "#64748b", x: 42, y: doc.y + 8, width: 500 });
  };
  const decorate = () => {
    drawHeader();
    doc.save().rect(0, headerHeight, sidebarWidth, A4[1] - headerHeight).fill("#f8fafc").restore();
  };
  decorate();
  doc.on("pageAdded", decorate);
  let sideY = 154;
  sideY = drawSidebarSection(doc, labels.skills, draft.skills, { x: 30, y: sideY, width: 145, accent: "#f97316" });
  sideY = drawSidebarSection(doc, labels.languages, draft.languages, { x: 30, y: sideY, width: 145, accent: "#f97316" });
  drawSidebarSection(doc, labels.certifications, draft.certifications, { x: 30, y: sideY, width: 145, accent: "#f97316" });
  const flow = createFlow(doc, { x: 235, width: 318, top: 154 });
  renderSections(flow, draft, "#f97316", labels, { includeSkills: false, includeLanguages: false, includeCertifications: false });
};

const renderSingleColumn = (doc, draft, templateId, labels) => {
  const minimal = templateId === "minimal";
  const accent = minimal ? "#0f172a" : "#334155";
  const x = minimal ? 50 : 42;
  const width = A4[0] - x * 2;
  const top = minimal ? 48 : 42;
  const drawHeader = () => {
    richText(doc, clean(draft.name) || "Candidate Name", { bold: true, size: minimal ? 25 : 22, color: "#0f172a", x, y: top, width, lineGap: 0.5 });
    richText(doc, clean(draft.headline) || "Hospitality Professional", { bold: true, size: 10.5, color: "#475569", x, y: doc.y + 4, width });
    richText(doc, [draft.city, draft.phone, draft.email].map(clean).filter(Boolean).join(" • "), { size: 8.5, color: "#64748b", x, y: doc.y + 7, width });
    const lineY = doc.y + 13;
    doc.moveTo(x, lineY).lineTo(x + width, lineY).strokeColor(accent).lineWidth(minimal ? 3 : 0.8).stroke();
    return lineY;
  };
  const ruleY = drawHeader();
  doc.on("pageAdded", drawHeader);
  const flow = createFlow(doc, { x, width, top: ruleY + 18 });
  flow.y = ruleY + 18;
  renderSections(flow, draft, accent, labels);
};

export const generateResumePdf = async ({ draft, templateId = "classic", watermark = false, avatarBuffer = null, language = "en" }) => {
  const doc = new PDFDocument({ size: "A4", margins: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN }, bufferPages: true, autoFirstPage: true, info: { Title: `${clean(draft.name) || "Candidate"} Resume`, Author: clean(draft.name) || "KitchenJobs candidate", Creator: "KitchenJobs.in Resume Studio" } });
  const chunks = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const completed = new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  const labels = labelsFor(language);
  if (templateId === "classic") renderClassic(doc, draft, avatarBuffer, labels);
  else if (templateId === "modern") renderModern(doc, draft, labels);
  else renderSingleColumn(doc, draft, templateId, labels);

  const range = doc.bufferedPageRange();
  for (let page = range.start; page < range.start + range.count; page += 1) {
    doc.switchToPage(page);
    if (watermark) writeWatermark(doc);
    doc.font(resolveFont()).fontSize(7.5).fillColor("#94a3b8").text(`Page ${page + 1} of ${range.count}`, MARGIN, A4[1] - MARGIN - 10, { width: A4[0] - MARGIN * 2, height: 10, align: "right", lineBreak: false });
  }
  doc.end();
  return completed;
};
