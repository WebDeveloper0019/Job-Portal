import assert from "node:assert/strict";
import test from "node:test";

import { resolveLocalizedOpportunityRoute } from "./localizedOpportunityRoute.js";

test("localized job location filters rewrite to the listing page", () => {
  assert.deepEqual(
    resolveLocalizedOpportunityRoute("/hi/jobs/all-jobs/in-delhi"),
    {
      locale: "hi",
      pathname: "/jobs",
      prettyPath: "/jobs/all-jobs/in-delhi",
    }
  );
});

test("localized job category and combined filters preserve the complete pretty path", () => {
  assert.deepEqual(
    resolveLocalizedOpportunityRoute(
      "/hinglish/jobs/all-jobs/in-delhi/departments-kitchen-operations"
    ),
    {
      locale: "hinglish",
      pathname: "/jobs",
      prettyPath:
        "/jobs/all-jobs/in-delhi/departments-kitchen-operations",
    }
  );
});

test("localized internship filters rewrite to the internship listing", () => {
  assert.deepEqual(
    resolveLocalizedOpportunityRoute(
      "/en/internships/all-internships/departments-bakery-pastry"
    ),
    {
      locale: "en",
      pathname: "/internships",
      prettyPath:
        "/internships/all-internships/departments-bakery-pastry",
    }
  );
});

test("localized opportunity detail pages retain their detail route", () => {
  assert.deepEqual(
    resolveLocalizedOpportunityRoute(
      "/hi/jobs/kitchen-helper-delhi-job-0123456789"
    ),
    {
      locale: "hi",
      pathname: "/jobs/kitchen-helper-delhi-job-0123456789",
      prettyPath: "",
    }
  );
});
