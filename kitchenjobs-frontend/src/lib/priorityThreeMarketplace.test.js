import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd(), "src");
const source = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("recruiter dashboard shows response attention and expiring jobs", () => {
  const page = source("app/recruiter/dashboard/page.jsx");
  assert.match(page, /Applications needing attention/);
  assert.match(page, /Oldest unanswered applications/);
  assert.match(page, /Jobs expiring within 7 days/);
  assert.match(page, /recruiter\/applications/);
});
test("candidate timeline gives honest long-wait guidance in supported languages", () => {
  const timeline = source("components/candidate/ApplicationTimeline.jsx");
  const english = JSON.parse(source("messages/en/ui.json"));
  const hindi = JSON.parse(source("messages/hi/ui.json"));
  assert.match(timeline, /applicationNextWaitingLong/);
  assert.ok(english.ui.applicationNextWaitingLong);
  assert.ok(hindi.ui.applicationNextWaitingLong);
});

test("admin marketplace report is linked and contains no personal-data table", () => {
  const page = source("app/kj-ops-console/reports/marketplace-health/page.jsx");
  const sidebar = source("layout/AppSidebar.jsx");
  assert.match(sidebar, /Marketplace Health/);
  assert.match(page, /Response rate/);
  assert.doesNotMatch(page, /candidateName|email|phone|message content/i);
});

