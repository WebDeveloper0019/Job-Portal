import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

test("job and internship pages expose reporting and safety guidance", () => {
  for (const path of ["../app/jobs/[slug]/page.jsx", "../app/internships/[slug]/page.jsx"]) {
    const source = read(path);
    assert.match(source, /ReportOpportunityButton/);
    assert.match(source, /SafetyGuidanceCard/);
    assert.match(source, /EmployerTrustSignals/);
  }
});

test("reporting interface is bilingual and accepts private evidence", () => {
  const component = read("../components/safety/ReportOpportunityButton.jsx");
  const english = JSON.parse(read("../messages/en/ui.json"));
  const hindi = JSON.parse(read("../messages/hi/ui.json"));
  assert.match(component, /attachments/);
  assert.equal(Boolean(english.ui?.reportThisOpportunity), true);
  assert.equal(Boolean(hindi.ui?.reportThisOpportunity), true);
});

test("admin review shows risk evidence, proportional enforcement and appeal safeguards", () => {
  const complaint = read("../app/kj-ops-console/support/complaints/[id]/page.jsx");
  const job = read("../app/kj-ops-console/jobs/all/[id]/page.jsx");
  assert.match(complaint, /suspend_posting/);
  assert.match(complaint, /permanent_block/);
  assert.match(complaint, /Appeal awaiting independent review/);
  assert.match(job, /never reject a listing or punish a recruiter automatically/i);
});
