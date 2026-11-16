import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getIndexableInternshipLanding, getIndexableJobLanding } from "./opportunityLandingSeo.js";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");

test("localized job and internship routes own metadata and JobPosting schema", async () => {
  const [jobLayout, internshipLayout, jobPage, internshipPage, seo] = await Promise.all([
    source("../app/[locale]/jobs/[slug]/layout.js"),
    source("../app/[locale]/internships/[slug]/layout.js"),
    source("../app/[locale]/jobs/[slug]/page.jsx"),
    source("../app/[locale]/internships/[slug]/page.jsx"),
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
  assert.match(seo, /response\.status === 404/);
  assert.match(seo, /Public opportunity request failed/);
  assert.doesNotMatch(seo, /catch\s*\{\s*return null/);
  for (const page of [jobPage, internshipPage]) {
    assert.match(page, /notFound\(\)/);
  }
});

test("server-rendered opportunity details are not replaced by hydration refetches", async () => {
  const [jobDetails, internshipDetails] = await Promise.all([
    source("../app/jobs/[slug]/page.jsx"),
    source("../app/internships/[slug]/page.jsx"),
  ]);
  assert.match(jobDetails, /if \(initialJob\) return/);
  assert.match(internshipDetails, /if \(initialInternship\) return/);
});

test("real city landing pages are indexable while arbitrary filters remain noindex", async () => {
  const [jobs, internships] = await Promise.all([
    source("../app/[locale]/jobs/page.jsx"),
    source("../app/[locale]/internships/page.jsx"),
  ]);
  for (const page of [jobs, internships]) {
    assert.match(page, /listing\?\.jobs\?\.length/);
    assert.match(page, /robots: \{ index: true, follow: true \}/);
    assert.match(page, /robots: \{ index: false, follow: true \}/);
    assert.match(page, /publicAlternates/);
  }
  assert.equal(getIndexableJobLanding("/jobs/all-jobs/in-delhi")?.heading, "Kitchen & Hospitality Jobs in Delhi");
  assert.equal(getIndexableJobLanding("/jobs/sous-chef-jobs/in-delhi")?.heading, "Sous Chef Jobs in Delhi");
  assert.equal(getIndexableJobLanding("/jobs/all-jobs/departments-kitchen-operations")?.heading, "Kitchen Operations Jobs");
  assert.equal(getIndexableJobLanding("/jobs/all-jobs/work-from-home")?.heading, "Kitchen & Hospitality Jobs — Work From Home");
  assert.equal(getIndexableInternshipLanding("/internships/cook-trainee-internships/in-delhi")?.heading, "Cook Trainee Internships in Delhi");
  assert.equal(getIndexableInternshipLanding("/internships/all-internships/duration-2-3")?.heading, "2-3 Months Kitchen & Hospitality Internships");
  assert.equal(getIndexableJobLanding("/jobs/made-up-role-jobs"), null);
  assert.equal(getIndexableJobLanding("/jobs/all-jobs/in-delhi/salary-10000"), null);
  assert.equal(getIndexableInternshipLanding("/internships/all-internships/in-delhi,mumbai"), null);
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
