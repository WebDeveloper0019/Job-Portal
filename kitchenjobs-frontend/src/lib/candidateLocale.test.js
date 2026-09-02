import assert from "node:assert/strict";
import test from "node:test";

import {
  getCandidateLocaleFromPathname,
  localizeCandidatePath,
  normalizeCandidateLocale,
  stripCandidateLocale,
} from "./candidateLocale.js";
import { localizeExperiencePath, stripExperienceLocale } from "./candidateLocale.js";
import { isPrettyJobFilterPath, parseJobFilterPath } from "./jobFilterUrl.js";

test("candidate paths receive and replace locale prefixes", () => {
  assert.equal(localizeCandidatePath("/candidate/dashboard", "hi"), "/hi/candidate/dashboard");
  assert.equal(localizeCandidatePath("/hi/candidate/profile", "en"), "/en/candidate/profile");
});

test("candidate locale navigation preserves filters and fragments", () => {
  assert.equal(
    localizeCandidatePath("/en/candidate/applications?status=shortlisted", "hi"),
    "/hi/candidate/applications?status=shortlisted"
  );
  assert.equal(localizeCandidatePath("/candidate/profile#skills", "hi"), "/hi/candidate/profile#skills");
});

test("candidate locale helpers do not change API or public paths", () => {
  assert.equal(localizeCandidatePath("/api/v1/candidate/me", "hi"), "/api/v1/candidate/me");
  assert.equal(localizeCandidatePath("/jobs", "hi"), "/jobs");
  assert.equal(getCandidateLocaleFromPathname("/unsupported/candidate/dashboard"), "");
  assert.equal(normalizeCandidateLocale("unsupported"), "en");
  assert.equal(stripCandidateLocale("/hi/candidate/settings"), "/candidate/settings");
});

test("candidate language continues through jobs and internships", () => {
  assert.equal(localizeExperiencePath("/jobs", "hi"), "/hi/jobs");
  assert.equal(localizeExperiencePath("/jobs/commis-chef?apply=1", "hi"), "/hi/jobs/commis-chef?apply=1");
  assert.equal(localizeExperiencePath("/internships", "en"), "/en/internships");
  assert.equal(stripExperienceLocale("/hi/internships/bakery-training"), "/internships/bakery-training");
});

test("candidate language continues through company and resource navigation", () => {
  assert.equal(localizeExperiencePath("/companies?businessType=hotel", "hi"), "/hi/companies?businessType=hotel");
  assert.equal(localizeExperiencePath("/career-guide", "hi"), "/hi/career-guide");
  assert.equal(stripExperienceLocale("/hi/companies/example-company"), "/companies/example-company");
});

test("localized pretty job category paths remain valid listing routes", () => {
  const localizedPath = "/hi/jobs/all-jobs/departments-kitchen-operations";
  const unlocalizedPath = stripExperienceLocale(localizedPath);
  assert.equal(unlocalizedPath, "/jobs/all-jobs/departments-kitchen-operations");
  assert.equal(isPrettyJobFilterPath(unlocalizedPath), true);
  assert.deepEqual(parseJobFilterPath(unlocalizedPath), {
    departments: ["kitchen_operations"],
  });
});
