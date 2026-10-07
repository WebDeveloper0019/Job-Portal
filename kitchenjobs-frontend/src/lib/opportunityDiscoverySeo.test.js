import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");

test("localized job and internship routes own metadata and JobPosting schema", async () => {
  const [jobLayout, internshipLayout, seo] = await Promise.all([
    source("../app/[locale]/jobs/[slug]/layout.js"),
    source("../app/[locale]/internships/[slug]/layout.js"),
    source("./publicOpportunitySeo.js"),
  ]);
  for (const layout of [jobLayout, internshipLayout]) {
    assert.match(layout, /generateMetadata/);
    assert.match(layout, /application\/ld\+json/);
    assert.match(layout, /buildJobPostingJsonLd/);
  }
  for (const field of ["validThrough", "hiringOrganization", "totalJobOpenings", "skills", "responsibilities", "qualifications", "jobBenefits"]) {
    assert.match(seo, new RegExp(field));
  }
  assert.match(seo, /availableLocales/);
  assert.match(seo, /robots: \{ index: false/);
});

test("AI discovery publishes llms guidance and explicitly permits answer engines", async () => {
  const [llms, robots] = await Promise.all([
    source("../app/llms.txt/route.js"),
    source("../app/robots.js"),
  ]);
  assert.match(llms, /Opportunity data/);
  assert.match(llms, /Citation guidance/);
  for (const agent of ["OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Google-Extended"]) {
    assert.match(robots, new RegExp(agent));
  }
  assert.match(robots, /\/kj-ops-console\//);
});
