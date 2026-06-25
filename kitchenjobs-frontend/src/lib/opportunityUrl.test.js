import test from "node:test";
import assert from "node:assert/strict";
import {
  extractOpportunityPublicId,
  isValidOpportunityDetailSlug,
} from "./opportunityUrl.js";

test("SEO text is ignored while the permanent ID is extracted", () => {
  assert.equal(
    extractOpportunityPublicId(
      "random-text-anything-here-intern-061"
    ),
    "intern-061"
  );
  assert.equal(
    extractOpportunityPublicId("completely-changed-job-a7f3c91d2e"),
    "job-a7f3c91d2e"
  );
});

test("malformed or wrong-type detail URLs are rejected", () => {
  assert.equal(
    isValidOpportunityDetailSlug(
      "kitchen-operations-intern-delhi",
      "internship"
    ),
    false
  );
  assert.equal(
    isValidOpportunityDetailSlug(
      "kitchen-operations-intern-delhi-intern",
      "internship"
    ),
    false
  );
  assert.equal(
    isValidOpportunityDetailSlug("sous-chef-delhi-job-061", "job"),
    true
  );
  assert.equal(
    isValidOpportunityDetailSlug("sous-chef-delhi-job-061", "internship"),
    false
  );
});
