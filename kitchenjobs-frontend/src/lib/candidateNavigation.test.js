import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  isCandidateAllowedPath,
  isCandidateLinkedPublicPath,
} from "./candidateNavigation.js";

const source = (relativePath) => readFileSync(
  fileURLToPath(new URL(relativePath, import.meta.url)),
  "utf8"
);

test("candidate navigation exposes internships as a primary destination", () => {
  const header = source("../components/candidate/CandidateHeader.jsx");
  const primaryLinks = header.slice(header.indexOf("const primaryLinks"), header.indexOf("const drawerLinks"));
  assert.match(primaryLinks, /key: "internships", href: "\/internships"/);
  assert.ok(primaryLinks.indexOf('key: "internships"') < primaryLinks.indexOf('key: "applications"'));
});

test("candidate dashboard keeps job and internship recommendations distinct", () => {
  const dashboard = source("../app/candidate/dashboard/page.jsx");
  assert.match(dashboard, /recommendedInternships/);
  assert.match(dashboard, /buildInternshipFilterPath/);
  assert.match(dashboard, /internshipOpportunity/);
});

test("candidate header follows only destinations linked from candidate navigation", () => {
  for (const pathname of [
    "/jobs",
    "/hi/jobs/all-jobs/in-delhi",
    "/internships/example-internship-123456789012345678901234",
    "/companies",
    "/companies/example-company",
    "/career-guide",
    "/resume-tips",
    "/interview-tips",
    "/blog/example-post",
    "/contact",
    "/help-center",
    "/support",
    "/en/support",
    "/hi/support/new",
    "/en/support/requests/example-ticket",
    "/notifications",
  ]) {
    assert.equal(isCandidateLinkedPublicPath(pathname), true, pathname);
  }

  for (const pathname of ["/", "/about", "/pricing", "/login", "/recruiter-faqs"]) {
    assert.equal(isCandidateLinkedPublicPath(pathname), false, pathname);
  }
});

test("signed-in candidates retain required account flows but not unrelated public pages", () => {
  for (const pathname of [
    "/en/candidate/dashboard",
    "/candidate/settings",
    "/create-password",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
    "/auth/google/callback",
    "/support/requests",
    "/en/support/requests",
  ]) {
    assert.equal(isCandidateAllowedPath(pathname), true, pathname);
  }

  for (const pathname of ["/", "/about", "/pricing", "/recruiter-pricing"]) {
    assert.equal(isCandidateAllowedPath(pathname), false, pathname);
  }
});
