import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const srcRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

const jsxFiles = (directory) => readdirSync(directory).flatMap((name) => {
  const path = join(directory, name);
  if (statSync(path).isDirectory()) return jsxFiles(path);
  return name.endsWith(".jsx") ? [path] : [];
});

test("candidate pages never render an unknown literal translation key", () => {
  const dictionarySource = [
    join(srcRoot, "components", "candidate", "CandidateLanguageProvider.jsx"),
    join(srcRoot, "locales", "candidatePageTranslations.js"),
  ].map((path) => readFileSync(path, "utf8")).join("\n");

  const pages = [
    ...jsxFiles(join(srcRoot, "app", "candidate")),
    ...jsxFiles(join(srcRoot, "components", "candidate")),
  ];
  const missing = new Set();

  for (const page of pages) {
    const source = readFileSync(page, "utf8");
    for (const match of source.matchAll(/\bt\("([A-Za-z0-9_]+)"/g)) {
      const key = match[1];
      const keyPattern = new RegExp(`^\\s*${key}\\s*:`, "m");
      if (!keyPattern.test(dictionarySource)) missing.add(key);
    }
  }

  assert.deepEqual([...missing], []);
});

test("candidate application filters expose only recruiter-supported statuses", () => {
  const source = readFileSync(
    join(srcRoot, "app", "candidate", "applications", "page.jsx"),
    "utf8"
  );
  const tabs = source.match(/const statusTabs = \[([\s\S]*?)\n\];/)?.[1] || "";

  assert.doesNotMatch(tabs, /under_review/);
  assert.doesNotMatch(tabs, /value:\s*"offer"/);
  for (const status of [
    "all",
    "applied",
    "shortlisted",
    "interview_scheduled",
    "hired",
    "rejected",
  ]) {
    assert.match(tabs, new RegExp(`value:\\s*"${status}"`));
  }
});

test("candidate account information uses an explicit edit and save mode", () => {
  const source = readFileSync(
    join(srcRoot, "app", "candidate", "settings", "page.jsx"),
    "utf8"
  );

  assert.match(source, /const \[isEditingAccount, setIsEditingAccount\] = useState\(false\)/);
  assert.match(source, /onClick=\{beginAccountEdit\}/);
  assert.match(source, /\{isEditingAccount \? \([\s\S]*?saveSettings\("account"\)/);
  assert.match(source, /disabled=\{!isEditingAccount\}/);
});

test("candidate security actions use the real all-session and deletion endpoints", () => {
  const source = readFileSync(
    join(srcRoot, "app", "candidate", "settings", "page.jsx"),
    "utf8"
  );

  assert.match(source, /apiFetch\("\/auth\/logout-all"/);
  assert.doesNotMatch(source, /apiFetch\("\/auth\/logout"/);
  assert.match(source, /apiFetch\("\/candidate\/account"[\s\S]*?method: "DELETE"/);
  assert.match(source, /apiFetch\("\/auth\/password\/change"/);
  assert.match(source, /currentPassword: passwordForm\.currentPassword/);
  assert.match(source, /newPassword: passwordForm\.newPassword/);
  assert.match(source, /router\.push\("\/forgot-password"\)/);
});

test("candidate profile uses unrestricted numeric fields and repeatable language fluency rows", () => {
  const source = readFileSync(
    join(srcRoot, "app", "candidate", "profile", "page.jsx"),
    "utf8"
  );

  assert.match(source, /type="number" min="0" max="12000000"/);
  assert.match(source, /noticePeriodDaysValue/);
  assert.match(source, /totalExperienceYears/);
  assert.match(source, /reportingTo: nextData\.reportingTo/);
  assert.match(source, /educationBoard/);
  assert.match(source, /courseUniversity/);
  assert.match(source, /languageProficiencies: nextData\.languageEntries/);
  assert.match(source, /addLanguageEntry/);
  assert.match(source, /fluencyLevel/);
  assert.doesNotMatch(source, /formData\.(?:department|cuisineSpecialization|preferredWorkplace)/);
  assert.match(source, /hideFooter=\{activeModal === "summary"\}/);
  assert.match(source, /<SummaryForm[\s\S]*?onSave=\{saveModal\}/);
});

test("easy profile city step renders a compact searchable all-India location picker", () => {
  const source = readFileSync(
    join(srcRoot, "components", "candidate", "AccessibleEasyProfileSetup.jsx"),
    "utf8"
  );

  assert.match(source, /case "city":/);
  assert.match(source, /<LocationSearchSelect[\s\S]*?options=\{availableCityOptions\}/);
  assert.match(source, /\.slice\(0, 8\)/);
  assert.match(source, /stateOptions: INDIA_STATES/);
});

test("candidate dashboard and shared header provide all three language variants", () => {
  const dashboardSources = [
    join(srcRoot, "app", "candidate", "dashboard", "page.jsx"),
    join(srcRoot, "app", "candidate", "dashboard", "loading.jsx"),
    join(srcRoot, "components", "candidate", "CandidateHeader.jsx"),
    join(srcRoot, "components", "candidate", "CandidateDashboardProvider.jsx"),
    join(srcRoot, "components", "common", "DashboardNotificationButton.jsx"),
  ].map((path) => readFileSync(path, "utf8")).join("\n");
  const dictionarySource = [
    join(srcRoot, "components", "candidate", "CandidateLanguageProvider.jsx"),
    join(srcRoot, "locales", "candidatePageTranslations.js"),
  ].map((path) => readFileSync(path, "utf8")).join("\n");
  const keys = new Set([
    ...[...dashboardSources.matchAll(/\bt\("([A-Za-z0-9_]+)"/g)].map((match) => match[1]),
    ...[...dashboardSources.matchAll(/\b(?:key|descriptionKey|labelKey):\s*"([A-Za-z0-9_]+)"/g)].map((match) => match[1]),
  ]);

  for (const key of keys) {
    const objectDefinition = new RegExp(`\\b${key}:\\s*\\{[^}]*\\ben:\\s*"[^"]+"[^}]*\\b(?:hi|hinglish):\\s*"[^"]+"[^}]*\\b(?:hi|hinglish):\\s*"[^"]+"[^}]*\\}`, "s");
    const messageDefinition = new RegExp(`\\b${key}:\\s*message\\(\\s*"[^"]+"\\s*,\\s*"[^"]+"\\s*,\\s*"[^"]+"\\s*\\)`);
    assert.ok(
      objectDefinition.test(dictionarySource) || messageDefinition.test(dictionarySource),
      `Missing English, Hindi, or Hinglish dashboard translation for ${key}`
    );
  }

  assert.match(dashboardSources, /translateOpportunityText\(job\.title, language\)/);
  assert.match(dashboardSources, /translateOpportunityText\(job\.location, language\)/);
  assert.match(dashboardSources, /translateCandidateSystemText\([\s\S]*?language/);
});
