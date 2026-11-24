import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");

test("archived opportunities remain useful but cannot enter Google Jobs", async () => {
  const [seo, archive, jobPage, internshipPage] = await Promise.all([
    source("./publicOpportunitySeo.js"),
    source("../components/jobs/OpportunityNotFound.jsx"),
    source("../app/[locale]/jobs/[slug]/page.jsx"),
    source("../app/[locale]/internships/[slug]/page.jsx"),
  ]);
  assert.match(seo, /payload\.data\?\.archived/);
  assert.match(seo, /job\.isArchived === true/);
  assert.match(seo, /robots: \{ index: false, follow: true \}/);
  assert.match(seo, /if \(!job \|\| job\.isArchived === true\) return null/);
  assert.match(archive, /applicationsClosed/);
  assert.doesNotMatch(archive, /archivedOpportunitySafety|Google Jobs/);
  for (const page of [jobPage, internshipPage]) {
    assert.match(page, /initial.*\.isArchived/s);
    assert.match(page, /OpportunityNotFound/);
  }
});

test("operations dashboard reports growth funnel and indexing delivery failures", async () => {
  const report = await source("../app/kj-ops-console/reports/marketplace-health/page.jsx");
  assert.match(report, /Marketplace growth funnel/);
  assert.match(report, /Google Jobs discovery delivery/);
  assert.match(report, /failedDeliveries/);
  assert.match(report, /Candidate retention and job alerts/);
});
