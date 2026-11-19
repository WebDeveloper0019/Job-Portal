import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const source = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

test("candidate dashboard uses a server-derived bilingual readiness checklist", () => {
  const dashboard = source("../app/candidate/dashboard/page.jsx");
  const checklist = source("../components/candidate/CandidateActivationChecklist.jsx");
  const english = source("../messages/en/ui.json");
  const hindi = source("../messages/hi/ui.json");

  assert.match(dashboard, /CandidateActivationChecklist/);
  assert.match(checklist, /activation\.items\.map/);
  assert.match(english, /"activationChecklistTitle"/);
  assert.match(hindi, /"activationChecklistTitle"/);
});

test("candidate applications render actual status history on mobile and desktop", () => {
  const page = source("../app/candidate/applications/page.jsx");
  const timeline = source("../components/candidate/ApplicationTimeline.jsx");

  assert.match(page, /ApplicationTimeline application=\{item\}/);
  assert.match(timeline, /application\.timeline/);
  assert.doesNotMatch(timeline, /hidden sm:block/);
});

test("admin activation reporting states its aggregate privacy boundary", () => {
  const report = source("../app/kj-ops-console/reports/activation/page.jsx");
  assert.match(report, /aggregate counts only/i);
  assert.doesNotMatch(report, /email|phone|resume|message content/i);
});

test("candidate discovery can save, reopen and remove filtered searches", () => {
  const jobs = source("../app/jobs/page.jsx");
  const internships = source("../app/internships/page.jsx");
  const savedSearches = source("../app/candidate/saved-searches/page.jsx");
  const button = source("../components/candidate/SaveSearchButton.jsx");

  assert.match(jobs, /SaveSearchButton/);
  assert.match(internships, /SaveSearchButton/);
  assert.match(button, /\/candidate\/saved-searches/);
  assert.match(savedSearches, /search\.path/);
  assert.match(savedSearches, /method: "DELETE"/);
});

test("candidate job-alert preferences expose the existing consent-based backend", () => {
  const page = source("../app/candidate/job-alerts/page.jsx");
  assert.match(page, /\/candidate\/job-alerts\/preferences/);
  assert.match(page, /emailJobAlertsConsent/);
  assert.match(page, /whatsappJobAlertsConsent/);
  assert.match(page, /jobTypes/);
});

