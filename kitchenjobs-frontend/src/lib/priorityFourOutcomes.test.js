import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd(), "src");
const source = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("recruiter job workspace requires a confirmed structured closure outcome", () => {
  const page = source("app/recruiter/dashboard/[jobId]/page.jsx");
  assert.match(page, /Close hiring with an outcome/);
  assert.match(page, /position_filled/);
  assert.match(page, /hiredApplicationId/);
  assert.match(page, /confirmed/);
  assert.match(page, /still-open applicants/);
});

test("both recruiter rejection entry points collect a safe reason and private note", () => {
  const workspace = source("app/recruiter/dashboard/[jobId]/page.jsx");
  const detail = source("app/recruiter/applications/[applicationId]/page.jsx");
  for (const page of [workspace, detail]) {
    assert.match(page, /reasonCode/);
    assert.match(page, /candidateMessage/);
    assert.match(page, /internalNote/);
    assert.match(page, /Never shown to the candidate/);
  }
});

test("candidate outcomes are localized and admin reporting measures closure quality", () => {
  const timeline = source("components/candidate/ApplicationTimeline.jsx");
  const english = JSON.parse(source("messages/en/ui.json"));
  const hindi = JSON.parse(source("messages/hi/ui.json"));
  const report = source("app/kj-ops-console/reports/marketplace-health/page.jsx");
  assert.match(timeline, /messageCustomized/);
  assert.ok(english.ui.applicationOutcomePositionFilled);
  assert.ok(hindi.ui.applicationOutcomePositionFilled);
  assert.match(report, /Applicants informed/);
  assert.match(report, /Waiting after closure/);
});

